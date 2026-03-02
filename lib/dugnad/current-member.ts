import { linkAuthIdentityToMember } from "@/lib/auth/identity";
import { getDeviceId, getSessionUserId } from "@/lib/auth/session";
import { dfs, forwardCookies } from "@/lib/dfs/client";
import { getStoredDfsCookieHeader } from "@/lib/dfs/stored-session";
import { parseMemberCard } from "@/lib/dfs/parse-member-card";
import { createAdminClient } from "@/lib/supabase/admin";
import type { SupabaseClient } from "@supabase/supabase-js";

interface CurrentMemberContext {
    memberId: string;
    memberName: string;
    clubId: number;
    isAdmin: boolean;
}

type ResolveCurrentMemberResult =
    | {
          ok: true;
          context: CurrentMemberContext;
      }
    | {
          ok: false;
          status: number;
          error: string;
      };

interface MemberRecord {
    id: string;
    name: string;
    shooting_club_id: number;
    is_admin: boolean;
}

const CLUB_SUFFIX_PATTERN = /\s+skytt(?:er|ar)lag$/i;

const normalizeClubName = (clubName: string): string => clubName.trim().replace(/\s+/g, " ");

const getClubNameCandidates = (clubName: string): string[] => {
    const normalized = normalizeClubName(clubName);
    const stripped = normalized.replace(CLUB_SUFFIX_PATTERN, "").trim();

    if (stripped.length > 0 && stripped !== normalized) {
        return [stripped, normalized];
    }

    return [normalized];
};

const resolveFromLocalIdentity = async (
    authUserId: string,
    adminClient: SupabaseClient,
): Promise<CurrentMemberContext | null> => {
    const identityResult = await adminClient
        .from("member_auth_identity")
        .select("member_id")
        .eq("auth_user_id", authUserId)
        .maybeSingle();

    if (identityResult.error || !identityResult.data?.member_id) {
        return null;
    }

    const memberResult = await adminClient
        .from("member")
        .select("id, name, shooting_club_id, is_admin")
        .eq("id", identityResult.data.member_id)
        .maybeSingle();

    if (memberResult.error || !memberResult.data) {
        return null;
    }

    const member = memberResult.data as MemberRecord;
    const clubId = Number(member.shooting_club_id);
    if (!Number.isFinite(clubId) || clubId <= 0) {
        return null;
    }

    return {
        memberId: String(member.id),
        memberName: String(member.name),
        clubId,
        isAdmin: Boolean(member.is_admin),
    };
};

export const resolveCurrentMember = async (req: Request): Promise<ResolveCurrentMemberResult> => {
    const authUserId = getSessionUserId(req);
    const adminClient = createAdminClient();

    if (authUserId) {
        const localContext = await resolveFromLocalIdentity(authUserId, adminClient);
        if (localContext) {
            return {
                ok: true,
                context: localContext,
            };
        }
    }

    const requestCookies = forwardCookies(req);

    let cookies = requestCookies.includes(".EPiServerLogin") ? requestCookies : null;
    if (!cookies && authUserId) {
        const deviceId = getDeviceId(req);
        if (deviceId) {
            cookies = await getStoredDfsCookieHeader(authUserId, deviceId);
        }
    }

    if (!cookies) {
        return { ok: false, status: 401, error: "not_authenticated" };
    }

    const profileResponse = await dfs("/hovedside/mitt-dfs/medlemskort/", { cookies });
    if (!profileResponse.ok) {
        return { ok: false, status: 502, error: "profile_fetch_failed" };
    }

    const profileHtml = await profileResponse.text();
    const memberCard = parseMemberCard(profileHtml);

    if (!memberCard) {
        return { ok: false, status: 502, error: "profile_parse_failed" };
    }

    const clubNameCandidates = getClubNameCandidates(memberCard.club);
    let clubId: number | null = null;

    for (const clubName of clubNameCandidates) {
        const clubQuery = await adminClient
            .from("shooting_club")
            .select("id")
            .eq("name", clubName)
            .limit(1)
            .maybeSingle();

        if (clubQuery.error) {
            return { ok: false, status: 500, error: "club_fetch_failed" };
        }

        if (clubQuery.data) {
            clubId = Number(clubQuery.data.id);
            break;
        }
    }

    if (clubId === null) {
        const clubInsert = await adminClient
            .from("shooting_club")
            .insert({ name: clubNameCandidates[0] })
            .select("id")
            .single();

        if (clubInsert.error) {
            return { ok: false, status: 500, error: "club_create_failed" };
        }

        clubId = Number(clubInsert.data.id);
    }

    const memberQuery = await adminClient
        .from("member")
        .select("id, name, shooting_club_id, is_admin")
        .eq("id", memberCard.skytterId)
        .limit(1)
        .maybeSingle();

    if (memberQuery.error) {
        return { ok: false, status: 500, error: "member_fetch_failed" };
    }

    if (memberQuery.data) {
        const memberId = String(memberQuery.data.id);
        const updates: Record<string, string | number> = {};

        if (memberQuery.data.name !== memberCard.name) {
            updates.name = memberCard.name;
        }

        if (Number(memberQuery.data.shooting_club_id) !== clubId) {
            updates.shooting_club_id = clubId;
        }

        if (Object.keys(updates).length > 0) {
            const updateResult = await adminClient
                .from("member")
                .update(updates)
                .eq("id", memberId);

            if (updateResult.error) {
                return { ok: false, status: 500, error: "member_update_failed" };
            }
        }

        if (authUserId) {
            await linkAuthIdentityToMember(authUserId, memberId);
        }

        return {
            ok: true,
            context: {
                memberId,
                memberName: memberCard.name,
                clubId,
                isAdmin: Boolean(memberQuery.data.is_admin),
            },
        };
    }

    const memberInsert = await adminClient
        .from("member")
        .insert({
            id: memberCard.skytterId,
            shooting_club_id: clubId,
            name: memberCard.name,
            is_admin: false,
        })
        .select("id, name, is_admin")
        .single();

    if (memberInsert.error) {
        return { ok: false, status: 500, error: "member_create_failed" };
    }

    if (authUserId) {
        await linkAuthIdentityToMember(authUserId, String(memberInsert.data.id));
    }

    return {
        ok: true,
        context: {
            memberId: String(memberInsert.data.id),
            memberName: String(memberInsert.data.name),
            clubId,
            isAdmin: Boolean(memberInsert.data.is_admin),
        },
    };
};

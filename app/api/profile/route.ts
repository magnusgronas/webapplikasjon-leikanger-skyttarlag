import { NextResponse } from "next/server";
import type { MemberCard } from "@/app/profil/data";
import { getAuthIdentity, linkAuthIdentityToMember } from "@/lib/auth/identity";
import { applyRollingSession, getDeviceId, getSessionUserId } from "@/lib/auth/session";
import { dfs, forwardCookies } from "@/lib/dfs/client";
import { parseMemberCard } from "@/lib/dfs/parse-member-card";
import { applyStoredDfsCookies, getStoredDfsSession } from "@/lib/dfs/stored-session";
import { createAdminClient } from "@/lib/supabase/admin";

const DFS_COOKIE_ORDER = [
    ".EPiServerLogin",
    "ASP.NET_SessionId",
    "BrowserId",
    ".ASPXAUTH",
    ".ASPXROLES",
] as const;

const buildDfsCookieHeader = (cookies: Record<string, string>): string =>
    DFS_COOKIE_ORDER.filter((name) => cookies[name])
        .map((name) => `${name}=${cookies[name]}`)
        .join("; ");

interface LocalMemberRecord {
    id: string;
    name: string;
    is_admin: boolean;
    klasse: string | null;
    member_type: string | null;
    dob: string | null;
    address: string | null;
    shooting_club:
        | {
              name: string;
          }
        | {
              name: string;
          }[]
        | null;
}

const readClubName = (club: LocalMemberRecord["shooting_club"]): string | null => {
    if (!club) return null;
    if (Array.isArray(club)) {
        return club[0]?.name ?? null;
    }

    return club.name ?? null;
};

const parseNorwegianDateToIso = (value: string): string | null => {
    const match = value.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
    if (!match) return null;

    const [, day, month, year] = match;
    return `${year}-${month}-${day}`;
};

const formatIsoDateToNorwegian = (value: string | null): string => {
    if (!value) return "-";

    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return value;

    const [, year, month, day] = match;
    return `${day}.${month}.${year}`;
};

const syncMemberProfileFromCard = async (card: MemberCard) => {
    const adminClient = createAdminClient();

    const payload: {
        name: string;
        klasse: string | null;
        member_type: string | null;
        address: string | null;
        dob?: string;
    } = {
        name: card.name,
        klasse: card.klasse || null,
        member_type: card.memberType || null,
        address: card.address || null,
    };

    const dobIso = parseNorwegianDateToIso(card.dob);
    if (dobIso) {
        payload.dob = dobIso;
    }

    await adminClient.from("member").update(payload).eq("id", card.skytterId);
};

const buildLocalProfileResponse = async (authUserId: string) => {
    const identity = await getAuthIdentity(authUserId);
    if (!identity || !identity.member_id) {
        return null;
    }

    const adminClient = createAdminClient();
    const memberResult = await adminClient
        .from("member")
        .select("id, name, is_admin, klasse, member_type, dob, address, shooting_club(name)")
        .eq("id", identity.member_id)
        .maybeSingle();

    if (memberResult.error || !memberResult.data) {
        return null;
    }

    const member = memberResult.data as LocalMemberRecord;

    return {
        skytterId: member.id,
        name: member.name,
        club: readClubName(member.shooting_club) ?? "Ukjent",
        klasse: member.klasse ?? "Ukjent",
        memberType: member.member_type ?? "Ukjent",
        dob: formatIsoDateToNorwegian(member.dob),
        address: member.address ?? "-",
        isAdmin: Boolean(member.is_admin),
    };
};

export async function GET(req: Request) {
    const authUserId = getSessionUserId(req);
    if (authUserId) {
        const localProfile = await buildLocalProfileResponse(authUserId);
        if (localProfile) {
            return applyRollingSession(req, NextResponse.json(localProfile));
        }
    }

    const requestCookies = forwardCookies(req);

    let dfsCookies = requestCookies.includes(".EPiServerLogin") ? requestCookies : null;
    let storedDfsCookies: Record<string, string> | null = null;

    if (!dfsCookies && authUserId) {
        const deviceId = getDeviceId(req);
        if (deviceId) {
            storedDfsCookies = await getStoredDfsSession(authUserId, deviceId);
            if (storedDfsCookies) {
                dfsCookies = buildDfsCookieHeader(storedDfsCookies);
            }
        }
    }

    if (dfsCookies) {
        try {
            const res = await dfs("/hovedside/mitt-dfs/medlemskort/", { cookies: dfsCookies });

            if (res.ok) {
                const html = await res.text();
                const card = parseMemberCard(html);

                if (card) {
                    if (authUserId) {
                        await linkAuthIdentityToMember(authUserId, card.skytterId);
                        await syncMemberProfileFromCard(card);

                        const localProfile = await buildLocalProfileResponse(authUserId);
                        if (localProfile) {
                            const response = NextResponse.json(localProfile);
                            if (storedDfsCookies) {
                                applyStoredDfsCookies(response, storedDfsCookies);
                            }

                            return applyRollingSession(req, response);
                        }
                    }

                    const response = NextResponse.json(card);
                    if (storedDfsCookies) {
                        applyStoredDfsCookies(response, storedDfsCookies);
                    }

                    return applyRollingSession(req, response);
                }
            }
        } catch {
            // Handled by local fallback below.
        }
    }

    if (!authUserId) {
        return applyRollingSession(
            req,
            NextResponse.json({ error: "not_authenticated" }, { status: 401 }),
        );
    }

    const localProfile = await buildLocalProfileResponse(authUserId);
    if (!localProfile) {
        return applyRollingSession(
            req,
            NextResponse.json({ error: "not_authenticated" }, { status: 401 }),
        );
    }

    return applyRollingSession(req, NextResponse.json(localProfile));
}

import { getAuthIdentity } from "@/lib/auth/identity";
import { getSessionUserId } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";

export interface CurrentMemberContext {
    memberId: string;
    memberName: string;
    clubId: number;
    isAdmin: boolean;
}

export type ResolveCurrentMemberResult =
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

const buildNotAuthenticated = (): ResolveCurrentMemberResult => ({
    ok: false,
    status: 401,
    error: "not_authenticated",
});

const resolveFromSupabase = async (authUserId: string): Promise<CurrentMemberContext | null> => {
    const identity = await getAuthIdentity(authUserId);
    if (!identity?.member_id) {
        return null;
    }

    const adminClient = createAdminClient();
    const memberResult = await adminClient
        .from("member")
        .select("id, name, shooting_club_id, is_admin")
        .eq("id", identity.member_id)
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

/**
 * Resolves the current member context for dugnad routes.
 *
 * @param req Incoming request with the session cookie.
 * @returns Member context, or `not_authenticated` if no linked member exists.
 */
export const resolveCurrentMember = async (req: Request): Promise<ResolveCurrentMemberResult> => {
    const authUserId = getSessionUserId(req);
    if (!authUserId) {
        return buildNotAuthenticated();
    }

    const context = await resolveFromSupabase(authUserId);
    if (!context) {
        return buildNotAuthenticated();
    }

    return {
        ok: true,
        context,
    };
};

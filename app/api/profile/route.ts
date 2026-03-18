import { NextResponse } from "next/server";
import { getAuthIdentity } from "@/lib/auth/identity";
import { applyRollingSession, getSessionUserId } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";

interface LocalMemberRecord {
    id: string;
    name: string;
    email: string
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

/**
 * Reads a club name from the joined shooting-club payload.
 *
 * @param club Joined shooting-club value from Supabase.
 * @returns Club name, or `null` if it is missing.
 */
const readClubName = (club: LocalMemberRecord["shooting_club"]): string | null => {
    if (!club) return null;
    if (Array.isArray(club)) {
        return club[0]?.name ?? null;
    }

    return club.name ?? null;
};

/**
 * Formats an ISO date as `dd.mm.yyyy` for the profile response.
 *
 * @param value ISO date string.
 * @returns Formatted date string, or the original fallback value when parsing fails.
 */
const formatIsoDateToNorwegian = (value: string | null): string => {
    if (!value) return "-";

    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return value;

    const [, year, month, day] = match;
    return `${day}.${month}.${year}`;
};

/**
 * Builds the standard unauthenticated profile response.
 *
 * @param req Incoming request.
 * @returns 401 profile response with rolling-session handling.
 */
const buildNotAuthenticatedResponse = (req: Request) =>
    applyRollingSession(req, NextResponse.json({ error: "not_authenticated" }, { status: 401 }));

/**
 * Loads the local profile for one signed-in auth user.
 *
 * @param authUserId Auth user id.
 * @returns Local profile payload, or `null` if no linked member exists.
 */
const buildLocalProfileResponse = async (authUserId: string) => {
    const identity = await getAuthIdentity(authUserId);
    if (!identity?.member_id) {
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
        email: identity.email ?? "",
        club: readClubName(member.shooting_club) ?? "Ukjent",
        klasse: member.klasse ?? "Ukjent",
        memberType: member.member_type ?? "Ukjent",
        dob: formatIsoDateToNorwegian(member.dob),
        address: member.address ?? "-",
        isAdmin: Boolean(member.is_admin),
    };
};

/**
 * Returns the signed-in member profile from Supabase.
 *
 * @param req Incoming request with the app session cookie.
 * @returns Member profile response, or `not_authenticated` if no linked member exists.
 */
export async function GET(req: Request) {
    const authUserId = getSessionUserId(req);
    if (!authUserId) {
        return buildNotAuthenticatedResponse(req);
    }

    const localProfile = await buildLocalProfileResponse(authUserId);
    if (!localProfile) {
        return buildNotAuthenticatedResponse(req);
    }

    return applyRollingSession(req, NextResponse.json(localProfile));
}

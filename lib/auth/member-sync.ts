import type { MemberCard } from "@/app/profil/data";
import { upsertAuthIdentity } from "@/lib/auth/identity";
import { fetchActorData } from "@/lib/dfs/actor";
import { dfs } from "@/lib/dfs/client";
import { buildDfsCookieHeader, extractDfsCookies } from "@/lib/dfs/cookies";
import { parseMemberCard } from "@/lib/dfs/parse-member-card";
import { createAdminClient } from "@/lib/supabase/admin";

const CLUB_SUFFIX_PATTERN = /\sskytt(?:er|ar)lag$/i;

interface MemberRecord {
    id: string;
    is_admin: boolean;
}

/**
 * Builds a DFS cookie header from raw DFS `Set-Cookie` headers.
 *
 * @param setCookies Raw DFS `Set-Cookie` headers.
 * @returns DFS cookie header string.
 */
const buildCookieHeaderFromSetCookies = (setCookies: string[]): string => {
    return buildDfsCookieHeader(extractDfsCookies(setCookies));
};

/**
 * Converts a Norwegian `dd.mm.yyyy` date into an ISO `yyyy-mm-dd` date.
 *
 * @param value Date string from the DFS member card.
 * @returns ISO date string, or `null` if the value does not match the expected format.
 */
const parseNorwegianDateToIso = (value: string): string | null => {
    const match = value.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
    if (!match) return null;

    const [, day, month, year] = match;
    return `${year}-${month}-${day}`;
};

/**
 * Normalizes a shooting-club name for consistent matching.
 *
 * @param clubName Raw club name.
 * @returns Trimmed club name with collapsed whitespace.
 */
const normalizeClubName = (clubName: string): string => clubName.trim().replace(/\s+/g, " ");

/**
 * Builds candidate club names for local club lookup.
 *
 * @param clubName Club name from DFS.
 * @returns Candidate names ordered from normalized local match to original DFS value.
 */
const getClubNameCandidates = (clubName: string): string[] => {
    const normalized = normalizeClubName(clubName);
    const stripped = normalized.replace(CLUB_SUFFIX_PATTERN, "").trim();

    return stripped.length > 0 && stripped !== normalized ? [stripped, normalized] : [normalized];
};

/**
 * Finds or creates the local shooting club for a DFS member card.
 *
 * @param clubName Club name from DFS.
 * @returns Local club id, or `null` if lookup or creation fails.
 */
const ensureClubId = async (clubName: string): Promise<number | null> => {
    const adminClient = createAdminClient();
    const candidates = getClubNameCandidates(clubName);

    for (const candidate of candidates) {
        const clubResult = await adminClient
            .from("shooting_club")
            .select("id")
            .eq("name", candidate)
            .limit(1)
            .maybeSingle();

        if (clubResult.error) {
            return null;
        }

        if (clubResult.data) {
            return Number(clubResult.data.id);
        }
    }

    const inserted = await adminClient
        .from("shooting_club")
        .insert({ name: candidates[0] })
        .select("id")
        .single();

    if (inserted.error) {
        return null;
    }

    return Number(inserted.data.id);
};

/**
 * Updates an existing local member row from DFS member-card data.
 *
 * @param memberId Local member id.
 * @param existingMember Existing member row.
 * @param clubId Local club id.
 * @param card Parsed DFS member card.
 * @returns `true` if the member row was updated; otherwise `false`.
 */
const updateMemberFromCard = async (
    memberId: string,
    existingMember: MemberRecord,
    clubId: number,
    card: MemberCard,
) => {
    const adminClient = createAdminClient();
    const payload: Record<string, string | boolean | number | null> = {
        name: card.name,
        shooting_club_id: clubId,
        klasse: card.klasse || null,
        klasse_inne: card.klasseInne || null,
        member_type: card.memberType || null,
        address: card.address || null,
        is_admin: Boolean(existingMember.is_admin),
    };

    const dobIso = parseNorwegianDateToIso(card.dob);
    if (dobIso) {
        payload.dob = dobIso;
    }

    const result = await adminClient.from("member").update(payload).eq("id", memberId);
    return !result.error;
};

/**
 * Creates a new local member row from DFS member-card data.
 *
 * @param clubId Local club id.
 * @param card Parsed DFS member card.
 * @returns `true` if the member row was created; otherwise `false`.
 */
const createMemberFromCard = async (clubId: number, card: MemberCard) => {
    const adminClient = createAdminClient();
    const payload: Record<string, string | boolean | number | null> = {
        id: card.skytterId,
        name: card.name,
        shooting_club_id: clubId,
        klasse: card.klasse || null,
        klasse_inne: card.klasseInne || null,
        member_type: card.memberType || null,
        address: card.address || null,
        is_admin: false,
    };

    const dobIso = parseNorwegianDateToIso(card.dob);
    if (dobIso) {
        payload.dob = dobIso;
    }

    const result = await adminClient.from("member").insert(payload);
    return !result.error;
};

/**
 * Enriches member and club rows with data from the DFS actor API.
 *
 * @param skytterId Member's SkytterId.
 * @param clubId Local club id.
 * @param cookieHeader DFS cookie header.
 */
const enrichFromActorData = async (
    skytterId: string,
    clubId: number,
    cookieHeader: string,
): Promise<void> => {
    const actor = await fetchActorData(skytterId, cookieHeader);
    if (!actor) return;

    const adminClient = createAdminClient();

    if (actor.RegularGunClassCode) {
        await adminClient
            .from("member")
            .update({ gun_class_code: actor.RegularGunClassCode })
            .eq("id", skytterId);
    }

    if (actor.GunteamActorId) {
        await adminClient
            .from("shooting_club")
            .update({ dfs_actor_id: actor.GunteamActorId })
            .eq("id", clubId)
            .is("dfs_actor_id", null);
    }
};

/**
 * Syncs the local member row from a DFS member card.
 *
 * @param card Parsed DFS member card.
 * @param cookieHeader DFS cookie header for actor data enrichment.
 * @returns `true` if the local member row is now in sync; otherwise `false`.
 */
const syncMemberRecord = async (card: MemberCard, cookieHeader: string): Promise<boolean> => {
    const clubId = await ensureClubId(card.club);
    if (!clubId) {
        return false;
    }

    const adminClient = createAdminClient();
    const memberResult = await adminClient
        .from("member")
        .select("id, is_admin")
        .eq("id", card.skytterId)
        .maybeSingle();

    if (memberResult.error) {
        return false;
    }

    let synced: boolean;
    if (memberResult.data) {
        synced = await updateMemberFromCard(
            card.skytterId,
            memberResult.data as MemberRecord,
            clubId,
            card,
        );
    } else {
        synced = await createMemberFromCard(clubId, card);
    }

    if (synced) {
        await enrichFromActorData(card.skytterId, clubId, cookieHeader);
    }

    return synced;
};

/**
 * Fetches the DFS member card for an active DFS session.
 *
 * @param cookies DFS cookie header.
 * @returns Parsed member card, or `null` if the request or parse step fails.
 */
const fetchMemberCardFromDfs = async (cookies: string): Promise<MemberCard | null> => {
    if (!cookies) {
        return null;
    }

    try {
        const response = await dfs("/hovedside/mitt-dfs/medlemskort/", { cookies });
        if (!response.ok) {
            return null;
        }

        return parseMemberCard(await response.text());
    } catch {
        return null;
    }
};

/**
 * Syncs DFS member data from an active DFS session into Supabase.
 *
 * @param authUserId Auth user id.
 * @param email Login email stored on the auth identity row.
 * @param cookieHeader DFS cookie header for the active session.
 * @returns `true` if the member row and auth identity link were saved; otherwise `false`.
 */
export const syncMemberFromDfsSession = async ({
    authUserId,
    email,
    cookieHeader,
}: {
    authUserId: string;
    email: string;
    cookieHeader: string;
}): Promise<boolean> => {
    const card = await fetchMemberCardFromDfs(cookieHeader);
    if (!card) {
        return false;
    }

    const syncedMember = await syncMemberRecord(card, cookieHeader);
    if (!syncedMember) {
        return false;
    }

    return upsertAuthIdentity(authUserId, email, card.skytterId);
};

/**
 * Syncs DFS member data from raw DFS login cookies.
 *
 * @param authUserId Auth user id.
 * @param email Login email stored on the auth identity row.
 * @param setCookies Raw DFS `Set-Cookie` headers from login or OTP verification.
 * @returns `true` if the member row and auth identity link were saved; otherwise `false`.
 */
export const syncMemberFromDfsSetCookies = async ({
    authUserId,
    email,
    setCookies,
}: {
    authUserId: string;
    email: string;
    setCookies: string[];
}): Promise<boolean> => {
    const cookieHeader = buildCookieHeaderFromSetCookies(setCookies);
    if (!cookieHeader) {
        return false;
    }

    return syncMemberFromDfsSession({ authUserId, email, cookieHeader });
};

/**
 * Syncs DFS member data from stored DFS cookies.
 *
 * @param authUserId Auth user id.
 * @param email Login email stored on the auth identity row.
 * @param cookies Stored DFS cookies keyed by cookie name.
 * @returns `true` if the member row and auth identity link were saved; otherwise `false`.
 */
export const syncMemberFromStoredDfsCookies = async ({
    authUserId,
    email,
    cookies,
}: {
    authUserId: string;
    email: string;
    cookies: Record<string, string>;
}): Promise<boolean> =>
    syncMemberFromDfsSession({ authUserId, email, cookieHeader: buildDfsCookieHeader(cookies) });

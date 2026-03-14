import type { MemberCard } from "@/app/profil/data";
import { upsertAuthIdentity } from "@/lib/auth/identity";
import { dfs } from "@/lib/dfs/client";
import { parseMemberCard } from "@/lib/dfs/parse-member-card";
import { createAdminClient } from "@/lib/supabase/admin";

const DFS_COOKIE_NAMES = [
    ".EPiServerLogin",
    "ASP.NET_SessionId",
    "BrowserId",
    ".ASPXAUTH",
    ".ASPXROLES",
] as const;

const CLUB_SUFFIX_PATTERN = /\sskytt(?:er|ar)lag$/i;

interface MemberRecord {
    id: string;
    is_admin: boolean;
}

const parseCookiePair = (cookie: string): { name: string; value: string } | null => {
    const firstPart = cookie.split(";")[0]?.trim();
    if (!firstPart) return null;

    const separator = firstPart.indexOf("=");
    if (separator <= 0) return null;

    return {
        name: firstPart.slice(0, separator).trim(),
        value: firstPart.slice(separator + 1).trim(),
    };
};

const buildCookieHeader = (cookies: Record<string, string>): string =>
    DFS_COOKIE_NAMES.filter((name) => cookies[name])
        .map((name) => `${name}=${cookies[name]}`)
        .join("; ");

const buildCookieHeaderFromSetCookies = (setCookies: string[]): string => {
    const cookies: Record<string, string> = {};

    for (const header of setCookies) {
        const parsed = parseCookiePair(header);
        if (
            !parsed ||
            !DFS_COOKIE_NAMES.includes(parsed.name as (typeof DFS_COOKIE_NAMES)[number])
        ) {
            continue;
        }

        if (header.toLowerCase().includes("max-age=0")) {
            delete cookies[parsed.name];
            continue;
        }

        cookies[parsed.name] = parsed.value;
    }

    return buildCookieHeader(cookies);
};

const parseNorwegianDateToIso = (value: string): string | null => {
    const match = value.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
    if (!match) return null;

    const [, day, month, year] = match;
    return `${year}-${month}-${day}`;
};

const normalizeClubName = (clubName: string): string => clubName.trim().replace(/\s+/g, " ");

const getClubNameCandidates = (clubName: string): string[] => {
    const normalized = normalizeClubName(clubName);
    const stripped = normalized.replace(CLUB_SUFFIX_PATTERN, "").trim();

    return stripped.length > 0 && stripped !== normalized ? [stripped, normalized] : [normalized];
};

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

const createMemberFromCard = async (clubId: number, card: MemberCard) => {
    const adminClient = createAdminClient();
    const payload: Record<string, string | boolean | number | null> = {
        id: card.skytterId,
        name: card.name,
        shooting_club_id: clubId,
        klasse: card.klasse || null,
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

const syncMemberRecord = async (card: MemberCard): Promise<boolean> => {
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

    if (memberResult.data) {
        return updateMemberFromCard(
            card.skytterId,
            memberResult.data as MemberRecord,
            clubId,
            card,
        );
    }

    return createMemberFromCard(clubId, card);
};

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

    const syncedMember = await syncMemberRecord(card);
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
    syncMemberFromDfsSession({ authUserId, email, cookieHeader: buildCookieHeader(cookies) });

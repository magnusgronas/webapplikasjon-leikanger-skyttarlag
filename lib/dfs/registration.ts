import { dfs, type DfsRefreshTarget } from "@/lib/dfs/client";
import {
    parseRegistrationPage,
    type RegistrationPageData,
} from "@/lib/dfs/parse-registration-page";

export interface TargetSlot {
    targetId: string;
    skiveNumber: string;
    confirmed: boolean;
    reserved: boolean;
    actorId: string;
    actorName: string;
}

export interface TargetGroupDetail {
    slots: TargetSlot[];
    statusText: string;
}

interface ExerciseModel {
    EventId: string;
    ArrType: string;
    OrganizerActorId: string;
    ExerciseId: string;
    Date: string;
}

/** Optional exercise/date override for multi-exercise events. */
export interface ExerciseOverride {
    exerciseId?: string;
    date?: string;
}

interface RegisterParams {
    page: RegistrationPageData;
    groupId: number;
    targetId: string;
    skytterId: string;
    gunClassCode: string;
    exercise?: ExerciseOverride;
}

const ASMX_BASE = "/AjaxServices/RegistrationService.asmx";
const ACTOR_ASMX_BASE = "/AjaxServices/SearchActorService.asmx";

export interface ActorSearchResult {
    actorId: number;
    displayName: string;
    associationName: string;
    isFriend: boolean;
}

export interface ActorData {
    actorId: number;
    displayName: string;
    associationName: string;
    regularGunClassCode: string;
    indoorGunClassCode: string;
    terrainGunClassCode: string;
}

interface RawActorSearch {
    ActorId: number;
    DisplayName: string;
    AssociationName: string;
    IsFriend: boolean;
}

interface RawActorData {
    ActorId: number;
    DisplayName: string;
    AssociationName: string;
    RegularGunClassCode: string;
    IndoorGunClassCode: string;
    TerrainGunClassCode: string;
}

const buildExerciseModel = (
    page: RegistrationPageData,
    override?: ExerciseOverride,
): ExerciseModel => ({
    EventId: page.eventId,
    ArrType: page.arrType,
    OrganizerActorId: page.organizerActorId,
    ExerciseId: override?.exerciseId ?? page.exerciseId,
    Date: override?.date ?? page.date,
});

/**
 * Loads and parses the DFS event registration page.
 *
 * @param eventId DFS event id.
 * @param arrType Event arrangement type (e.g. "STEVNE").
 * @param cookies DFS cookie header.
 * @param refreshFor Optional refresh target for sliding-session refresh.
 */
export const loadRegistrationPage = async (
    eventId: string,
    arrType: string,
    cookies: string,
    refreshFor?: DfsRefreshTarget,
): Promise<RegistrationPageData | null> => {
    const path = `/hovedside/aktuelt-na/arrangementskalender/pamelding/?eventId=${eventId}&arrType=${arrType}`;
    try {
        const res = await dfs(path, { cookies, refreshFor });
        if (!res.ok) return null;
        return parseRegistrationPage(await res.text());
    } catch {
        return null;
    }
};

const parseSlots = (html: string): TargetSlot[] => {
    const slots: TargetSlot[] = [];
    const rowPattern = /<tr[^>]*id="(\d+)"[^>]*data-confirmed="([^"]*)"[^>]*>([\s\S]*?)<\/tr>/gi;
    let m: RegExpExecArray | null;

    while ((m = rowPattern.exec(html)) !== null) {
        const inner = m[3];
        const actorMatch = /class="[^"]*actorId[^"]*"[^>]*value="([^"]*)"/i.exec(inner);
        const nameMatch = /class="[^"]*actorName[^"]*"[^>]*value="([^"]*)"/i.exec(inner);
        const skiveMatches = [...inner.matchAll(/class="tight"[^>]*>\s*(\d+)/gi)];
        const skiveMatch = skiveMatches.length > 0 ? skiveMatches[skiveMatches.length - 1] : null;

        slots.push({
            targetId: m[1],
            skiveNumber: skiveMatch?.[1] ?? m[1],
            confirmed: m[2] === "True",
            reserved: /reservert/i.test(inner),
            actorId: actorMatch?.[1] ?? "",
            actorName: nameMatch?.[1] ?? "",
        });
    }

    return slots;
};

/** Parses an ASMX JSON response, unwrapping the double-encoded `d` field. */
const parseAsmxResponse = async (res: Response): Promise<unknown> => {
    if (!res.ok) return null;
    const raw = (await res.json()) as { d?: unknown };
    let data: unknown = raw.d ?? raw;
    if (typeof data === "string") {
        try {
            data = JSON.parse(data);
        } catch {
            return null;
        }
    }
    return data;
};

/**
 * Loads a target group's slots via AJAX.
 *
 * @param page Registration page data.
 * @param groupId Target group id (data-lag-id).
 * @param cookies DFS cookie header.
 * @param exercise Optional exercise override for multi-exercise events.
 * @param refreshFor Optional refresh target for sliding-session refresh.
 */
export const loadTargetGroup = async (
    page: RegistrationPageData,
    groupId: number,
    cookies: string,
    exercise?: ExerciseOverride,
    refreshFor?: DfsRefreshTarget,
): Promise<TargetGroupDetail | null> => {
    try {
        const res = await dfs(`${ASMX_BASE}/LoadTargetGroup`, {
            method: "POST",
            body: {
                currentExercise: JSON.stringify(buildExerciseModel(page, exercise)),
                groupId,
                gunClassesRegular: JSON.stringify(page.gunClassesRegular),
                gunClassesTerrain: JSON.stringify(page.gunClassesTerrain),
            },
            cookies,
            refreshFor,
        });

        const data = (await parseAsmxResponse(res)) as Record<string, unknown> | null;
        if (!data) return null;
        const html = (data.html as string) ?? "";

        return {
            slots: parseSlots(html),
            statusText: (data.targetGroupStatus as string) ?? "",
        };
    } catch {
        return null;
    }
};

/**
 * Registers the user on a specific target slot using the two-step DFS flow:
 * 1. Reserve the slot
 * 2. Save with user data
 *
 * @param params Registration parameters.
 * @param cookies DFS cookie header.
 * @param refreshFor Optional refresh target for sliding-session refresh.
 */
export const registerOnTarget = async (
    params: RegisterParams,
    cookies: string,
    refreshFor?: DfsRefreshTarget,
): Promise<{ ok: boolean; error?: string }> => {
    const { page, groupId, targetId, skytterId, gunClassCode, exercise } = params;
    const exerciseJson = JSON.stringify(buildExerciseModel(page, exercise));
    const classesRegular = JSON.stringify(page.gunClassesRegular);
    const classesTerrain = JSON.stringify(page.gunClassesTerrain);

    const emptyTarget = {
        ActorId: "",
        GunClass: "",
        SmallCaliber: false,
        TargetId: targetId,
        Confirmed: false,
        ConditionsAccepted: false,
    };

    try {
        const reserveRes = await dfs(`${ASMX_BASE}/TargetCommand`, {
            method: "POST",
            body: {
                commandName: "reserve",
                currentExercise: exerciseJson,
                groupId,
                isPartOfBatchRegistration: false,
                modifiedTarget: JSON.stringify(emptyTarget),
                gunClassesRegular: classesRegular,
                gunClassesTerrain: classesTerrain,
            },
            cookies,
            refreshFor,
        });

        const reserveData = (await parseAsmxResponse(reserveRes)) as Record<string, unknown> | null;
        if (!reserveData) return { ok: false, error: "reserve_failed" };
        if (reserveData.ErrorMessage) {
            return { ok: false, error: String(reserveData.ErrorMessage) };
        }

        const saveTarget = {
            ActorId: skytterId,
            GunClass: gunClassCode,
            SmallCaliber: false,
            TargetId: targetId,
            Confirmed: false,
            ConditionsAccepted: true,
        };

        const saveRes = await dfs(`${ASMX_BASE}/TargetCommand`, {
            method: "POST",
            body: {
                commandName: "save",
                currentExercise: exerciseJson,
                groupId,
                isPartOfBatchRegistration: false,
                modifiedTarget: JSON.stringify(saveTarget),
                gunClassesRegular: classesRegular,
                gunClassesTerrain: classesTerrain,
            },
            cookies,
            refreshFor,
        });

        const saveData = (await parseAsmxResponse(saveRes)) as Record<string, unknown> | null;
        if (!saveData) return { ok: false, error: "save_failed" };
        if (saveData.ErrorMessage) {
            return { ok: false, error: String(saveData.ErrorMessage) };
        }

        return { ok: true };
    } catch {
        return { ok: false, error: "dfs_unavailable" };
    }
};

/**
 * Searches skyttere by name within an association via DFS ASMX.
 *
 * @param nameContains Substring to match against actor names.
 * @param associationId Organization/club id to scope the search.
 * @param associationName Human-readable association name (DFS requires this).
 * @param cookies DFS cookie header.
 * @param refreshFor Optional refresh target.
 */
export const searchActors = async (
    nameContains: string,
    associationId: string,
    associationName: string,
    cookies: string,
    refreshFor?: DfsRefreshTarget,
): Promise<ActorSearchResult[]> => {
    try {
        const res = await dfs(`${ACTOR_ASMX_BASE}/AssociationAndFriendsSearch`, {
            method: "POST",
            body: { nameContains, associationName, associationId, maxRows: 20 },
            cookies,
            refreshFor,
        });

        const data = await parseAsmxResponse(res);
        if (!Array.isArray(data)) return [];

        return (data as RawActorSearch[]).map((r) => ({
            actorId: r.ActorId,
            displayName: r.DisplayName,
            associationName: r.AssociationName,
            isFriend: r.IsFriend,
        }));
    } catch {
        return [];
    }
};

/**
 * Fetches actor profile data by SkytterId via DFS ASMX.
 *
 * @param actorId SkytterId to look up.
 * @param cookies DFS cookie header.
 * @param refreshFor Optional refresh target.
 */
export const getActorData = async (
    actorId: string,
    cookies: string,
    refreshFor?: DfsRefreshTarget,
): Promise<ActorData | null> => {
    try {
        const res = await dfs(`${ACTOR_ASMX_BASE}/GetActorData`, {
            method: "POST",
            body: { actorId: Number(actorId) },
            cookies,
            refreshFor,
        });

        const data = await parseAsmxResponse(res);
        if (!data || typeof data !== "object") return null;

        const raw = data as unknown as RawActorData;
        return {
            actorId: raw.ActorId,
            displayName: raw.DisplayName,
            associationName: raw.AssociationName,
            regularGunClassCode: raw.RegularGunClassCode,
            indoorGunClassCode: raw.IndoorGunClassCode,
            terrainGunClassCode: raw.TerrainGunClassCode,
        };
    } catch {
        return null;
    }
};

/**
 * Unregisters the user from an event via the calendar API shortcut.
 *
 * @param eventId DFS event id.
 * @param arrType Event arrangement type.
 * @param skytterId The user's SkytterId.
 * @param cookies DFS cookie header.
 * @param refreshFor Optional refresh target for sliding-session refresh.
 * @returns `true` if unregistration succeeded.
 */
export const unregisterFromEvent = async (
    eventId: string,
    arrType: string,
    skytterId: string,
    cookies: string,
    refreshFor?: DfsRefreshTarget,
): Promise<boolean> => {
    try {
        const res = await dfs(`/api/unregister/${eventId}/${arrType}/${skytterId}`, {
            method: "POST",
            cookies,
            refreshFor,
        });
        return res.ok;
    } catch {
        return false;
    }
};

import { dfs } from "@/lib/dfs/client";

export interface ActorData {
    ActorId: number;
    DisplayName: string;
    AssociationName: string;
    GunteamActorId: number | null;
    RegularGunClassCode: string;
    IndoorGunClassCode: string;
    TerrainGunClassCode: string;
    Gender: string;
}

const isActorData = (val: unknown): val is ActorData => {
    if (!val || typeof val !== "object") return false;
    const obj = val as Record<string, unknown>;
    return typeof obj.ActorId === "number";
};

/**
 * Fetches actor data from DFS by SkytterId.
 *
 * @param skytterId The member's SkytterId (numeric string).
 * @param cookies DFS cookie header.
 * @returns Actor data, or `null` if the request or parse fails.
 */
export const fetchActorData = async (
    skytterId: string,
    cookies: string,
): Promise<ActorData | null> => {
    try {
        const res = await dfs("/AjaxServices/SearchActorService.asmx/GetActorData", {
            method: "POST",
            body: { actorId: Number(skytterId) },
            cookies,
        });

        if (!res.ok) return null;

        const json = (await res.json()) as { d?: unknown };
        const data = json.d ?? json;

        if (!isActorData(data)) return null;
        return data;
    } catch {
        return null;
    }
};

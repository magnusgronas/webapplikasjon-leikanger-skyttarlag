import { buildDfsJson, requireDfsMember } from "@/lib/dfs/route-auth";
import { searchActors } from "@/lib/dfs/registration";
import { createAdminClient } from "@/lib/supabase/admin";

interface ClubRow {
    name: string;
    dfs_actor_id: number | null;
}

const getClubContext = async (
    clubId: number,
): Promise<{ name: string; dfsActorId: string } | null> => {
    const admin = createAdminClient();
    const res = await admin
        .from("shooting_club")
        .select("name, dfs_actor_id")
        .eq("id", clubId)
        .maybeSingle();

    const row = res.data as ClubRow | null;
    if (!row?.dfs_actor_id) return null;

    return { name: row.name, dfsActorId: String(row.dfs_actor_id) };
};

/**
 * GET /api/actors/search?q=... — searches skyttere in the current user's club.
 *
 * Returns up to 20 actor matches from the DFS AssociationAndFriendsSearch endpoint,
 * scoped to the signed-in user's `shooting_club`.
 */
export const GET = async (req: Request) => {
    const guard = await requireDfsMember(req);
    if (!guard.ok) return guard.response;

    const url = new URL(req.url);
    const q = (url.searchParams.get("q") ?? "").trim();

    if (q.length < 2) {
        return buildDfsJson(req, guard.applyCookies, { actors: [] });
    }

    const club = await getClubContext(guard.currentMember.clubId);
    if (!club) {
        return buildDfsJson(
            req,
            guard.applyCookies,
            { error: "club_not_configured" },
            { status: 409 },
        );
    }

    const actors = await searchActors(
        q,
        club.dfsActorId,
        club.name,
        guard.dfsCookies,
        guard.refreshFor,
    );

    return buildDfsJson(req, guard.applyCookies, { actors });
};

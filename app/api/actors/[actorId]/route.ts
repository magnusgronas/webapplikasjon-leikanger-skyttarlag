import { buildDfsJson, requireDfsMember } from "@/lib/dfs/route-auth";
import { getActorData } from "@/lib/dfs/registration";

interface RouteParams {
    params: Promise<{ actorId: string }>;
}

/**
 * GET /api/actors/{actorId} — returns actor profile by SkytterId.
 *
 * Used to prefill gun class and display name when registering someone else.
 */
export const GET = async (req: Request, { params }: RouteParams) => {
    const guard = await requireDfsMember(req);
    if (!guard.ok) return guard.response;

    const { actorId } = await params;
    if (!/^\d+$/.test(actorId)) {
        return buildDfsJson(
            req,
            guard.applyCookies,
            { error: "invalid_actor_id" },
            { status: 400 },
        );
    }

    const actor = await getActorData(actorId, guard.dfsCookies, guard.refreshFor);
    if (!actor) {
        return buildDfsJson(req, guard.applyCookies, { error: "actor_not_found" }, { status: 404 });
    }

    return buildDfsJson(req, guard.applyCookies, { actor });
};

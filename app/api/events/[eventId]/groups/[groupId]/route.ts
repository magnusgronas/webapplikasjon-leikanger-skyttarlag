import { requireDfsMember, buildDfsJson, loadEventWithExercise } from "@/lib/dfs/route-auth";
import { loadTargetGroup } from "@/lib/dfs/registration";

interface RouteParams {
    params: Promise<{ eventId: string; groupId: string }>;
}

/**
 * GET /api/events/{eventId}/groups/{groupId}?arrType=STEVNE&exerciseId=1&date=...
 *
 * Returns available slots for one target group.
 */
export const GET = async (req: Request, { params }: RouteParams) => {
    const guard = await requireDfsMember(req);
    if (!guard.ok) return guard.response;

    const { eventId, groupId } = await params;
    const url = new URL(req.url);
    const arrType = url.searchParams.get("arrType") ?? "STEVNE";
    const gid = Number(groupId);

    if (!Number.isFinite(gid) || gid <= 0) {
        return buildDfsJson(
            req,
            guard.applyCookies,
            { error: "invalid_group_id" },
            { status: 400 },
        );
    }

    const loaded = await loadEventWithExercise(
        req,
        guard.applyCookies,
        eventId,
        arrType,
        guard.dfsCookies,
        url.searchParams.get("exerciseId"),
        url.searchParams.get("date"),
        guard.refreshFor,
    );
    if ("response" in loaded) return loaded.response;

    const group = await loadTargetGroup(
        loaded.page,
        gid,
        guard.dfsCookies,
        loaded.exercise,
        guard.refreshFor,
    );
    if (!group) {
        return buildDfsJson(
            req,
            guard.applyCookies,
            { error: "failed_to_load_group" },
            { status: 502 },
        );
    }

    return buildDfsJson(req, guard.applyCookies, {
        groupId: gid,
        slots: group.slots,
        statusText: group.statusText,
    });
};

import { requireDfsMember, buildDfsJson } from "@/lib/dfs/route-auth";
import { loadRegistrationPage } from "@/lib/dfs/registration";

interface RouteParams {
    params: Promise<{ eventId: string }>;
}

/**
 * GET /api/events/{eventId}?arrType=STEVNE
 *
 * Returns exercises and target groups for one event.
 */
export const GET = async (req: Request, { params }: RouteParams) => {
    const guard = await requireDfsMember(req);
    if (!guard.ok) return guard.response;

    const { eventId } = await params;
    const url = new URL(req.url);
    const arrType = url.searchParams.get("arrType") ?? "STEVNE";

    const page = await loadRegistrationPage(eventId, arrType, guard.dfsCookies, guard.refreshFor);
    if (!page) {
        return buildDfsJson(
            req,
            guard.applyCookies,
            { error: "failed_to_load_event" },
            { status: 502 },
        );
    }

    return buildDfsJson(req, guard.applyCookies, {
        eventId: page.eventId,
        arrType: page.arrType,
        registrationClosed: page.registrationClosed,
        closedReason: page.closedReason,
        currentActor: page.currentActor,
        exercises: page.exercises,
        targetGroups: page.targetGroups,
        gunClassesRegular: page.gunClassesRegular,
        gunClassesTerrain: page.gunClassesTerrain,
    });
};

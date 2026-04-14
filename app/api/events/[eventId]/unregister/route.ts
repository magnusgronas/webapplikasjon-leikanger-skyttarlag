import { requireDfsMember, buildDfsJson, parseEventBody } from "@/lib/dfs/route-auth";
import { unregisterFromEvent } from "@/lib/dfs/registration";

interface RouteParams {
    params: Promise<{ eventId: string }>;
}

/**
 * POST /api/events/{eventId}/unregister
 *
 * Unregisters the current user from an event.
 * Body: `{ arrType?: string }` — defaults to "STEVNE".
 */
export const POST = async (req: Request, { params }: RouteParams) => {
    const guard = await requireDfsMember(req);
    if (!guard.ok) return guard.response;

    const [{ eventId }, parsed] = await Promise.all([
        params,
        parseEventBody<{ arrType?: string }>(req, guard.applyCookies),
    ]);
    if ("response" in parsed) return parsed.response;

    const success = await unregisterFromEvent(
        eventId,
        parsed.data.arrType ?? "STEVNE",
        guard.currentMember.memberId,
        guard.dfsCookies,
        guard.refreshFor,
    );

    if (!success) {
        return buildDfsJson(
            req,
            guard.applyCookies,
            { error: "unregistration_failed" },
            { status: 502 },
        );
    }

    return buildDfsJson(req, guard.applyCookies, { status: "unregistered" });
};

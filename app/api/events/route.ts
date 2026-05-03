import { NextResponse } from "next/server";
import { buildAuthenticatedJson } from "@/lib/auth/route-session";
import { flattenCalendarEvents } from "@/lib/dfs/parse-calendar";
import { fetchDfsJson } from "@/lib/dfs/route-calendar";

/**
 * GET /api/events — lists DFS calendar events for the authenticated user.
 *
 * Query params: `tab`, `dateFrom`, `dateTo`, optional `includeLocalEvents`,
 * `gunRegionId`, `exercise`.
 */
export const GET = async (req: Request) => {
    const url = new URL(req.url);
    const tab = url.searchParams.get("tab") ?? "all";
    const dateFrom = url.searchParams.get("dateFrom") ?? "";
    const dateTo = url.searchParams.get("dateTo") ?? "";

    if (!dateFrom || !dateTo) {
        return NextResponse.json({ error: "dateFrom and dateTo are required" }, { status: 400 });
    }

    const params = new URLSearchParams({ tab, dateFrom, dateTo });
    if (url.searchParams.get("includeLocalEvents") === "true") {
        params.set("includeLocalEvents", "true");
    }
    const gunRegionId = url.searchParams.get("gunRegionId");
    if (gunRegionId) params.set("gunRegionId", gunRegionId);
    const exercise = url.searchParams.get("exercise");
    if (exercise) params.set("exercise", exercise);

    const fetched = await fetchDfsJson(req, `/api/calendar?${params}`);
    if (!fetched.ok) return fetched.response;

    return buildAuthenticatedJson(req, fetched.apply, {
        events: flattenCalendarEvents(fetched.body),
    });
};

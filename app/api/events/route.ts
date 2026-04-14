import { NextResponse } from "next/server";
import { buildAuthenticatedJson, getAuthenticatedRouteClient } from "@/lib/auth/route-session";
import { dfs } from "@/lib/dfs/client";
import { flattenCalendarEvents } from "@/lib/dfs/parse-calendar";
import { getDfsCookiesForRoute, hasCookies } from "@/lib/dfs/route-cookies";
import { createRouteClient } from "@/lib/supabase/route";

/**
 * GET /api/events — lists DFS calendar events for the authenticated user.
 *
 * Query params: `tab` (mine|all), `dateFrom` (YYYY-MM-DD), `dateTo` (YYYY-MM-DD).
 */
export const GET = async (req: Request) => {
    const routeClient = await getAuthenticatedRouteClient(req);
    if (!routeClient) {
        const { applyCookies } = createRouteClient(req);
        return applyCookies(NextResponse.json({ error: "not_authenticated" }, { status: 401 }));
    }

    const cookieResult = await getDfsCookiesForRoute(req);
    if (!hasCookies(cookieResult)) {
        return buildAuthenticatedJson(
            req,
            routeClient.applyCookies,
            { error: cookieResult.error },
            { status: cookieResult.status },
        );
    }

    const url = new URL(req.url);
    const tab = url.searchParams.get("tab") ?? "all";
    const dateFrom = url.searchParams.get("dateFrom") ?? "";
    const dateTo = url.searchParams.get("dateTo") ?? "";

    if (!dateFrom || !dateTo) {
        return buildAuthenticatedJson(
            req,
            routeClient.applyCookies,
            { error: "dateFrom and dateTo are required" },
            { status: 400 },
        );
    }

    const params = new URLSearchParams({ tab, dateFrom, dateTo });
    const dfsPath = `/api/calendar?${params.toString()}`;

    let dfsRes: Response;
    try {
        dfsRes = await dfs(dfsPath, {
            cookies: cookieResult.cookies,
            refreshFor: cookieResult.refreshFor,
        });
    } catch {
        return buildAuthenticatedJson(
            req,
            routeClient.applyCookies,
            { error: "dfs_unavailable" },
            { status: 502 },
        );
    }

    if (!dfsRes.ok) {
        return buildAuthenticatedJson(
            req,
            routeClient.applyCookies,
            { error: "dfs_unavailable" },
            { status: 502 },
        );
    }

    let body: unknown;
    try {
        body = await dfsRes.json();
    } catch {
        return buildAuthenticatedJson(
            req,
            routeClient.applyCookies,
            { error: "dfs_invalid_response" },
            { status: 502 },
        );
    }

    const events = flattenCalendarEvents(body);

    return buildAuthenticatedJson(req, routeClient.applyCookies, { events });
};

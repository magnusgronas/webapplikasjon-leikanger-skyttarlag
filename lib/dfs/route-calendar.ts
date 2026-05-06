import { NextResponse } from "next/server";
import { buildAuthenticatedJson, getAuthenticatedRouteClient } from "@/lib/auth/route-session";
import { dfs } from "@/lib/dfs/client";
import { getDfsCookiesForRoute, hasCookies } from "@/lib/dfs/route-cookies";
import { getClientIp } from "@/lib/security/rate-limit";
import { checkDfsDataRateLimit } from "@/lib/security/rate-limit-config";
import { createRouteClient } from "@/lib/supabase/route";

type ApplyCookies = (response: NextResponse) => NextResponse;

interface CalendarFetchOk {
    ok: true;
    body: unknown;
    apply: ApplyCookies;
}

interface CalendarFetchErr {
    ok: false;
    response: NextResponse;
}

/**
 * Authenticates the route session, forwards DFS cookies, and fetches a path on the DFS calendar API.
 * Returns either the parsed JSON body or a ready-to-return error response.
 *
 * @param req Incoming request with session cookies.
 * @param dfsPath Path relative to `https://mittdfs.no` (e.g. `/api/calendar?...`).
 */
export const fetchDfsJson = async (
    req: Request,
    dfsPath: string,
): Promise<CalendarFetchOk | CalendarFetchErr> => {
    const routeClient = await getAuthenticatedRouteClient(req);
    if (!routeClient) {
        const unauthorized = NextResponse.json({ error: "not_authenticated" }, { status: 401 });
        return {
            ok: false,
            response: createRouteClient(req).applyCookies(unauthorized),
        };
    }

    const limited = checkDfsDataRateLimit(routeClient.authUserId, getClientIp(req));
    if (limited) {
        return {
            ok: false,
            response: routeClient.applyCookies(limited),
        };
    }

    const cookieResult = await getDfsCookiesForRoute(req);
    if (!hasCookies(cookieResult)) {
        return {
            ok: false,
            response: buildAuthenticatedJson(
                req,
                routeClient.applyCookies,
                { error: cookieResult.error },
                { status: cookieResult.status },
            ),
        };
    }

    let dfsRes: Response;
    try {
        dfsRes = await dfs(dfsPath, {
            cookies: cookieResult.cookies,
            refreshFor: cookieResult.refreshFor,
        });
    } catch {
        return {
            ok: false,
            response: buildAuthenticatedJson(
                req,
                routeClient.applyCookies,
                { error: "dfs_unavailable" },
                { status: 502 },
            ),
        };
    }

    if (!dfsRes.ok) {
        return {
            ok: false,
            response: buildAuthenticatedJson(
                req,
                routeClient.applyCookies,
                { error: "dfs_unavailable" },
                { status: 502 },
            ),
        };
    }

    let body: unknown;
    try {
        body = await dfsRes.json();
    } catch {
        return {
            ok: false,
            response: buildAuthenticatedJson(
                req,
                routeClient.applyCookies,
                { error: "dfs_invalid_response" },
                { status: 502 },
            ),
        };
    }

    return { ok: true, body, apply: routeClient.applyCookies };
};

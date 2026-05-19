import { NextResponse } from "next/server";
import { getSessionUserId, applyRollingSession } from "@/lib/auth/session";
import { createRouteClient } from "@/lib/supabase/route";

export interface AuthenticatedRouteClient {
    authUserId: string;
    supabase: ReturnType<typeof createRouteClient>["supabase"];
    applyCookies: ReturnType<typeof createRouteClient>["applyCookies"];
}

/**
 * Resolves the current authenticated route client from the app and Supabase sessions.
 *
 * @param req Incoming request.
 * @returns Authenticated route client, or `null` if the sessions do not match.
 */
export const getAuthenticatedRouteClient = async (
    req: Request,
): Promise<AuthenticatedRouteClient | null> => {
    const authUserId = getSessionUserId(req);
    if (!authUserId) {
        return null;
    }

    const routeClient = createRouteClient(req);
    const result = await routeClient.supabase.auth.getUser();
    if (result.error || result.data.user?.id !== authUserId) {
        return null;
    }

    return {
        authUserId,
        supabase: routeClient.supabase,
        applyCookies: routeClient.applyCookies,
    };
};

/**
 * Builds a JSON response with both the rolling app session and Supabase auth cookies applied.
 *
 * @param req Incoming request.
 * @param applyCookies Supabase cookie applier for this request.
 * @param body JSON body.
 * @param init Response init.
 * @returns Response with refreshed auth cookies.
 */
export const buildAuthenticatedJson = (
    req: Request,
    applyCookies: (response: NextResponse) => NextResponse,
    body: unknown,
    init?: ResponseInit,
) => applyCookies(applyRollingSession(req, NextResponse.json(body, init)));

import { NextResponse } from "next/server";
import { applyRollingSession, getDeviceId, getSessionUserId } from "@/lib/auth/session";
import { forwardCookies } from "@/lib/dfs/client";
import { getStoredDfsSession } from "@/lib/dfs/stored-session";
import { createRouteClient } from "@/lib/supabase/route";

/**
 * Returns whether the current browser has an app session or DFS session.
 *
 * @param req Incoming request with app and DFS cookies.
 * @returns Session status for the current browser.
 */
export async function GET(req: Request) {
    const { supabase, applyCookies } = createRouteClient(req);
    const forwardedCookies = forwardCookies(req);
    const hasDfsCookie = forwardedCookies.includes(".EPiServerLogin");
    const authUserId = getSessionUserId(req);
    let hasMatchingLocalAuth = false;

    if (authUserId) {
        const result = await supabase.auth.getUser();
        hasMatchingLocalAuth = !result.error && result.data.user?.id === authUserId;
    }

    let hasStoredDfsSession = false;
    if (authUserId) {
        const deviceId = getDeviceId(req);
        if (deviceId) {
            const stored = await getStoredDfsSession(authUserId, deviceId);
            hasStoredDfsSession = Boolean(stored);
        }
    }

    const response = NextResponse.json({
        loggedIn: hasMatchingLocalAuth,
        hasDfsSession: hasDfsCookie || hasStoredDfsSession,
    });

    if (hasMatchingLocalAuth) {
        return applyCookies(applyRollingSession(req, response));
    }

    return applyCookies(response);
}

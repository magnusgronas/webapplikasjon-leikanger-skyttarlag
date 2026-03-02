import { NextResponse } from "next/server";
import { applyRollingSession, getDeviceId, getSessionUserId } from "@/lib/auth/session";
import { forwardCookies } from "@/lib/dfs/client";
import { getStoredDfsSession } from "@/lib/dfs/stored-session";

export async function GET(req: Request) {
    const forwardedCookies = forwardCookies(req);
    const hasDfsCookie = forwardedCookies.includes(".EPiServerLogin");
    const authUserId = getSessionUserId(req);

    let hasStoredDfsSession = false;
    if (authUserId) {
        const deviceId = getDeviceId(req);
        if (deviceId) {
            const stored = await getStoredDfsSession(authUserId, deviceId);
            hasStoredDfsSession = Boolean(stored);
        }
    }

    const response = NextResponse.json({
        loggedIn: Boolean(authUserId || hasDfsCookie),
        hasDfsSession: hasDfsCookie || hasStoredDfsSession,
    });

    return applyRollingSession(req, response);
}

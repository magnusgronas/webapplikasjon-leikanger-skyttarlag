import { getDeviceId, getSessionUserId } from "@/lib/auth/session";
import type { DfsRefreshTarget } from "@/lib/dfs/client";
import { getStoredDfsCookieHeader } from "@/lib/dfs/stored-session";

interface CookieResult {
    cookies: string;
    refreshFor: DfsRefreshTarget;
}

interface CookieError {
    error: string;
    status: number;
}

/**
 * Resolves the current user's DFS cookie header for API routes.
 *
 * @param req Incoming request.
 * @returns DFS cookie header plus a refresh target, or an error with HTTP status.
 */
export const getDfsCookiesForRoute = async (req: Request): Promise<CookieResult | CookieError> => {
    const userId = getSessionUserId(req);
    if (!userId) {
        return { error: "Not authenticated", status: 401 };
    }

    const deviceId = getDeviceId(req);
    if (!deviceId) {
        return { error: "Missing device id", status: 401 };
    }

    const cookies = await getStoredDfsCookieHeader(userId, deviceId);
    if (!cookies) {
        return { error: "dfs_session_expired", status: 403 };
    }

    return { cookies, refreshFor: { authUserId: userId, deviceId } };
};

/** Type guard for a successful cookie resolution. */
export const hasCookies = (result: CookieResult | CookieError): result is CookieResult =>
    "cookies" in result;

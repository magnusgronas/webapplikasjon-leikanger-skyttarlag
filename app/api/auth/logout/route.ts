import { NextResponse } from "next/server";
import { clearSessionCookie, getDeviceId, getSessionUserId } from "@/lib/auth/session";
import { dfs, forwardCookies, extractSetCookies } from "@/lib/dfs/client";
import { deleteStoredDfsSession } from "@/lib/dfs/stored-session";

const COOKIES_TO_CLEAR = [
    ".EPiServerLogin",
    "ASP.NET_SessionId",
    ".ASPXAUTH",
    ".ASPXROLES",
] as const;

/**
 * Logs the current browser out of the app and clears any stored DFS session.
 *
 * @param req Incoming request with app and DFS cookies.
 * @returns Logout response with cleared cookies.
 */
export async function POST(req: Request) {
    const resp = NextResponse.json({ ok: true });

    const authUserId = getSessionUserId(req);
    const deviceId = getDeviceId(req);
    if (authUserId && deviceId) {
        await deleteStoredDfsSession(authUserId, deviceId);
    }

    try {
        const res = await dfs("/Auth/Logout", {
            method: "POST",
            cookies: forwardCookies(req),
        });

        for (const cookie of extractSetCookies(res)) {
            resp.headers.append("Set-Cookie", cookie);
        }
    } catch {
        // Clear local cookies
    }

    for (const name of COOKIES_TO_CLEAR) {
        resp.cookies.set({
            name,
            value: "",
            path: "/",
            maxAge: 0,
            expires: new Date(0),
            httpOnly: true,
        });
    }

    clearSessionCookie(resp);

    return resp;
}

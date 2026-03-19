import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth/session";
import { signOutRouteAuth } from "@/lib/auth/supabase-auth";
import { dfs, forwardCookies, extractSetCookies } from "@/lib/dfs/client";

const COOKIES_TO_CLEAR = [
    ".EPiServerLogin",
    "ASP.NET_SessionId",
    ".ASPXAUTH",
    ".ASPXROLES",
] as const;

/**
 * Logs the current browser out of the app and clears active DFS cookies.
 *
 * @param req Incoming request with app and DFS cookies.
 * @returns Logout response with cleared cookies.
 */
export async function POST(req: Request) {
    const resp = NextResponse.json({ ok: true });

    await signOutRouteAuth(req, resp);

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

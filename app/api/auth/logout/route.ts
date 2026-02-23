import { NextResponse } from "next/server";
import { dfs, forwardCookies, extractSetCookies } from "@/lib/dfs/client";

const COOKIES_TO_CLEAR = [
    ".EPiServerLogin",
    "ASP.NET_SessionId",
    "BrowserId",
    ".ASPXAUTH",
    ".ASPXROLES",
] as const;

export async function POST(req: Request) {
    const resp = NextResponse.json({ ok: true });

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

    return resp;
}

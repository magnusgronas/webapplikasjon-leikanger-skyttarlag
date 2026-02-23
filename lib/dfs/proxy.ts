import { NextResponse } from "next/server";
import { dfs, extractSetCookies } from "@/lib/dfs/client";

export const proxyPost = async (
    path: string,
    body: Record<string, string>,
): Promise<NextResponse> => {
    const res = await dfs(path, { method: "POST", body });
    const data: unknown = await res.json();
    const resp = NextResponse.json(data);

    const cookies = extractSetCookies(res);
    console.warn(`[dfs-proxy] ${path} → ${cookies.length} cookies`);
    for (const cookie of cookies) {
        console.warn(`[dfs-proxy] Set-Cookie: ${cookie}`);
        resp.headers.append("Set-Cookie", cookie);
    }

    return resp;
};
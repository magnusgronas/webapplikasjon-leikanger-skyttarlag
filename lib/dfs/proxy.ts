import { NextResponse } from "next/server";
import { dfs, extractSetCookies } from "@/lib/dfs/client";

/**
 * Proxies a POST request to DFS and forwards any response cookies.
 *
 * @param path DFS path relative to `https://mittdfs.no`.
 * @param body JSON payload sent to DFS.
 * @returns JSON response with rewritten DFS cookies.
 */
export const proxyPost = async (
    path: string,
    body: Record<string, unknown>,
): Promise<NextResponse> => {
    try {
        const res = await dfs(path, { method: "POST", body });
        const data: unknown = await res.json();
        const resp = NextResponse.json(data);

        const cookies = extractSetCookies(res);
        for (const cookie of cookies) {
            resp.headers.append("Set-Cookie", cookie);
        }

        return resp;
    } catch {
        return NextResponse.json({ error: "dfs_unavailable" }, { status: 502 });
    }
};

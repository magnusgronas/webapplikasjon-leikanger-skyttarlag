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
    for (const cookie of cookies) {
        resp.headers.append("Set-Cookie", cookie);
    }

    return resp;
};

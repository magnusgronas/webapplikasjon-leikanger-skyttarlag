import { proxyPost } from "@/lib/dfs/proxy";

export async function POST(req: Request) {
    const { email, password } = (await req.json()) as Record<string, string>;
    return proxyPost("/Auth/Login", { username: email, password });
}
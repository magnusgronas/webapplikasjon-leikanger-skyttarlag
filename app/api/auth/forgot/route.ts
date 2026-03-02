import { proxyPost } from "@/lib/dfs/proxy";

export async function POST(req: Request) {
    const { email } = (await req.json()) as Record<string, string>;
    return proxyPost("/Auth/ForgotPassword", { username: email });
}

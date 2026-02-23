import { proxyPost } from "@/lib/dfs/proxy";

export async function POST(req: Request) {
    const { email, password, oneTimePassword } = (await req.json()) as Record<string, string>;
    return proxyPost("/Auth/VerifyOtp", { username: email, password, oneTimePassword });
}
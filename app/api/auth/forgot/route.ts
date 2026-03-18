import { proxyPost } from "@/lib/dfs/proxy";

/**
 * Starts the DFS forgot-password flow for the submitted email address.
 *
 * @param req Incoming request with the email address.
 * @returns Proxied DFS response.
 */
export async function POST(req: Request) {
    const { email } = (await req.json()) as Record<string, string>;
    return proxyPost("/Auth/ForgotPassword", { username: email });
}

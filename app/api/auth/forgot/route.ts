import { proxyPost } from "@/lib/dfs/proxy";
import { getClientIp } from "@/lib/security/rate-limit";
import { checkOtpRateLimit } from "@/lib/security/rate-limit-config";

/**
 * Starts the DFS forgot-password flow for the submitted email address.
 *
 * @param req Incoming request with the email address.
 * @returns Proxied DFS response.
 */
export async function POST(req: Request) {
    const ip = getClientIp(req);
    const { email } = (await req.json()) as Record<string, string>;

    const limited = checkOtpRateLimit(ip, email);
    if (limited) return limited;

    return proxyPost("/Auth/ForgotPassword", { username: email });
}

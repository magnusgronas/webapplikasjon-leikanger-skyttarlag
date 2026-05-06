import type { OtpMethod } from "@/app/logg-inn/data";
import { proxyPost } from "@/lib/dfs/proxy";
import { getClientIp } from "@/lib/security/rate-limit";
import { checkOtpRateLimit } from "@/lib/security/rate-limit-config";

const OTP_PATHS: Record<OtpMethod, string> = {
    sms: "/Auth/SendOtpOnSms",
    email: "/Auth/SendOtpOnMail",
};

/**
 * Requests a DFS one-time password over the selected delivery method.
 *
 * @param req Incoming request with email, password, and OTP method.
 * @returns Proxied DFS response.
 */
export async function POST(req: Request) {
    const ip = getClientIp(req);
    const { email, password, method } = (await req.json()) as Record<string, string>;

    const limited = checkOtpRateLimit(ip, email);
    if (limited) return limited;

    const path = OTP_PATHS[method as OtpMethod] ?? OTP_PATHS.sms;
    return proxyPost(path, { username: email, password });
}

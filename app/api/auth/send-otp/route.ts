import type { OtpMethod } from "@/app/logg-inn/data";
import { proxyPost } from "@/lib/dfs/proxy";

const OTP_PATHS: Record<OtpMethod, string> = {
    sms: "/Auth/SendOtpOnSms",
    email: "/Auth/SendOtpOnMail",
};

export async function POST(req: Request) {
    const { email, password, method } = (await req.json()) as Record<string, string>;
    const path = OTP_PATHS[method as OtpMethod] ?? OTP_PATHS.sms;
    return proxyPost(path, { username: email, password });
}

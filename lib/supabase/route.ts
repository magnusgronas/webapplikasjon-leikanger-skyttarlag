import { createServerClient, parseCookieHeader, type CookieOptions } from "@supabase/ssr";
import { NextResponse } from "next/server";

const isProduction = process.env.NODE_ENV === "production";
const SUPABASE_AUTH_COOKIE_NAME = "sb-skytter-auth";
const SUPABASE_AUTH_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

interface PendingCookie {
    name: string;
    value: string;
    options: CookieOptions;
}

const readCookies = (req: Request) => {
    const cookieHeader = req.headers.get("cookie") ?? "";
    return parseCookieHeader(cookieHeader).map((cookie) => ({
        name: cookie.name,
        value: cookie.value ?? "",
    }));
};

const buildCookieOptions = (options: CookieOptions): CookieOptions => ({
    ...options,
    httpOnly: true,
    maxAge: options.maxAge ?? SUPABASE_AUTH_COOKIE_MAX_AGE,
    path: options.path ?? "/",
    sameSite: options.sameSite ?? "lax",
    secure: options.secure ?? isProduction,
});

/**
 * Creates a request-scoped Supabase client and captures auth cookies for the response.
 *
 * @param req Incoming request.
 * @returns Supabase client plus a response cookie applier.
 */
export const createRouteClient = (req: Request) => {
    const pendingCookies = new Map<string, PendingCookie>();

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY!,
        {
            cookieOptions: {
                maxAge: SUPABASE_AUTH_COOKIE_MAX_AGE,
                name: SUPABASE_AUTH_COOKIE_NAME,
                path: "/",
                sameSite: "lax",
                secure: isProduction,
            },
            cookies: {
                getAll() {
                    return readCookies(req);
                },
                setAll(cookiesToSet) {
                    for (const cookie of cookiesToSet) {
                        pendingCookies.set(cookie.name, {
                            name: cookie.name,
                            value: cookie.value,
                            options: buildCookieOptions(cookie.options ?? {}),
                        });
                    }
                },
            },
        },
    );

    return {
        supabase,
        applyCookies(response: NextResponse) {
            for (const cookie of pendingCookies.values()) {
                response.cookies.set({
                    name: cookie.name,
                    value: cookie.value,
                    ...cookie.options,
                });
            }

            return response;
        },
    };
};

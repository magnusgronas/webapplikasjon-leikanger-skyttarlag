import { createServerClient, parseCookieHeader, type CookieOptions } from "@supabase/ssr";
import type { AuthError, User } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

const isProduction = process.env.NODE_ENV === "production";
const SUPABASE_AUTH_COOKIE_NAME = "sb-skytter-auth";
const SUPABASE_AUTH_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;
const SUPABASE_COOKIE_PREFIX = "sb-";

const STALE_SESSION_ERROR_CODES = new Set([
    "refresh_token_not_found",
    "refresh_token_already_used",
    "session_not_found",
]);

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

const isAuthError = (error: unknown): error is AuthError => {
    return (
        typeof error === "object" &&
        error !== null &&
        "__isAuthError" in error &&
        (error as { __isAuthError?: unknown }).__isAuthError === true
    );
};

const isStaleSessionError = (error: AuthError): boolean => {
    const code = (error as AuthError & { code?: string }).code;
    return typeof code === "string" && STALE_SESSION_ERROR_CODES.has(code);
};

/**
 * Creates a request-scoped Supabase client and captures auth cookies for the response.
 *
 * `supabase.auth.getUser` is wrapped to catch refresh-token failures loudly: the
 * error is logged with structured context, the stale Supabase cookies are scheduled
 * for clearing on the response so the failure does not repeat, and `getUser` returns
 * `{ user: null, error }` so callers handle it as an unauthenticated request.
 *
 * @param req Incoming request.
 * @returns Supabase client plus a response cookie applier.
 */
export const createRouteClient = (req: Request) => {
    const pendingCookies = new Map<string, PendingCookie>();
    let staleSessionDetected = false;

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

    const originalGetUser = supabase.auth.getUser.bind(supabase.auth);
    supabase.auth.getUser = (async (): Promise<
        { data: { user: User }; error: null } | { data: { user: null }; error: AuthError }
    > => {
        try {
            return await originalGetUser();
        } catch (error) {
            if (isAuthError(error) && isStaleSessionError(error)) {
                staleSessionDetected = true;
                console.error("supabase_stale_session", {
                    code: (error as AuthError & { code?: string }).code,
                    status: error.status,
                    message: error.message,
                });
                return { data: { user: null }, error };
            }
            throw error;
        }
    }) as typeof supabase.auth.getUser;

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

            if (staleSessionDetected) {
                for (const { name } of readCookies(req)) {
                    if (name.startsWith(SUPABASE_COOKIE_PREFIX) && !pendingCookies.has(name)) {
                        response.cookies.set({
                            name,
                            value: "",
                            path: "/",
                            httpOnly: true,
                            sameSite: "lax",
                            secure: isProduction,
                            maxAge: 0,
                            expires: new Date(0),
                        });
                    }
                }
            }

            return response;
        },
    };
};

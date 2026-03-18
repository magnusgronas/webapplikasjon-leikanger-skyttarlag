import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createRouteClient } from "@/lib/supabase/route";

/**
 * Creates a short-lived Supabase client for email/password auth calls.
 *
 * @returns Supabase client with session persistence disabled.
 * @throws When the required public Supabase environment variables are missing.
 */
const createPasswordClient = () => {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY;

    if (!supabaseUrl || !publishableKey) {
        throw new Error("Missing Supabase public environment variables.");
    }

    return createClient(supabaseUrl, publishableKey, {
        auth: {
            autoRefreshToken: false,
            persistSession: false,
        },
    });
};

/**
 * Normalizes an auth email before sign-in or lookup.
 *
 * @param email Raw auth email.
 * @returns Trimmed lowercase email.
 */
const normalizeEmail = (email: string): string => email.trim().toLowerCase();

/**
 * Detects the Supabase error returned when a user already exists.
 *
 * @param message Supabase error message.
 * @returns `true` if the message indicates an existing user; otherwise `false`.
 */
const isAlreadyRegisteredError = (message: string): boolean => {
    const value = message.toLowerCase();
    return value.includes("already") && value.includes("registered");
};

/**
 * Finds a Supabase auth user id by email through the admin API.
 *
 * @param adminClient Supabase admin client.
 * @param email Login email.
 * @returns Auth user id, or `null` if no matching user exists.
 */
const findAuthUserByEmail = async (
    adminClient: SupabaseClient,
    email: string,
): Promise<string | null> => {
    const normalized = normalizeEmail(email);
    const perPage = 200;

    for (let page = 1; page <= 20; page += 1) {
        const result = await adminClient.auth.admin.listUsers({ page, perPage });
        if (result.error) {
            throw result.error;
        }

        const found = result.data.users.find(
            (user) => (user.email ? normalizeEmail(user.email) : "") === normalized,
        );
        if (found) {
            return found.id;
        }

        if (result.data.users.length < perPage) {
            break;
        }
    }

    return null;
};

/**
 * Signs in with Supabase email/password auth.
 *
 * @param email Login email.
 * @param password Login password.
 * @returns Auth user id if the credentials are valid, or `null` otherwise.
 */
export const signInLocalAuth = async (
    email: string,
    password: string,
): Promise<{ userId: string } | null> => {
    const client = createPasswordClient();
    const result = await client.auth.signInWithPassword({
        email: normalizeEmail(email),
        password,
    });

    if (result.error || !result.data.user) {
        return null;
    }

    return { userId: result.data.user.id };
};

/**
 * Signs in with Supabase email/password auth and stores the route session cookies.
 *
 * @param req Incoming request.
 * @param resp Response that should receive Supabase auth cookies.
 * @param email Login email.
 * @param password Login password.
 * @returns Auth user id if the credentials are valid, or `null` otherwise.
 */
export const signInRouteAuth = async (
    req: Request,
    email: string,
    password: string,
): Promise<{ userId: string; applyCookies: (resp: NextResponse) => NextResponse } | null> => {
    const { supabase, applyCookies } = createRouteClient(req);
    const result = await supabase.auth.signInWithPassword({
        email: normalizeEmail(email),
        password,
    });

    if (result.error || !result.data.user) {
        return null;
    }

    return {
        userId: result.data.user.id,
        applyCookies,
    };
};

/**
 * Clears the Supabase route session cookies from the current browser session.
 *
 * @param req Incoming request.
 * @param resp Response that should clear Supabase auth cookies.
 */
export const signOutRouteAuth = async (req: Request, resp: NextResponse) => {
    const { supabase, applyCookies } = createRouteClient(req);
    await supabase.auth.signOut();
    applyCookies(resp);
};

/**
 * Creates or updates the matching Supabase auth user after a DFS login.
 *
 * @param email Login email.
 * @param password Login password mirrored into Supabase auth.
 * @returns Auth user id if sign-in or sync succeeds, or `null` otherwise.
 */
export const syncLocalAuthFromDfsLogin = async (
    email: string,
    password: string,
): Promise<{ userId: string } | null> => {
    const normalizedEmail = normalizeEmail(email);
    const signedIn = await signInLocalAuth(normalizedEmail, password);
    if (signedIn) {
        return signedIn;
    }

    const adminClient = createAdminClient();
    const createResult = await adminClient.auth.admin.createUser({
        email: normalizedEmail,
        password,
        email_confirm: true,
    });

    if (!createResult.error && createResult.data.user) {
        return { userId: createResult.data.user.id };
    }

    if (!createResult.error || !isAlreadyRegisteredError(createResult.error.message)) {
        return null;
    }

    const existingUserId = await findAuthUserByEmail(adminClient, normalizedEmail);
    if (!existingUserId) {
        return null;
    }

    const updateResult = await adminClient.auth.admin.updateUserById(existingUserId, {
        password,
        email_confirm: true,
    });

    if (updateResult.error) {
        return null;
    }

    return { userId: existingUserId };
};

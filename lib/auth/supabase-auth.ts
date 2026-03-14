import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";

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

const normalizeEmail = (email: string): string => email.trim().toLowerCase();

const isAlreadyRegisteredError = (message: string): boolean => {
    const value = message.toLowerCase();
    return value.includes("already") && value.includes("registered");
};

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

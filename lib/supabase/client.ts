import { createBrowserClient } from "@supabase/ssr";

/**
 * Creates a browser Supabase client for client-side auth and queries.
 *
 * @returns Browser Supabase client.
 */
export const createClient = () =>
    createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY!,
    );

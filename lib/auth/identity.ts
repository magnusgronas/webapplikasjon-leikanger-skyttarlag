import { createAdminClient } from "@/lib/supabase/admin";

export interface AuthIdentityRecord {
    auth_user_id: string;
    email: string;
    member_id: string | null;
}

const normalizeEmail = (email: string): string => email.trim().toLowerCase();

/**
 * Creates or updates the auth identity row.
 *
 * @param authUserId Auth user id.
 * @param email Login email for the user.
 * @param memberId Optional linked member id.
 * @returns `true` if the identity row was saved; otherwise `false`.
 */
export const upsertAuthIdentity = async (
    authUserId: string,
    email: string,
    memberId: string | null = null,
) => {
    const adminClient = createAdminClient();
    const now = new Date().toISOString();

    const payload: Record<string, string | null> = {
        auth_user_id: authUserId,
        email: normalizeEmail(email),
        member_id: memberId,
        updated_at: now,
    };

    if (memberId === null) {
        delete payload.member_id;
    }

    const result = await adminClient
        .from("member_auth_identity")
        .upsert(payload, { onConflict: "auth_user_id" });

    return !result.error;
};

/**
 * Links an auth identity row to a member row.
 *
 * @param authUserId Auth user id.
 * @param memberId Member id from the local member table.
 * @returns `true` if the link was saved; otherwise `false`.
 */
export const linkAuthIdentityToMember = async (authUserId: string, memberId: string) => {
    const adminClient = createAdminClient();

    const result = await adminClient
        .from("member_auth_identity")
        .update({ member_id: memberId, updated_at: new Date().toISOString() })
        .eq("auth_user_id", authUserId);

    return !result.error;
};

/**
 * Loads the auth identity row.
 *
 * @param authUserId Auth user id.
 * @returns Auth identity row, or `null` if it does not exist.
 */
export const getAuthIdentity = async (authUserId: string): Promise<AuthIdentityRecord | null> => {
    const adminClient = createAdminClient();

    const result = await adminClient
        .from("member_auth_identity")
        .select("auth_user_id, email, member_id")
        .eq("auth_user_id", authUserId)
        .maybeSingle();

    if (result.error || !result.data) {
        return null;
    }

    return result.data as AuthIdentityRecord;
};

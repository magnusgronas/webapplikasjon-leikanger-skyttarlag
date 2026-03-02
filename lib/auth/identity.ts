import { createAdminClient } from "@/lib/supabase/admin";

interface AuthIdentityRecord {
    auth_user_id: string;
    email: string;
    member_id: string | null;
}

const normalizeEmail = (email: string): string => email.trim().toLowerCase();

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

export const linkAuthIdentityToMember = async (authUserId: string, memberId: string) => {
    const adminClient = createAdminClient();

    const result = await adminClient
        .from("member_auth_identity")
        .update({ member_id: memberId, updated_at: new Date().toISOString() })
        .eq("auth_user_id", authUserId);

    return !result.error;
};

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

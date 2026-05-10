import { createAdminClient } from "@/lib/supabase/admin";

export interface InfoBannerInput {
    title: string;
    content: string;
    type: "info" | "warning" | "error";
    is_active: boolean;
}

export async function createOrUpdateInfoBanner(clubId: number, input: InfoBannerInput) {
    const adminClient = createAdminClient();

    const { data: existing } = await adminClient
        .from("info_banner")
        .select("id")
        .eq("shooting_club_id", clubId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

    if (existing) {
        return await adminClient
            .from("info_banner")
            .update({
                ...input,
                updated_at: new Date().toISOString(),
            })
            .eq("id", existing.id)
            .select()
            .single();
    } else {
        return await adminClient
            .from("info_banner")
            .insert([
                {
                    ...input,
                    shooting_club_id: clubId,
                },
            ])
            .select()
            .single();
    }
}

export async function deleteInfoBanner(clubId: number) {
    const adminClient = createAdminClient();
    return await adminClient.from("info_banner").delete().eq("shooting_club_id", clubId);
}

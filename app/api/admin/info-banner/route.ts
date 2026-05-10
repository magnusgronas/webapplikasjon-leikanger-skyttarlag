import { requireDugnadAdmin } from "@/lib/dugnad/route-auth";
import { buildAuthenticatedJson } from "@/lib/auth/route-session";
import { createOrUpdateInfoBanner, deleteInfoBanner } from "@/lib/admin/banner/banner-mutation";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(req: Request) {
    const guard = await requireDugnadAdmin(req);
    if (!guard.ok) return guard.response;

    try {
        const adminClient = createAdminClient();
        const { data, error } = await adminClient
            .from("info_banner")
            .select("*")
            .eq("shooting_club_id", guard.currentMember.clubId)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();

        if (error) throw error;

        return buildAuthenticatedJson(req, guard.routeClient.applyCookies, data || {});
    } catch (error) {
        console.error("Feil ved henting av admin info banner:", error);
        return buildAuthenticatedJson(
            req,
            guard.routeClient.applyCookies,
            { error: "Intern serverfeil" },
            { status: 500 },
        );
    }
}

export async function POST(req: Request) {
    const guard = await requireDugnadAdmin(req);
    if (!guard.ok) return guard.response;

    try {
        const input = await req.json();
        const { data, error } = await createOrUpdateInfoBanner(guard.currentMember.clubId, input);

        if (error) throw error;

        return buildAuthenticatedJson(req, guard.routeClient.applyCookies, { banner: data });
    } catch (error) {
        console.error("Feil ved lagring av info banner:", error);
        return buildAuthenticatedJson(
            req,
            guard.routeClient.applyCookies,
            { error: "Kunne ikke lagre info banner" },
            { status: 500 },
        );
    }
}

export async function DELETE(req: Request) {
    const guard = await requireDugnadAdmin(req);
    if (!guard.ok) return guard.response;

    try {
        const { error } = await deleteInfoBanner(guard.currentMember.clubId);

        if (error) throw error;

        return buildAuthenticatedJson(req, guard.routeClient.applyCookies, { success: true });
    } catch (error) {
        console.error("Feil ved sletting av info banner:", error);
        return buildAuthenticatedJson(
            req,
            guard.routeClient.applyCookies,
            { error: "Kunne ikke slette info banner" },
            { status: 500 },
        );
    }
}

import { requireDugnadAdmin } from "@/lib/dugnad/route-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildAuthenticatedJson } from "@/lib/auth/route-session";
import { createTrainingGroup } from "@/lib/admin/training-group-mutation";
import { handleTrainingGroupMutationResponse } from "@/lib/admin/training-group-route";

export async function GET(req: Request) {
    const guard = await requireDugnadAdmin(req);
    if (!guard.ok) return guard.response;

    try {
        const adminClient = createAdminClient();

        const { data: groups, error } = await adminClient
            .from("training_group")
            .select(
                `*, 
                training_group_member(member(id, name)), 
                training_group_schedule(*, lanes(name))
                `,
            )
            .order("name", { ascending: true });

        if (error) throw error;

        return buildAuthenticatedJson(req, guard.routeClient.applyCookies, { groups });
    } catch (error) {
        console.error("Feil ved henting av treningsgrupper:", error);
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
        const { name, description } = await req.json();
        const { data, error } = await createTrainingGroup(guard, name, description);

        return handleTrainingGroupMutationResponse(req, guard.routeClient, data, error);
    } catch (error) {
        console.error("Feil ved opprettelse av gruppe:", error);
        return buildAuthenticatedJson(
            req,
            guard.routeClient.applyCookies,
            { error: "Kunne ikke opprette gruppe" },
            { status: 500 },
        );
    }
}

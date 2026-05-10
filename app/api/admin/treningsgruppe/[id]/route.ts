import { buildAuthenticatedJson } from "@/lib/auth/route-session";
import { trainingGroupAdminHandler } from "@/lib/admin/training-group-route";
import { updateTrainingGroup, deleteTrainingGroup } from "@/lib/admin/training-group-mutation";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
    return trainingGroupAdminHandler(req, params, async (guard) => {
        const { name, description } = await req.json();
        const { data, error } = await updateTrainingGroup(guard, name, description);

        if (error) {
            if (error.code === "23505") {
                return buildAuthenticatedJson(
                    req,
                    guard.routeClient.applyCookies,
                    { error: "group_already_exists" },
                    { status: 409 },
                );
            }
            throw error;
        }

        return buildAuthenticatedJson(req, guard.routeClient.applyCookies, { group: data });
    });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
    return trainingGroupAdminHandler(req, params, async (guard) => {
        const { error } = await deleteTrainingGroup(guard);
        if (error) throw error;
        return buildAuthenticatedJson(req, guard.routeClient.applyCookies, { success: true });
    });
}

import { buildAuthenticatedJson } from "@/lib/auth/route-session";
import { trainingGroupAdminHandler } from "@/lib/admin/training-group-route";
import {
    addTrainingGroupSchedule,
    removeTrainingGroupSchedule,
} from "@/lib/admin/training-group-mutation";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
    return trainingGroupAdminHandler(req, params, async (ctx) => {
        const data = await req.json();
        const { data: res, error } = await addTrainingGroupSchedule(ctx, data);
        if (error) throw error;
        return buildAuthenticatedJson(req, ctx.routeClient.applyCookies, { schedule: res });
    });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
    return trainingGroupAdminHandler(req, params, async (ctx) => {
        const { searchParams } = new URL(req.url);
        const scheduleId = searchParams.get("id");
        if (!scheduleId) {
            return buildAuthenticatedJson(
                req,
                ctx.routeClient.applyCookies,
                { error: "Mangler ID" },
                { status: 400 },
            );
        }
        const { error: e } = await removeTrainingGroupSchedule(ctx, scheduleId);
        if (e) throw e;
        return buildAuthenticatedJson(req, ctx.routeClient.applyCookies, { success: true });
    });
}

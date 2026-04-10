import { NextResponse } from "next/server";
import {
    resolveDugnadAdminTask,
    buildDugnadJson,
    type DugnadRouteClient,
} from "@/lib/dugnad/route-auth";
import { parseTaskMutationInput } from "@/lib/dugnad/task-mutation";

const withAdminTask = async (
    req: Request,
    ctx: { params: Promise<{ taskId: string }> },
    handler: (input: { routeClient: DugnadRouteClient; taskId: number }) => Promise<NextResponse>,
) => {
    const { taskId: taskIdValue } = await ctx.params;
    const task = await resolveDugnadAdminTask(req, taskIdValue);
    if (!task.ok) {
        return task.response;
    }

    return handler({ routeClient: task.routeClient, taskId: task.taskId });
};

/**
 * Updates one dugnad task for the current member's club.
 */
export async function PATCH(req: Request, ctx: { params: Promise<{ taskId: string }> }) {
    return withAdminTask(req, ctx, async ({ routeClient, taskId }) => {
        const parsed = parseTaskMutationInput(await req.json().catch(() => null));
        if (!parsed.ok) {
            return buildDugnadJson(
                req,
                routeClient.applyCookies,
                { error: parsed.error },
                { status: 400 },
            );
        }

        const updateResult = await routeClient.supabase
            .from("volunteer_task")
            .update({
                title: parsed.value.title,
                description: parsed.value.description,
                deadline: parsed.value.deadline,
                estimated_hours: parsed.value.estimatedHours,
                difficulty: parsed.value.difficulty,
                workload: parsed.value.workload,
                max_participants: parsed.value.maxParticipants,
            })
            .eq("id", taskId);

        if (updateResult.error) {
            return buildDugnadJson(
                req,
                routeClient.applyCookies,
                { error: "task_update_failed" },
                { status: 500 },
            );
        }

        return buildDugnadJson(req, routeClient.applyCookies, { status: "updated" });
    });
}

/**
 * Deletes one dugnad task for the current member's club.
 */
export async function DELETE(req: Request, ctx: { params: Promise<{ taskId: string }> }) {
    return withAdminTask(req, ctx, async ({ routeClient, taskId }) => {
        const deleteResult = await routeClient.supabase
            .from("volunteer_task")
            .delete()
            .eq("id", taskId);

        if (deleteResult.error) {
            return buildDugnadJson(
                req,
                routeClient.applyCookies,
                { error: "task_delete_failed" },
                { status: 500 },
            );
        }

        return buildDugnadJson(req, routeClient.applyCookies, { status: "deleted" });
    });
}

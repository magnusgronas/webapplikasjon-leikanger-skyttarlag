import { buildDugnadJson, resolveDugnadAdminTask } from "@/lib/dugnad/route-auth";

interface CompletionPayload {
    completed?: boolean;
}

/**
 * Marks one dugnad task complete or reopens it for the current member's club.
 */
export async function POST(req: Request, ctx: { params: Promise<{ taskId: string }> }) {
    const { taskId: taskIdValue } = await ctx.params;
    const task = await resolveDugnadAdminTask(req, taskIdValue);
    if (!task.ok) {
        return task.response;
    }

    const body = (await req.json().catch(() => null)) as CompletionPayload | null;
    if (typeof body?.completed !== "boolean") {
        return buildDugnadJson(
            req,
            task.routeClient.applyCookies,
            { error: "invalid_completion_state" },
            { status: 400 },
        );
    }

    const result = await task.routeClient.supabase.rpc("set_dugnad_task_completion", {
        target_task_id: task.taskId,
        target_completed: body.completed,
    });

    if (result.error) {
        return buildDugnadJson(
            req,
            task.routeClient.applyCookies,
            {
                error: body.completed ? "task_complete_failed" : "task_reopen_failed",
            },
            { status: 500 },
        );
    }

    return buildDugnadJson(req, task.routeClient.applyCookies, {
        status: body.completed ? "completed" : "reopened",
    });
}

import { NextResponse } from "next/server";
import { applyRollingSession } from "@/lib/auth/session";
import { resolveCurrentMember } from "@/lib/dugnad/current-member";
import { parseTaskMutationInput } from "@/lib/dugnad/task-mutation";
import { createAdminClient } from "@/lib/supabase/admin";

const json = (req: Request, body: unknown, init?: ResponseInit) =>
    applyRollingSession(req, NextResponse.json(body, init));

const parseTaskId = (value: string): number | null => {
    const taskId = Number(value);
    if (!Number.isFinite(taskId) || taskId <= 0) {
        return null;
    }

    return taskId;
};

const taskBelongsToClub = async (taskId: number, clubId: number): Promise<boolean> => {
    const adminClient = createAdminClient();
    const result = await adminClient
        .from("volunteer_task")
        .select("id, volunteer_list!inner(shooting_club_id)")
        .eq("id", taskId)
        .eq("volunteer_list.shooting_club_id", clubId)
        .maybeSingle();

    return !result.error && Boolean(result.data);
};

const requireAdmin = async (req: Request) => {
    const currentMember = await resolveCurrentMember(req);
    if (!currentMember.ok) {
        return {
            ok: false as const,
            response: json(req, { error: currentMember.error }, { status: currentMember.status }),
        };
    }

    if (!currentMember.context.isAdmin) {
        return {
            ok: false as const,
            response: json(req, { error: "admin_required" }, { status: 403 }),
        };
    }

    return { ok: true as const, context: currentMember.context };
};

const requireAdminTask = async (req: Request, ctx: { params: Promise<{ taskId: string }> }) => {
    const auth = await requireAdmin(req);
    if (!auth.ok) {
        return { ok: false as const, response: auth.response };
    }

    const params = await ctx.params;
    const taskId = parseTaskId(params.taskId);
    if (taskId === null) {
        return {
            ok: false as const,
            response: json(req, { error: "invalid_task_id" }, { status: 400 }),
        };
    }

    const belongsToClub = await taskBelongsToClub(taskId, auth.context.clubId);
    if (!belongsToClub) {
        return {
            ok: false as const,
            response: json(req, { error: "task_not_found" }, { status: 404 }),
        };
    }

    return { ok: true as const, taskId };
};

/**
 * Updates one dugnad task for the current member's club.
 *
 * @param req Incoming request with the app session cookie and task payload.
 * @param ctx Route params containing the task id.
 * @returns Update status, or an auth, validation, or persistence error response.
 */
export async function PATCH(req: Request, ctx: { params: Promise<{ taskId: string }> }) {
    const task = await requireAdminTask(req, ctx);
    if (!task.ok) {
        return task.response;
    }

    const parsed = parseTaskMutationInput(await req.json().catch(() => null));
    if (!parsed.ok) {
        return json(req, { error: parsed.error }, { status: 400 });
    }

    const adminClient = createAdminClient();
    const updateResult = await adminClient
        .from("volunteer_task")
        .update({
            title: parsed.value.title,
            description: parsed.value.description,
            deadline: parsed.value.deadline,
            workload: parsed.value.workload,
            max_participants: parsed.value.maxParticipants,
        })
        .eq("id", task.taskId);

    if (updateResult.error) {
        return json(req, { error: "task_update_failed" }, { status: 500 });
    }

    return json(req, { status: "updated" });
}

/**
 * Deletes one dugnad task for the current member's club.
 *
 * @param req Incoming request with the app session cookie.
 * @param ctx Route params containing the task id.
 * @returns Delete status, or an auth or persistence error response.
 */
export async function DELETE(req: Request, ctx: { params: Promise<{ taskId: string }> }) {
    const task = await requireAdminTask(req, ctx);
    if (!task.ok) {
        return task.response;
    }

    const adminClient = createAdminClient();
    const deleteResult = await adminClient.from("volunteer_task").delete().eq("id", task.taskId);

    if (deleteResult.error) {
        return json(req, { error: "task_delete_failed" }, { status: 500 });
    }

    return json(req, { status: "deleted" });
}

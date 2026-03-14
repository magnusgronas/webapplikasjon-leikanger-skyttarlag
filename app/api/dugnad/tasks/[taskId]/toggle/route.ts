import { NextResponse } from "next/server";
import { applyRollingSession } from "@/lib/auth/session";
import { resolveCurrentMember } from "@/lib/dugnad/current-member";
import { createAdminClient } from "@/lib/supabase/admin";

interface TaskEligibilityRecord {
    id: number;
    is_completed: boolean;
    max_participants: number;
    volunteer_list: {
        shooting_club_id: number;
    }[];
}

const json = (req: Request, body: unknown, init?: ResponseInit) =>
    applyRollingSession(req, NextResponse.json(body, init));

/**
 * Toggles the current member's registration for one dugnad task.
 *
 * @param req Incoming request with the app session cookie.
 * @param ctx Route params containing the task id.
 * @returns Registration status, or an auth, validation, or persistence error response.
 */
export async function POST(req: Request, ctx: { params: Promise<{ taskId: string }> }) {
    const currentMember = await resolveCurrentMember(req);
    if (!currentMember.ok) {
        return json(req, { error: currentMember.error }, { status: currentMember.status });
    }

    const { taskId: taskIdParam } = await ctx.params;
    const taskId = Number(taskIdParam);

    if (!Number.isFinite(taskId) || taskId <= 0) {
        return json(req, { error: "invalid_task_id" }, { status: 400 });
    }

    const adminClient = createAdminClient();
    const { memberId, clubId } = currentMember.context;

    const taskResult = await adminClient
        .from("volunteer_task")
        .select("id, is_completed, max_participants, volunteer_list!inner(shooting_club_id)")
        .eq("id", taskId)
        .eq("volunteer_list.shooting_club_id", clubId)
        .single();

    if (taskResult.error || !taskResult.data) {
        return json(req, { error: "task_not_found" }, { status: 404 });
    }

    const task = taskResult.data as TaskEligibilityRecord;

    const existingRegistrationResult = await adminClient
        .from("member_volunteer_task")
        .select("member_id")
        .eq("member_id", memberId)
        .eq("volunteer_task_id", task.id)
        .maybeSingle();

    if (existingRegistrationResult.error) {
        return json(req, { error: "registration_lookup_failed" }, { status: 500 });
    }

    if (existingRegistrationResult.data) {
        const deleteResult = await adminClient
            .from("member_volunteer_task")
            .delete()
            .eq("member_id", memberId)
            .eq("volunteer_task_id", task.id);

        if (deleteResult.error) {
            return json(req, { error: "registration_delete_failed" }, { status: 500 });
        }

        return json(req, { status: "removed" });
    }

    if (task.is_completed) {
        return json(req, { error: "task_completed" }, { status: 409 });
    }

    const registrationCountResult = await adminClient
        .from("member_volunteer_task")
        .select("*", { count: "exact", head: true })
        .eq("volunteer_task_id", task.id);

    if (registrationCountResult.error) {
        return json(req, { error: "registration_count_failed" }, { status: 500 });
    }

    const registrationCount = registrationCountResult.count ?? 0;
    if (registrationCount >= task.max_participants) {
        return json(req, { error: "task_full" }, { status: 409 });
    }

    const insertResult = await adminClient
        .from("member_volunteer_task")
        .insert({ member_id: memberId, volunteer_task_id: task.id });

    if (insertResult.error) {
        return json(req, { error: "registration_insert_failed" }, { status: 500 });
    }

    return json(req, { status: "added" });
}

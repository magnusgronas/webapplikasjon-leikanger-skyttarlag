import { buildDugnadJson, requireDugnadMember } from "@/lib/dugnad/route-auth";

interface TaskEligibilityRecord {
    id: number;
    is_completed: boolean;
    max_participants: number;
    volunteer_list: {
        shooting_club_id: number;
    }[];
}

/**
 * Toggles the current member's registration for one dugnad task.
 *
 * @param req Incoming request with the app session cookie.
 * @param ctx Route params containing the task id.
 * @returns Registration status, or an auth, validation, or persistence error response.
 */
export async function POST(req: Request, ctx: { params: Promise<{ taskId: string }> }) {
    const memberGuard = await requireDugnadMember(req);
    if (!memberGuard.ok) {
        return memberGuard.response;
    }

    const { currentMember, routeClient } = memberGuard;

    const { taskId: taskIdParam } = await ctx.params;
    const taskId = Number(taskIdParam);

    if (!Number.isFinite(taskId) || taskId <= 0) {
        return buildDugnadJson(
            req,
            routeClient.applyCookies,
            { error: "invalid_task_id" },
            {
                status: 400,
            },
        );
    }

    const { memberId, clubId } = currentMember;

    const taskResult = await routeClient.supabase
        .from("volunteer_task")
        .select("id, is_completed, max_participants, volunteer_list!inner(shooting_club_id)")
        .eq("id", taskId)
        .eq("volunteer_list.shooting_club_id", clubId)
        .single();

    if (taskResult.error || !taskResult.data) {
        return buildDugnadJson(
            req,
            routeClient.applyCookies,
            { error: "task_not_found" },
            {
                status: 404,
            },
        );
    }

    const task = taskResult.data as TaskEligibilityRecord;

    const existingRegistrationResult = await routeClient.supabase
        .from("member_volunteer_task")
        .select("member_id")
        .eq("member_id", memberId)
        .eq("volunteer_task_id", task.id)
        .maybeSingle();

    if (existingRegistrationResult.error) {
        return buildDugnadJson(
            req,
            routeClient.applyCookies,
            { error: "registration_lookup_failed" },
            {
                status: 500,
            },
        );
    }

    if (existingRegistrationResult.data) {
        const deleteResult = await routeClient.supabase
            .from("member_volunteer_task")
            .delete()
            .eq("member_id", memberId)
            .eq("volunteer_task_id", task.id);

        if (deleteResult.error) {
            return buildDugnadJson(
                req,
                routeClient.applyCookies,
                { error: "registration_delete_failed" },
                {
                    status: 500,
                },
            );
        }

        return buildDugnadJson(req, routeClient.applyCookies, { status: "removed" });
    }

    if (task.is_completed) {
        return buildDugnadJson(
            req,
            routeClient.applyCookies,
            { error: "task_completed" },
            {
                status: 409,
            },
        );
    }

    const registrationCountResult = await routeClient.supabase
        .from("member_volunteer_task")
        .select("*", { count: "exact", head: true })
        .eq("volunteer_task_id", task.id);

    if (registrationCountResult.error) {
        return buildDugnadJson(
            req,
            routeClient.applyCookies,
            { error: "registration_count_failed" },
            {
                status: 500,
            },
        );
    }

    const registrationCount = registrationCountResult.count ?? 0;
    if (registrationCount >= task.max_participants) {
        return buildDugnadJson(
            req,
            routeClient.applyCookies,
            { error: "task_full" },
            {
                status: 409,
            },
        );
    }

    const insertResult = await routeClient.supabase
        .from("member_volunteer_task")
        .insert({ member_id: memberId, volunteer_task_id: task.id });

    if (insertResult.error) {
        return buildDugnadJson(
            req,
            routeClient.applyCookies,
            { error: "registration_insert_failed" },
            {
                status: 500,
            },
        );
    }

    return buildDugnadJson(req, routeClient.applyCookies, { status: "added" });
}

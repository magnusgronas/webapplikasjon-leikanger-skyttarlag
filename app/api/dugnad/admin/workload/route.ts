import { buildDugnadJson, requireDugnadAdmin } from "@/lib/dugnad/route-auth";
import { createAdminClient } from "@/lib/supabase/admin";

interface VolunteerTaskRecord {
    id: number;
    workload: number;
}

interface MemberVolunteerTaskRecord {
    member_id: string;
    volunteer_task_id: number;
}

interface MemberRecord {
    id: string;
    name: string;
}

const buildWorkloadServerError = (
    req: Request,
    applyCookies: (
        response: import("next/server").NextResponse,
    ) => import("next/server").NextResponse,
    error: string,
) => buildDugnadJson(req, applyCookies, { error }, { status: 500 });

/**
 * Admin-only endpoint that returns workload per member for the current club.
 *
 * @param req Incoming request.
 * @returns JSON response with `rows`:
 *          [{ memberId, memberName, workload, registrationCount }]
 */
export async function GET(req: Request) {
    const adminGuard = await requireDugnadAdmin(req);
    if (!adminGuard.ok) {
        return adminGuard.response;
    }

    const url = new URL(req.url);
    const from = url.searchParams.get("from");

    if (from !== null && !/^\d{4}-\d{2}-\d{2}$/.test(from)) {
        return buildDugnadJson(
            req,
            adminGuard.routeClient.applyCookies,
            { error: "invalid_from" },
            { status: 400 },
        );
    }

    const { routeClient, currentMember } = adminGuard;

    let tasksQuery = routeClient.supabase
        .from("volunteer_task")
        .select("id, workload, volunteer_list!inner(shooting_club_id)")
        .eq("volunteer_list.shooting_club_id", currentMember.clubId);

    if (from) {
        tasksQuery = tasksQuery.gte("deadline", from);
    }

    const tasksResult = await tasksQuery;

    if (tasksResult.error) {
        return buildWorkloadServerError(req, routeClient.applyCookies, "tasks_fetch_failed");
    }

    const tasks = (tasksResult.data ?? []) as VolunteerTaskRecord[];
    const taskIds = tasks.map((t) => t.id);

    if (taskIds.length === 0) {
        return buildDugnadJson(req, routeClient.applyCookies, { rows: [] });
    }

    const workloadByTaskId = new Map<number, number>();
    for (const task of tasks) {
        workloadByTaskId.set(task.id, task.workload);
    }

    const registrationsResult = await routeClient.supabase
        .from("member_volunteer_task")
        .select("member_id, volunteer_task_id")
        .in("volunteer_task_id", taskIds);

    if (registrationsResult.error) {
        return buildWorkloadServerError(req, routeClient.applyCookies, "registration_fetch_failed");
    }

    const registrations = (registrationsResult.data ?? []) as MemberVolunteerTaskRecord[];

    type Agg = { workload: number; registrationCount: number };
    const aggByMemberId = new Map<string, Agg>();

    for (const reg of registrations) {
        const workload = workloadByTaskId.get(reg.volunteer_task_id);
        if (workload === undefined) continue;

        const prev = aggByMemberId.get(reg.member_id);
        if (!prev) {
            aggByMemberId.set(reg.member_id, { workload, registrationCount: 1 });
        } else {
            prev.workload += workload;
            prev.registrationCount += 1;
        }
    }

    const memberIds = Array.from(aggByMemberId.keys());
    if (memberIds.length === 0) {
        return buildDugnadJson(req, routeClient.applyCookies, { rows: [] });
    }

    const adminClient = createAdminClient();
    const membersResult = await adminClient.from("member").select("id, name").in("id", memberIds);

    if (membersResult.error) {
        return buildWorkloadServerError(req, routeClient.applyCookies, "members_fetch_failed");
    }

    const members = (membersResult.data ?? []) as MemberRecord[];
    const nameByMemberId: Record<string, string> = {};
    for (const member of members) {
        nameByMemberId[member.id] = member.name;
    }

    const rows = Array.from(aggByMemberId.entries())
        .map(([memberId, agg]) => ({
            memberId,
            memberName: nameByMemberId[memberId] ?? memberId,
            workload: agg.workload,
            registrationCount: agg.registrationCount,
        }))
        .sort((a, b) => b.workload - a.workload);

    return buildDugnadJson(req, routeClient.applyCookies, { rows });
}

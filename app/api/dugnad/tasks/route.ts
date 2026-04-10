import type { SupabaseClient } from "@supabase/supabase-js";
import type { TaskRow, VolunteerTasksPayload } from "@/app/dugnad/data";
import { buildDugnadJson, requireDugnadAdmin, requireDugnadMember } from "@/lib/dugnad/route-auth";
import { parseTaskMutationInput } from "@/lib/dugnad/task-mutation";
import { createAdminClient } from "@/lib/supabase/admin";

interface TaskRecord {
    id: number;
    title: string;
    description: string;
    deadline: string;
    estimated_hours: number;
    difficulty: number;
    workload: number;
    is_completed: boolean;
    max_participants: number;
}

interface TaskRegistrationRecord {
    member_id: string;
    volunteer_task_id: number;
}

interface MemberRecord {
    id: string;
    name: string;
}

const resolveVolunteerListId = async (supabase: SupabaseClient, clubId: number) => {
    const existingListResult = await supabase
        .from("volunteer_list")
        .select("id")
        .eq("shooting_club_id", clubId)
        .order("id", { ascending: true })
        .limit(1)
        .maybeSingle();

    if (existingListResult.error) {
        return { ok: false as const, error: "volunteer_list_fetch_failed" };
    }

    if (existingListResult.data) {
        return { ok: true as const, volunteerListId: Number(existingListResult.data.id) };
    }

    const createdListResult = await supabase
        .from("volunteer_list")
        .insert({
            shooting_club_id: clubId,
            title: "Dugnad",
        })
        .select("id")
        .single();

    if (createdListResult.error || !createdListResult.data) {
        return { ok: false as const, error: "volunteer_list_create_failed" };
    }

    return {
        ok: true as const,
        volunteerListId: Number(createdListResult.data.id),
    };
};

/**
 * Returns dugnad tasks and registrations for the current member's club.
 *
 * @param req Incoming request with the app session cookie.
 * @returns Task rows, or an auth or fetch error response.
 */
export async function GET(req: Request) {
    const memberGuard = await requireDugnadMember(req);
    if (!memberGuard.ok) {
        return memberGuard.response;
    }

    const { currentMember, routeClient } = memberGuard;
    const { memberId, memberName, clubId } = currentMember;

    const tasksResult = await routeClient.supabase
        .from("volunteer_task")
        .select(
            "id, title, description, deadline, estimated_hours, difficulty, workload, is_completed, max_participants, volunteer_list!inner(shooting_club_id)",
        )
        .eq("volunteer_list.shooting_club_id", clubId)
        .order("deadline", { ascending: true });

    if (tasksResult.error) {
        return buildDugnadJson(
            req,
            routeClient.applyCookies,
            { error: "tasks_fetch_failed" },
            { status: 500 },
        );
    }

    const tasks = (tasksResult.data ?? []) as TaskRecord[];
    const taskIds = tasks.map((task) => task.id);

    let registrations: TaskRegistrationRecord[] = [];
    if (taskIds.length > 0) {
        const registrationsResult = await routeClient.supabase
            .from("member_volunteer_task")
            .select("member_id, volunteer_task_id")
            .in("volunteer_task_id", taskIds);

        if (registrationsResult.error) {
            return buildDugnadJson(
                req,
                routeClient.applyCookies,
                { error: "registrations_fetch_failed" },
                {
                    status: 500,
                },
            );
        }

        registrations = (registrationsResult.data ?? []) as TaskRegistrationRecord[];
    }

    const memberIds = [...new Set(registrations.map((registration) => registration.member_id))];
    const membersById = new Map<string, string>();

    if (memberIds.length > 0) {
        const adminClient = createAdminClient();
        const membersResult = await adminClient
            .from("member")
            .select("id, name")
            .in("id", memberIds);

        if (membersResult.error) {
            return buildDugnadJson(
                req,
                routeClient.applyCookies,
                { error: "members_fetch_failed" },
                { status: 500 },
            );
        }

        const members = (membersResult.data ?? []) as MemberRecord[];
        for (const member of members) {
            membersById.set(member.id, member.name);
        }
    }

    const rows: TaskRow[] = tasks.map((task) => {
        const taskRegistrations = registrations.filter(
            (registration) => registration.volunteer_task_id === task.id,
        );

        const rowMembers = taskRegistrations
            .map((registration) => {
                const name = membersById.get(registration.member_id);
                if (!name) return null;

                return {
                    id: String(registration.member_id),
                    name,
                };
            })
            .filter((member): member is { id: string; name: string } => member !== null);

        return {
            task: {
                id: String(task.id),
                name: task.title,
                description: task.description,
                deadline: task.deadline,
                estimatedHours: task.estimated_hours,
                difficulty: task.difficulty as 1 | 2 | 3,
                workload: task.workload,
                isCompleted: task.is_completed,
                maxParticipants: task.max_participants,
            },
            members: rowMembers,
            registrationsCount: rowMembers.length,
            isRegistered: taskRegistrations.some(
                (registration) => registration.member_id === memberId,
            ),
        };
    });

    const payload: VolunteerTasksPayload = {
        currentMember: {
            id: String(memberId),
            name: memberName,
            isAdmin: currentMember.isAdmin,
        },
        rows,
    };

    return buildDugnadJson(req, routeClient.applyCookies, payload);
}

/**
 * Creates a new dugnad task for the current member's club.
 *
 * @param req Incoming request with the app session cookie and task payload.
 * @returns Created task id, or an auth, validation, or persistence error response.
 */
export async function POST(req: Request) {
    const adminGuard = await requireDugnadAdmin(req);
    if (!adminGuard.ok) {
        return adminGuard.response;
    }

    const { currentMember, routeClient } = adminGuard;

    const body = await req.json().catch(() => null);
    const parsed = parseTaskMutationInput(body);
    if (!parsed.ok) {
        return buildDugnadJson(
            req,
            routeClient.applyCookies,
            { error: parsed.error },
            {
                status: 400,
            },
        );
    }

    const adminClient = createAdminClient();
    const volunteerList = await resolveVolunteerListId(adminClient, currentMember.clubId);
    if (!volunteerList.ok) {
        return buildDugnadJson(
            req,
            routeClient.applyCookies,
            { error: volunteerList.error },
            {
                status: 500,
            },
        );
    }

    const createTaskResult = await adminClient
        .from("volunteer_task")
        .insert({
            volunteer_list_id: volunteerList.volunteerListId,
            title: parsed.value.title,
            description: parsed.value.description,
            deadline: parsed.value.deadline,
            estimated_hours: parsed.value.estimatedHours,
            difficulty: parsed.value.difficulty,
            workload: parsed.value.workload,
            max_participants: parsed.value.maxParticipants,
            is_completed: false,
        })
        .select("id")
        .single();

    if (createTaskResult.error || !createTaskResult.data) {
        console.error("task_create_failed", createTaskResult.error);
        return buildDugnadJson(
            req,
            routeClient.applyCookies,
            { error: "task_create_failed" },
            { status: 500 },
        );
    }

    return buildDugnadJson(req, routeClient.applyCookies, {
        status: "created",
        taskId: String(createTaskResult.data.id),
    });
}

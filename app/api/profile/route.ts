import { NextResponse } from "next/server";
import { getAuthIdentity } from "@/lib/auth/identity";
import { buildAuthenticatedJson, getAuthenticatedRouteClient } from "@/lib/auth/route-session";
import { applyRollingSession } from "@/lib/auth/session";
import { createRouteClient } from "@/lib/supabase/route";

interface LocalMemberRecord {
    id: string;
    name: string;
    email: string;
    is_admin: boolean;
    klasse: string | null;
    klasse_inne: string | null;
    member_type: string | null;
    dob: string | null;
    address: string | null;
    shooting_club:
        | {
              name: string;
          }
        | {
              name: string;
          }[]
        | null;
}

interface CompletedTaskRecord {
    completed_at: string | null;
    volunteer_task:
        | {
              title: string;
              deadline: string;
          }
        | {
              title: string;
              deadline: string;
          }[]
        | null;
}

type AuthenticatedSupabaseClient = NonNullable<
    Awaited<ReturnType<typeof getAuthenticatedRouteClient>>
>["supabase"];

const readCompletedTask = (task: CompletedTaskRecord["volunteer_task"]) => {
    if (!task) return null;
    if (Array.isArray(task)) {
        return task[0] ?? null;
    }

    return task;
};

const loadCompletedDugnadTasks = async (
    supabase: AuthenticatedSupabaseClient,
    memberId: string,
): Promise<{ name: string; completedAt: string }[] | null> => {
    const result = await supabase
        .from("member_volunteer_task")
        .select("completed_at, volunteer_task!inner(title, deadline)")
        .eq("member_id", memberId)
        .not("completed_at", "is", null)
        .order("completed_at", { ascending: false });

    if (result.error) {
        return null;
    }

    return ((result.data ?? []) as CompletedTaskRecord[])
        .map((row) => {
            const task = readCompletedTask(row.volunteer_task);
            if (!task) return null;

            return {
                name: task.title,
                completedAt: formatIsoDateToNorwegian(row.completed_at!),
            };
        })
        .filter((task): task is { name: string; completedAt: string } => task !== null);
};

/**
 * Reads a club name from the joined shooting-club payload.
 *
 * @param club Joined shooting-club value from Supabase.
 * @returns Club name, or `null` if it is missing.
 */
const readClubName = (club: LocalMemberRecord["shooting_club"]): string | null => {
    if (!club) return null;
    if (Array.isArray(club)) {
        return club[0]?.name ?? null;
    }

    return club.name ?? null;
};

/**
 * Formats an ISO date as `dd.mm.yyyy` for the profile response.
 *
 * @param value ISO date string.
 * @returns Formatted date string, or the original fallback value when parsing fails.
 */
const formatIsoDateToNorwegian = (value: string | null): string => {
    if (!value) return "-";

    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return value;

    const [, year, month, day] = match;
    return `${day}.${month}.${year}`;
};

/**
 * Builds the standard unauthenticated profile response.
 *
 * @param req Incoming request.
 * @returns 401 profile response with rolling-session handling.
 */
const buildNotAuthenticatedResponse = (req: Request) => {
    const { applyCookies } = createRouteClient(req);
    return applyCookies(
        applyRollingSession(
            req,
            NextResponse.json({ error: "not_authenticated" }, { status: 401 }),
        ),
    );
};

/**
 * Loads the local profile for one signed-in auth user.
 *
 * @param authUserId Auth user id.
 * @param supabase Authenticated Supabase client.
 * @returns Local profile payload, or `null` if no linked member exists.
 */
const buildLocalProfileResponse = async (
    authUserId: string,
    supabase: AuthenticatedSupabaseClient,
) => {
    const identity = await getAuthIdentity(authUserId);
    if (!identity?.member_id) {
        return null;
    }

    const memberResult = await supabase
        .from("member")
        .select(
            "id, name, is_admin, klasse, klasse_inne, member_type, dob, address, shooting_club(name)",
        )
        .eq("id", identity.member_id)
        .maybeSingle();

    if (memberResult.error || !memberResult.data) {
        return null;
    }

    const member = memberResult.data as LocalMemberRecord;
    const completedDugnadTasks = await loadCompletedDugnadTasks(supabase, member.id);

    return {
        skytterId: member.id,
        name: member.name,
        email: identity.email ?? "",
        club: readClubName(member.shooting_club) ?? "Ukjent",
        klasse: member.klasse ?? "Ukjent",
        klasseInne: member.klasse_inne ?? "Ukjent",
        memberType: member.member_type ?? "Ukjent",
        dob: formatIsoDateToNorwegian(member.dob),
        address: member.address ?? "-",
        completedDugnadCount: completedDugnadTasks?.length ?? 0,
        completedDugnadTasks: completedDugnadTasks ?? [],
        isAdmin: Boolean(member.is_admin),
    };
};

/**
 * Returns the signed-in member profile from Supabase.
 *
 * @param req Incoming request with the app session cookie.
 * @returns Member profile response, or `not_authenticated` if no linked member exists.
 */
export async function GET(req: Request) {
    const routeClient = await getAuthenticatedRouteClient(req);
    if (!routeClient) {
        return buildNotAuthenticatedResponse(req);
    }

    const localProfile = await buildLocalProfileResponse(
        routeClient.authUserId,
        routeClient.supabase,
    );
    if (!localProfile) {
        return buildNotAuthenticatedResponse(req);
    }

    return buildAuthenticatedJson(req, routeClient.applyCookies, localProfile);
}

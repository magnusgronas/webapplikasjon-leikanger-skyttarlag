import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { buildAuthenticatedJson, getAuthenticatedRouteClient } from "@/lib/auth/route-session";
import { resolveCurrentMember, type CurrentMemberContext } from "@/lib/dugnad/current-member";
import { createRouteClient } from "@/lib/supabase/route";

export type DugnadRouteClient = NonNullable<
    Awaited<ReturnType<typeof getAuthenticatedRouteClient>>
>;

export type DugnadGuardResult<TContext> =
    | {
          ok: true;
          currentMember: TContext;
          routeClient: DugnadRouteClient;
      }
    | {
          ok: false;
          response: NextResponse;
      };

/**
 * Builds a dugnad JSON response with both auth cookie layers applied.
 *
 * @param req Incoming request.
 * @param applyCookies Supabase cookie applier for this request.
 * @param body JSON body.
 * @param init Response init.
 * @returns Response with refreshed auth cookies.
 */
export const buildDugnadJson = (
    req: Request,
    applyCookies: DugnadRouteClient["applyCookies"],
    body: unknown,
    init?: ResponseInit,
) => buildAuthenticatedJson(req, applyCookies, body, init);

/**
 * Builds the standard unauthenticated dugnad response.
 *
 * @param req Incoming request.
 * @returns 401 response with any pending Supabase cookies applied.
 */
export const buildDugnadNotAuthenticatedResponse = (req: Request) => {
    const { applyCookies } = createRouteClient(req);
    return applyCookies(NextResponse.json({ error: "not_authenticated" }, { status: 401 }));
};

/**
 * Resolves the authenticated current member for dugnad routes.
 *
 * @param req Incoming request.
 * @returns Route client plus member context, or an auth error response.
 */
export const requireDugnadMember = async (
    req: Request,
): Promise<DugnadGuardResult<CurrentMemberContext>> => {
    const routeClient = await getAuthenticatedRouteClient(req);
    if (!routeClient) {
        return {
            ok: false,
            response: buildDugnadNotAuthenticatedResponse(req),
        };
    }

    const currentMember = await resolveCurrentMember(req);
    if (!currentMember.ok) {
        return {
            ok: false,
            response: buildDugnadJson(
                req,
                routeClient.applyCookies,
                { error: currentMember.error },
                {
                    status: currentMember.status,
                },
            ),
        };
    }

    return {
        ok: true,
        currentMember: currentMember.context,
        routeClient,
    };
};

/**
 * Resolves an authenticated admin member for dugnad routes.
 *
 * @param req Incoming request.
 * @returns Route client plus admin member context, or an auth error response.
 */
export const requireDugnadAdmin = async (
    req: Request,
): Promise<DugnadGuardResult<CurrentMemberContext>> => {
    const currentMember = await requireDugnadMember(req);
    if (!currentMember.ok) {
        return currentMember;
    }

    if (!currentMember.currentMember.isAdmin) {
        return {
            ok: false,
            response: buildDugnadJson(
                req,
                currentMember.routeClient.applyCookies,
                { error: "admin_required" },
                { status: 403 },
            ),
        };
    }

    return currentMember;
};

const parseTaskId = (value: string): number | null => {
    const taskId = Number(value);
    if (!Number.isFinite(taskId) || taskId <= 0) {
        return null;
    }

    return taskId;
};

const taskBelongsToClub = async (
    supabase: SupabaseClient,
    taskId: number,
    clubId: number,
): Promise<boolean> => {
    const result = await supabase
        .from("volunteer_task")
        .select("id, volunteer_list!inner(shooting_club_id)")
        .eq("id", taskId)
        .eq("volunteer_list.shooting_club_id", clubId)
        .maybeSingle();

    return !result.error && Boolean(result.data);
};

/**
 * Resolves one admin-authorized dugnad task operation in the current member's club.
 *
 * @param req Incoming request.
 * @param taskIdValue Route task id parameter.
 * @returns Task id plus route client, or an auth/validation response.
 */
export const resolveDugnadAdminTask = async (
    req: Request,
    taskIdValue: string,
): Promise<
    | {
          ok: true;
          currentMember: CurrentMemberContext;
          routeClient: DugnadRouteClient;
          taskId: number;
      }
    | {
          ok: false;
          response: NextResponse;
      }
> => {
    const adminGuard = await requireDugnadAdmin(req);
    if (!adminGuard.ok) {
        return adminGuard;
    }

    const taskId = parseTaskId(taskIdValue);
    if (taskId === null) {
        return {
            ok: false,
            response: buildDugnadJson(
                req,
                adminGuard.routeClient.applyCookies,
                { error: "invalid_task_id" },
                { status: 400 },
            ),
        };
    }

    const belongsToClub = await taskBelongsToClub(
        adminGuard.routeClient.supabase,
        taskId,
        adminGuard.currentMember.clubId,
    );
    if (!belongsToClub) {
        return {
            ok: false,
            response: buildDugnadJson(
                req,
                adminGuard.routeClient.applyCookies,
                { error: "task_not_found" },
                { status: 404 },
            ),
        };
    }

    return {
        ok: true,
        currentMember: adminGuard.currentMember,
        routeClient: adminGuard.routeClient,
        taskId,
    };
};

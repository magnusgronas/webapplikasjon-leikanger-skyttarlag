import { NextResponse } from "next/server";
import { buildAuthenticatedJson, getAuthenticatedRouteClient } from "@/lib/auth/route-session";
import { type CurrentMemberContext, resolveCurrentMember } from "@/lib/dugnad/current-member";
import type { DfsRefreshTarget } from "@/lib/dfs/client";
import type { RegistrationPageData } from "@/lib/dfs/parse-registration-page";
import { loadRegistrationPage, type ExerciseOverride } from "@/lib/dfs/registration";
import { getDfsCookiesForRoute, hasCookies } from "@/lib/dfs/route-cookies";
import { getClientIp } from "@/lib/security/rate-limit";
import { checkDfsDataRateLimit } from "@/lib/security/rate-limit-config";
import { createRouteClient } from "@/lib/supabase/route";

export type ApplyCookies = (response: NextResponse) => NextResponse;

interface DfsMemberOk {
    ok: true;
    currentMember: CurrentMemberContext;
    dfsCookies: string;
    refreshFor: DfsRefreshTarget;
    applyCookies: ApplyCookies;
}

interface DfsMemberErr {
    ok: false;
    response: NextResponse;
}

/** Builds a JSON response with auth cookies applied. */
export const buildDfsJson = (
    req: Request,
    apply: ApplyCookies,
    body: unknown,
    init?: ResponseInit,
) => buildAuthenticatedJson(req, apply, body, init);

/**
 * Resolves an authenticated member with valid DFS cookies.
 *
 * @param req Incoming request.
 * @returns Member context + DFS cookies, or an error response.
 */
export const requireDfsMember = async (req: Request): Promise<DfsMemberOk | DfsMemberErr> => {
    const routeClient = await getAuthenticatedRouteClient(req);
    if (!routeClient) {
        const { applyCookies } = createRouteClient(req);
        return {
            ok: false,
            response: applyCookies(
                NextResponse.json({ error: "not_authenticated" }, { status: 401 }),
            ),
        };
    }

    const limited = checkDfsDataRateLimit(routeClient.authUserId, getClientIp(req));
    if (limited) {
        return {
            ok: false,
            response: routeClient.applyCookies(limited),
        };
    }

    const memberResult = await resolveCurrentMember(req);
    if (!memberResult.ok) {
        return {
            ok: false,
            response: buildDfsJson(
                req,
                routeClient.applyCookies,
                { error: memberResult.error },
                { status: memberResult.status },
            ),
        };
    }

    const cookieResult = await getDfsCookiesForRoute(req);
    if (!hasCookies(cookieResult)) {
        return {
            ok: false,
            response: buildDfsJson(
                req,
                routeClient.applyCookies,
                { error: cookieResult.error },
                { status: cookieResult.status },
            ),
        };
    }

    return {
        ok: true,
        currentMember: memberResult.context,
        dfsCookies: cookieResult.cookies,
        refreshFor: cookieResult.refreshFor,
        applyCookies: routeClient.applyCookies,
    };
};

/**
 * Validates and builds an exercise override from optional exerciseId/date pair.
 * Returns an error response if only one is provided.
 */
export const resolveExerciseOverride = (
    exerciseId: string | undefined | null,
    date: string | undefined | null,
    req: Request,
    apply: ApplyCookies,
): { exercise?: ExerciseOverride } | { response: NextResponse } => {
    if ((exerciseId && !date) || (!exerciseId && date)) {
        return {
            response: buildDfsJson(
                req,
                apply,
                { error: "exerciseId and date must be sent together" },
                { status: 400 },
            ),
        };
    }
    return { exercise: exerciseId && date ? { exerciseId, date } : undefined };
};

/**
 * Parses a JSON request body, returning an error response on failure.
 *
 * @param req Incoming request.
 * @param apply Cookie applier for the response.
 */
export const parseEventBody = async <T>(
    req: Request,
    apply: ApplyCookies,
): Promise<{ data: T } | { response: NextResponse }> => {
    try {
        return { data: (await req.json()) as T };
    } catch {
        return { response: buildDfsJson(req, apply, { error: "invalid_body" }, { status: 400 }) };
    }
};

/**
 * Loads a DFS registration page, returning an error response on failure.
 *
 * @param req Incoming request for cookie application.
 * @param apply Cookie applier.
 * @param eventId DFS event id.
 * @param arrType Arrangement type.
 * @param cookies DFS cookie header.
 * @param refreshFor Optional refresh target for sliding-session refresh.
 */
export const loadEventPageOrError = async (
    req: Request,
    apply: ApplyCookies,
    eventId: string,
    arrType: string,
    cookies: string,
    refreshFor?: DfsRefreshTarget,
): Promise<{ page: RegistrationPageData } | { response: NextResponse }> => {
    const page = await loadRegistrationPage(eventId, arrType, cookies, refreshFor);
    if (!page) {
        return {
            response: buildDfsJson(req, apply, { error: "failed_to_load_event" }, { status: 502 }),
        };
    }
    if (page.registrationClosed) {
        return {
            response: buildDfsJson(req, apply, { error: "registration_closed" }, { status: 409 }),
        };
    }
    return { page };
};

interface EventPageWithExercise {
    page: RegistrationPageData;
    exercise?: ExerciseOverride;
}

/**
 * Validates exercise override params and loads the registration page in one step.
 *
 * @param req Incoming request.
 * @param apply Cookie applier.
 * @param eventId DFS event id.
 * @param arrType Arrangement type.
 * @param cookies DFS cookie header.
 * @param exerciseId Optional exercise id override.
 * @param date Optional date override (must be paired with exerciseId).
 * @param refreshFor Optional refresh target for sliding-session refresh.
 */
export const loadEventWithExercise = async (
    req: Request,
    apply: ApplyCookies,
    eventId: string,
    arrType: string,
    cookies: string,
    exerciseId: string | undefined | null,
    date: string | undefined | null,
    refreshFor?: DfsRefreshTarget,
): Promise<EventPageWithExercise | { response: NextResponse }> => {
    const exerciseResult = resolveExerciseOverride(exerciseId, date, req, apply);
    if ("response" in exerciseResult) return exerciseResult;

    const pageResult = await loadEventPageOrError(
        req,
        apply,
        eventId,
        arrType,
        cookies,
        refreshFor,
    );
    if ("response" in pageResult) return pageResult;

    return { page: pageResult.page, exercise: exerciseResult.exercise };
};

import { requireDugnadAdmin, type DugnadRouteClient } from "@/lib/dugnad/route-auth";
import { type CurrentMemberContext } from "@/lib/dugnad/current-member";
import { buildAuthenticatedJson } from "@/lib/auth/route-session";
import { NextResponse } from "next/server";

export interface TrainingGroupGuardResult {
    ok: true;
    currentMember: CurrentMemberContext;
    routeClient: DugnadRouteClient;
    groupId: number;
}

export type TrainingGroupGuardError = {
    ok: false;
    response: NextResponse;
};

/**
 * Resolves the authenticated admin member and training group ID from params.
 *
 * @param req Incoming request.
 * @param params Route params.
 * @returns Guard result with member context, route client and group ID.
 */
export async function requireTrainingGroupAdmin(
    req: Request,
    params: Promise<{ id: string }>,
): Promise<TrainingGroupGuardResult | TrainingGroupGuardError> {
    const guard = await requireDugnadAdmin(req);
    if (!guard.ok) return guard;

    const resolvedParams = await params;
    const groupId = parseInt(resolvedParams.id, 10);

    if (isNaN(groupId)) {
        return {
            ok: false,
            response: buildAuthenticatedJson(
                req,
                guard.routeClient.applyCookies,
                { error: "Ugyldig gruppe-ID" },
                { status: 400 },
            ),
        };
    }

    return {
        ok: true,
        currentMember: guard.currentMember,
        routeClient: guard.routeClient,
        groupId,
    };
}

/**
 * A generic handler for training group admin routes that handles auth, params and errors.
 *
 * @param req Incoming request.
 * @param params Route params.
 * @param handler The actual logic to execute.
 * @returns Final response.
 */
export async function trainingGroupAdminHandler(
    req: Request,
    params: Promise<{ id: string }>,
    handler: (guard: TrainingGroupGuardResult) => Promise<NextResponse>,
): Promise<NextResponse> {
    const guard = await requireTrainingGroupAdmin(req, params);
    if (!guard.ok) return guard.response;

    try {
        return await handler(guard);
    } catch (error) {
        console.error("Feil i treningsgruppe-rute:", error);
        return buildAuthenticatedJson(
            req,
            guard.routeClient.applyCookies,
            { error: "Internal Server Error" },
            { status: 500 },
        );
    }
}

/**
 * Handles the response from a training group mutation, checking for unique constraint errors.
 */
export function handleTrainingGroupMutationResponse(
    req: Request,
    routeClient: DugnadRouteClient,
    data: unknown,
    error: unknown,
) {
    if (error) {
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === "23505"
        ) {
            return buildAuthenticatedJson(
                req,
                routeClient.applyCookies,
                { error: "group_already_exists" },
                { status: 409 },
            );
        }
        throw error;
    }
    return buildAuthenticatedJson(req, routeClient.applyCookies, { group: data });
}

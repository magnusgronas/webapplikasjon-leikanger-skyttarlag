import {
    requireDfsMember,
    buildDfsJson,
    parseEventBody,
    loadEventWithExercise,
} from "@/lib/dfs/route-auth";
import { registerOnTarget } from "@/lib/dfs/registration";
import { createAdminClient } from "@/lib/supabase/admin";

interface RouteParams {
    params: Promise<{ eventId: string }>;
}

interface RegisterBody {
    arrType?: string;
    exerciseId?: string;
    date?: string;
    groupId?: number;
    targetId?: string;
    gunClassCode?: string;
}

const getMemberGunClass = async (memberId: string): Promise<string | null> => {
    const admin = createAdminClient();
    const res = await admin
        .from("member")
        .select("gun_class_code")
        .eq("id", memberId)
        .maybeSingle();

    return (res.data as { gun_class_code: string | null } | null)?.gun_class_code ?? null;
};

/**
 * POST /api/events/{eventId}/register
 *
 * Registers the current user on a target slot.
 */
export const POST = async (req: Request, { params }: RouteParams) => {
    const guard = await requireDfsMember(req);
    if (!guard.ok) return guard.response;

    const { eventId } = await params;

    const parsed = await parseEventBody<RegisterBody>(req, guard.applyCookies);
    if ("response" in parsed) return parsed.response;

    const { arrType: rawArrType, exerciseId, date, groupId, targetId, gunClassCode } = parsed.data;
    const arrType = rawArrType ?? "STEVNE";

    if (!groupId || !targetId) {
        return buildDfsJson(
            req,
            guard.applyCookies,
            { error: "groupId and targetId are required" },
            { status: 400 },
        );
    }

    const loaded = await loadEventWithExercise(
        req,
        guard.applyCookies,
        eventId,
        arrType,
        guard.dfsCookies,
        exerciseId,
        date,
        guard.refreshFor,
    );
    if ("response" in loaded) return loaded.response;

    const gunClass =
        gunClassCode ||
        (await getMemberGunClass(guard.currentMember.memberId)) ||
        loaded.page.currentActor.gunClass;

    const result = await registerOnTarget(
        {
            page: loaded.page,
            groupId,
            targetId,
            skytterId: guard.currentMember.memberId,
            gunClassCode: gunClass,
            exercise: loaded.exercise,
        },
        guard.dfsCookies,
        guard.refreshFor,
    );

    if (!result.ok) {
        return buildDfsJson(
            req,
            guard.applyCookies,
            { error: result.error ?? "registration_failed" },
            { status: 502 },
        );
    }

    return buildDfsJson(req, guard.applyCookies, { status: "registered" });
};

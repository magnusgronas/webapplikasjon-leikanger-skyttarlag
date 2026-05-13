import { buildDugnadJson, requireDugnadMember } from "@/lib/dugnad/route-auth";

type ToggleStatus = "added" | "removed" | "task_completed" | "task_full" | "task_not_found";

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

    const { routeClient } = memberGuard;

    const { taskId: taskIdParam } = await ctx.params;
    const taskId = Number(taskIdParam);

    if (!Number.isFinite(taskId) || taskId <= 0) {
        return buildDugnadJson(
            req,
            routeClient.applyCookies,
            { error: "invalid_task_id" },
            { status: 400 },
        );
    }

    const rpcResult = await routeClient.supabase.rpc("toggle_dugnad_task_registration", {
        target_task_id: taskId,
    });

    if (rpcResult.error) {
        return buildDugnadJson(
            req,
            routeClient.applyCookies,
            { error: "registration_toggle_failed" },
            { status: 500 },
        );
    }

    const status = rpcResult.data as ToggleStatus;

    switch (status) {
        case "added":
        case "removed":
            return buildDugnadJson(req, routeClient.applyCookies, { status });
        case "task_completed":
            return buildDugnadJson(
                req,
                routeClient.applyCookies,
                { error: "task_completed" },
                { status: 409 },
            );
        case "task_full":
            return buildDugnadJson(
                req,
                routeClient.applyCookies,
                { error: "task_full" },
                { status: 409 },
            );
        case "task_not_found":
            return buildDugnadJson(
                req,
                routeClient.applyCookies,
                { error: "task_not_found" },
                { status: 404 },
            );
        default:
            return buildDugnadJson(
                req,
                routeClient.applyCookies,
                { error: "registration_toggle_failed" },
                { status: 500 },
            );
    }
}

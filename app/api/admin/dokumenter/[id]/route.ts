import { requireDugnadAdmin, buildDugnadJson } from "@/lib/dugnad/route-auth";
import { withAdminDocument } from "@/lib/dokumenter/admin-document";

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
    const guard = await requireDugnadAdmin(req);
    if (!guard.ok) return guard.response;

    return withAdminDocument(req, ctx, guard, async ({ docId, doc }) => {
        const storageRes = await guard.routeClient.supabase.storage
            .from("documents")
            .remove([doc.path]);

        if (storageRes.error) {
            return buildDugnadJson(
                req,
                guard.routeClient.applyCookies,
                { error: "storage_delete_failed" },
                { status: 500 },
            );
        }

        const dbRes = await guard.routeClient.supabase.from("document").delete().eq("id", docId);

        if (dbRes.error) {
            return buildDugnadJson(
                req,
                guard.routeClient.applyCookies,
                { error: "document_delete_failed" },
                { status: 500 },
            );
        }

        return buildDugnadJson(req, guard.routeClient.applyCookies, { ok: true });
    });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
    const guard = await requireDugnadAdmin(req);
    if (!guard.ok) return guard.response;

    return withAdminDocument(req, ctx, guard, async ({ docId }) => {
        const body = (await req.json().catch(() => null)) as {
            name?: string;
            category?: string | null;
        } | null;

        const hasName = typeof body?.name === "string";
        const hasCategory = body !== null && typeof body === "object" && "category" in body;

        const nextName = hasName ? body!.name!.trim() : undefined;
        const nextCategory = hasCategory
            ? typeof body?.category === "string"
                ? body.category.trim()
                : null
            : undefined;

        if (nextName !== undefined && nextName.length < 2) {
            return buildDugnadJson(
                req,
                guard.routeClient.applyCookies,
                { error: "invalid_name" },
                { status: 400 },
            );
        }

        const payload: Record<string, unknown> = {};
        if (nextName !== undefined) payload.name = nextName;
        if (nextCategory !== undefined) payload.category = nextCategory;

        if (Object.keys(payload).length === 0) {
            return buildDugnadJson(
                req,
                guard.routeClient.applyCookies,
                { error: "no_changes" },
                { status: 400 },
            );
        }

        const upd = await guard.routeClient.supabase
            .from("document")
            .update(payload)
            .eq("id", docId);

        if (upd.error) {
            return buildDugnadJson(
                req,
                guard.routeClient.applyCookies,
                { error: "document_update_failed" },
                { status: 500 },
            );
        }

        return buildDugnadJson(req, guard.routeClient.applyCookies, { ok: true });
    });
}

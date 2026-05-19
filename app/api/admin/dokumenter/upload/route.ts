import { requireDugnadAdmin, buildDugnadJson } from "@/lib/dugnad/route-auth";
import { isDocumentFileTooLarge } from "@/lib/dokumenter/upload-limits";

export async function POST(req: Request) {
    const guard = await requireDugnadAdmin(req);
    if (!guard.ok) return guard.response;

    const body = (await req.json().catch(() => null)) as {
        name?: string;
        category?: string | null;
        filename?: string;
        contentType?: string;
        sizeBytes?: unknown;
    } | null;

    const name = body?.name?.trim() ?? "";
    const category = typeof body?.category === "string" ? body?.category.trim() : null;
    const filename = body?.filename?.trim() ?? "";
    const contentType = body?.contentType?.trim() ?? "application/octet-stream";
    const sizeBytes =
        typeof body?.sizeBytes === "number" && Number.isFinite(body.sizeBytes)
            ? body.sizeBytes
            : null;

    if (!name || !filename) {
        return buildDugnadJson(
            req,
            guard.routeClient.applyCookies,
            { error: "invalid_input" },
            { status: 400 },
        );
    }

    if (sizeBytes === null || sizeBytes < 0) {
        return buildDugnadJson(
            req,
            guard.routeClient.applyCookies,
            { error: "invalid_input" },
            { status: 400 },
        );
    }

    if (isDocumentFileTooLarge(sizeBytes)) {
        return buildDugnadJson(
            req,
            guard.routeClient.applyCookies,
            { error: "file_too_large" },
            { status: 400 },
        );
    }

    const insert = await guard.routeClient.supabase
        .from("document")
        .insert({
            shooting_club_id: guard.currentMember.clubId,
            name,
            category,
            path: "pending",
        })
        .select("id")
        .single();

    if (insert.error || !insert.data) {
        return buildDugnadJson(
            req,
            guard.routeClient.applyCookies,
            { error: "document_insert_failed" },
            { status: 500 },
        );
    }

    const documentId = Number(insert.data.id);
    const path = `club/${guard.currentMember.clubId}/${documentId}/${filename}`;

    const upd = await guard.routeClient.supabase
        .from("document")
        .update({ path })
        .eq("id", documentId);
    if (upd.error) {
        return buildDugnadJson(
            req,
            guard.routeClient.applyCookies,
            { error: "document_update_failed" },
            { status: 500 },
        );
    }

    const signed = await guard.routeClient.supabase.storage
        .from("documents")
        .createSignedUploadUrl(path);

    if (signed.error || !signed.data?.signedUrl) {
        return buildDugnadJson(
            req,
            guard.routeClient.applyCookies,
            { error: "signed_upload_failed" },
            { status: 500 },
        );
    }

    return buildDugnadJson(req, guard.routeClient.applyCookies, {
        documentId,
        path,
        uploadUrl: signed.data.signedUrl,
        token: signed.data.token,
        contentType,
    });
}

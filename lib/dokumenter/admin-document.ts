import type { NextResponse } from "next/server";
import { buildDugnadJson, type DugnadRouteClient } from "@/lib/dugnad/route-auth";
import type { CurrentMemberContext } from "@/lib/dugnad/current-member";

export type AdminDocumentRow = {
    id: number;
    shooting_club_id: number;
    path: string;
    name: string;
    category: string | null;
};

export const parseDocumentId = (value: string): number | null => {
    const id = Number(value);
    if (!Number.isFinite(id) || id <= 0) return null;
    return id;
};

export const resolveAdminDocument = async (
    req: Request,
    routeClient: DugnadRouteClient,
    clubId: number,
    documentId: number,
) => {
    const docRes = await routeClient.supabase
        .from("document")
        .select("id, shooting_club_id, path, name, category")
        .eq("id", documentId)
        .maybeSingle();

    if (docRes.error || !docRes.data) {
        return {
            ok: false as const,
            response: buildDugnadJson(
                req,
                routeClient.applyCookies,
                { error: "not_found" },
                { status: 404 },
            ),
        };
    }

    const doc = docRes.data as AdminDocumentRow;

    if (Number(doc.shooting_club_id) !== clubId) {
        return {
            ok: false as const,
            response: buildDugnadJson(
                req,
                routeClient.applyCookies,
                { error: "forbidden" },
                { status: 403 },
            ),
        };
    }

    return { ok: true as const, doc };
};

export const withAdminDocument = async <T = unknown>(
    req: Request,
    ctx: { params: Promise<{ id: string }> },
    guard: { routeClient: DugnadRouteClient; currentMember: CurrentMemberContext },
    handler: (args: { docId: number; doc: AdminDocumentRow }) => Promise<NextResponse<T>>,
): Promise<NextResponse<T>> => {
    const { id } = await ctx.params;

    const docId = parseDocumentId(id);
    if (docId === null) {
        return buildDugnadJson(
            req,
            guard.routeClient.applyCookies,
            { error: "invalid_document_id" },
            { status: 400 },
        ) as NextResponse<T>;
    }

    const resolved = await resolveAdminDocument(
        req,
        guard.routeClient,
        guard.currentMember.clubId,
        docId,
    );

    if (!resolved.ok) {
        return resolved.response as NextResponse<T>;
    }

    return handler({ docId, doc: resolved.doc });
};

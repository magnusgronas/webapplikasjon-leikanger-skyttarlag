import { NextResponse } from "next/server";
import { buildAuthenticatedJson, getAuthenticatedRouteClient } from "@/lib/auth/route-session";

type DocumentLookupRow = {
    id: number;
    path: string;
};

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
    const { id } = await ctx.params;

    const routeClient = await getAuthenticatedRouteClient(req);
    if (!routeClient) {
        return NextResponse.json({ error: "not_authenticated" }, { status: 401 });
    }

    const docId = Number(id);
    if (!Number.isFinite(docId) || docId <= 0) {
        return buildAuthenticatedJson(
            req,
            routeClient.applyCookies,
            { error: "invalid_document_id" },
            { status: 400 },
        );
    }

    const docResult = await routeClient.supabase
        .from("document")
        .select("id, path")
        .eq("id", docId)
        .maybeSingle();

    if (docResult.error || !docResult.data) {
        return buildAuthenticatedJson(
            req,
            routeClient.applyCookies,
            { error: "not_found" },
            { status: 404 },
        );
    }

    const doc = docResult.data as DocumentLookupRow;

    const ttlSeconds = 60;
    const signed = await routeClient.supabase.storage
        .from("documents")
        .createSignedUrl(doc.path, ttlSeconds);

    if (signed.error || !signed.data?.signedUrl) {
        return buildAuthenticatedJson(
            req,
            routeClient.applyCookies,
            { error: "signed_url_failed" },
            { status: 500 },
        );
    }

    return buildAuthenticatedJson(req, routeClient.applyCookies, {
        url: signed.data.signedUrl,
    });
}

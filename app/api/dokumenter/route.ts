import { NextResponse } from "next/server";
import { buildAuthenticatedJson, getAuthenticatedRouteClient } from "@/lib/auth/route-session";
import { resolveCurrentMember } from "@/lib/dugnad/current-member";

type DocumentRow = {
    id: number;
    shooting_club_id: number;
    name: string;
    category: string | null;
    path: string;
    created_at: string;
};

export async function GET(req: Request) {
    const routeClient = await getAuthenticatedRouteClient(req);
    if (!routeClient) {
        return NextResponse.json({ error: "not_authenticated" }, { status: 401 });
    }

    const member = await resolveCurrentMember(req);
    if (!member.ok) {
        return buildAuthenticatedJson(
            req,
            routeClient.applyCookies,
            { error: member.error },
            { status: member.status },
        );
    }

    const { clubId } = member.context;

    const result = await routeClient.supabase
        .from("document")
        .select("id, shooting_club_id, name, category, path, created_at")
        .eq("shooting_club_id", clubId)
        .order("created_at", { ascending: false });

    if (result.error) {
        return buildAuthenticatedJson(
            req,
            routeClient.applyCookies,
            { error: "db_error" },
            { status: 500 },
        );
    }

    const rows = ((result.data ?? []) as DocumentRow[]).map((d) => ({
        id: Number(d.id),
        name: String(d.name),
        category: d.category ?? null,
        path: String(d.path),
        createdAt: String(d.created_at),
    }));

    return buildAuthenticatedJson(req, routeClient.applyCookies, { rows });
}

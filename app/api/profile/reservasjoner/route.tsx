import { getAuthIdentity } from "@/lib/auth/identity";
import { getAuthenticatedRouteClient } from "@/lib/auth/route-session";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
    const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!,
    );
    try {
        const routeClient = await getAuthenticatedRouteClient(request);
        if (!routeClient) {
            return NextResponse.json(
                { error: "Uautorisert. Du må være logget inn." },
                { status: 401 },
            );
        }

        const identity = await getAuthIdentity(routeClient.authUserId);
        if (!identity?.member_id) {
            return NextResponse.json(
                { error: "Ingen tilknyttet medlemsprofil funnet." },
                { status: 403 },
            );
        }

        const { data: reservations, error } = await supabase
            .from("reservation")
            .select("*, lanes(name)")
            .eq("member_id", identity.member_id)
            // .eq("member_id", "3490463")
            .order("reservation_date", { ascending: true })
            .order("start_time", { ascending: true });

        if (error) throw error;

        return NextResponse.json(reservations);
    } catch {
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

export async function DELETE(request: Request) {
    const routeClient = await getAuthenticatedRouteClient(request);
    if (!routeClient) return NextResponse.json({ error: "Uautorisert" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const reservationId = searchParams.get("id");

    if (!reservationId) {
        return NextResponse.json({ error: "Mangler reservasjons-ID" }, { status: 400 });
    }

    const identity = await getAuthIdentity(routeClient.authUserId);
    if (!identity?.member_id)
        return NextResponse.json(
            { error: "Ingen tilknyttet medlemsprofil funnet" },
            { status: 403 },
        );

    const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!,
    );

    const { data, error } = await supabase
        .from("reservation")
        .delete()
        .eq("id", reservationId)
        .eq("member_id", identity?.member_id)
        .select();

    if (error) {
        return NextResponse.json({ error: "Databasefeil" }, { status: 500 });
    }
    if (!data || data.length === 0)
        return NextResponse.json({ error: "Fant ikke reservasjonen" }, { status: 404 });
    return NextResponse.json({ success: true });
}

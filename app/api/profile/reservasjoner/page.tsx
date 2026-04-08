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
            .select("*")
            // .eq("member_id", identity.member_id)
            .eq("member_id", "3490463")
            .order("reservation_date", { ascending: true })
            .order("start_time", { ascending: true });

        if (error) throw error;

        return NextResponse.json({ success: true, reservations });
    } catch {
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

import { getAuthIdentity } from "@/lib/auth/identity";
import { getAuthenticatedRouteClient } from "@/lib/auth/route-session";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

interface DbLane {
    name: string;
}

interface DbSchedule {
    id: number;
    training_group_id: number;
    lane_id: number;
    day_of_week: number;
    start_time: string;
    end_time: string;
    target_start: number;
    target_end: number;
    lanes: DbLane | null;
}

interface DbGroup {
    name: string;
    training_group_schedule: DbSchedule[];
}

interface DbGroupMemberJoin {
    training_group: DbGroup | null;
}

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
            .order("reservation_date", { ascending: true })
            .order("start_time", { ascending: true });

        if (error) throw error;

        const { data: groupJoins, error: groupError } = await supabase
            .from("training_group_member")
            .select(
                `
                training_group (
                    name,
                    training_group_schedule (
                        *,
                        lanes (name)
                    )
                )
            `,
            )
            .eq("member_id", identity.member_id);

        if (groupError) throw groupError;

        const typedJoins = groupJoins as unknown as DbGroupMemberJoin[];

        const schedules = typedJoins.flatMap((join) => {
            if (!join.training_group) return [];

            return join.training_group.training_group_schedule.map((s) => ({
                id: s.id,
                training_group_id: s.training_group_id,
                lane_id: s.lane_id,
                day_of_week: s.day_of_week,
                start_time: s.start_time,
                end_time: s.end_time,
                target_start: s.target_start,
                target_end: s.target_end,
                group_name: join.training_group?.name || "Ukjent gruppe",
                lanes: s.lanes,
            }));
        });

        return NextResponse.json({
            reservations: reservations || [],
            groupSchedules: schedules,
        });
    } catch (error) {
        console.error("Feil ved henting av profil-data:", error);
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

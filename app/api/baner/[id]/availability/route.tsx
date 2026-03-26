import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {

    const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!,
    );

    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date");

    if (!date) return NextResponse.json({ error: "Date parameter is required" }, { status: 400 });

    try {
        const resolvedParams = await context.params;
        const laneId = resolvedParams.id;
        const { data: lane, error: laneError } = await supabase
            .from("lanes")
            .select("num_targets")
            .eq("id", laneId)
            .single();

        if (laneError) throw laneError;

        const { data: reservations, error: resError } = await supabase
            .from("reservation")
            .select("target_number, start_time, end_time")
            .eq("lane_id", laneId)
            .eq("reservation_date", date);

        if (resError) throw resError;

        return NextResponse.json({
            num_targets: lane.num_targets,
            bookings: reservations || [],
        });
    } catch (error) {
        console.log(error);
        return NextResponse.json({ error: "Error fetching availability" }, { status: 500 });
    }
}

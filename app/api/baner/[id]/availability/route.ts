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

        const dateObj = new Date(date);
        const dayOfWeek = dateObj.getDay() === 0 ? 7 : dateObj.getDay();

        // fra 750-800 ms til 100-150 x.x
        const [laneRes, reservationsRes, schedulesRes] = await Promise.all([
            supabase.from("lanes").select("num_targets").eq("id", laneId).single(),
            supabase
                .from("reservation")
                .select("target_number, start_time, end_time")
                .eq("lane_id", laneId)
                .eq("reservation_date", date),
            supabase
                .from("training_group_schedule")
                .select("start_time, end_time, target_start, target_end")
                .eq("lane_id", laneId)
                .eq("day_of_week", dayOfWeek),
        ]);

        if (laneRes.error) throw laneRes.error;
        if (reservationsRes.error) throw reservationsRes.error;
        if (schedulesRes.error) throw schedulesRes.error;

        const lane = laneRes.data;
        const reservations = reservationsRes.data;
        const groupSchedules = schedulesRes.data;

        const scheduleBookings: { target_number: number; start_time: string; end_time: string }[] =
            [];

        if (groupSchedules) {
            for (const s of groupSchedules) {
                for (let t = s.target_start; t <= s.target_end; t++) {
                    scheduleBookings.push({
                        target_number: t,
                        start_time: s.start_time,
                        end_time: s.end_time,
                    });
                }
            }
        }

        return NextResponse.json({
            num_targets: lane.num_targets,
            bookings: [...(reservations || []), ...scheduleBookings],
        });
    } catch (error) {
        console.log(error);
        return NextResponse.json({ error: "Error fetching availability" }, { status: 500 });
    }
}

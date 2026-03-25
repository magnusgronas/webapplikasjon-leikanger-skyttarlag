import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { lane_id, date, target_number, start_time, member_id } = body;

        if (!lane_id || !date || !target_number || !start_time || !member_id) {
            return NextResponse.json(
                { error: "Mangler påkrevde felt for å fullføre bookingen." },
                { status: 400 },
            );
        }

        const formattedStartTime = `${start_time}:00`;
        const startHour = parseInt(start_time.split(":")[0], 10);
        const formattedEndTime = `${String(startHour + 1).padStart(2, "0")}:00:00`;

        const { data, error } = await supabase
            .from("reservation")
            .insert([
                {
                    lane_id: lane_id,
                    reservation_date: date,
                    target_number: target_number,
                    start_time: formattedStartTime,
                    end_time: formattedEndTime,
                    member_id: member_id,
                },
            ])
            .select()
            .single();

        if (error) {
            if (error.code === "23505") {
                return NextResponse.json({ error: "Duplikat booking" }, { status: 409 });
            }
            throw error;
        }
        return NextResponse.json({ success: true, booking: data });
    } catch {
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}


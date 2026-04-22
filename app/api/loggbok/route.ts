import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { resolveCurrentMember } from "@/lib/dugnad/current-member";
import { Reservation } from "@/lib/loggbok/helper_functions";

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

// GET /api/loggbok - fetch all logs and unlogged reservations
export async function GET(request: Request) {
    const member = await resolveCurrentMember(request);
    if (!member.ok) return NextResponse.json({ error: member.error }, { status: member.status });

    try {
        const { data: logs, error: logsError } = await supabase
            .from("loggbok")
            .select("*")
            .eq("skytter_id", member.context.memberId)
            .order("dato", { ascending: false });

        if (logsError) throw logsError;

        const { data: reservations, error: resError } = await supabase
            .from("reservation")
            .select("*")
            .eq("member_id", member.context.memberId)
            .eq("is_logged", false)
            .order("reservation_date", { ascending: false });

        if (resError) throw resError;

        return NextResponse.json({ logs, reservations });
    } catch (error) {
        console.log(error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

// POST /api/loggbok - create a new log entry
export async function POST(request: Request) {
    const member = await resolveCurrentMember(request);
    if (!member.ok) return NextResponse.json({ error: member.error }, { status: member.status });

    try {
        const { reservation }: { reservation: Reservation } = await request.json();

        const { data, error } = await supabase
            .from("loggbok")
            .insert({
                reservation_id: reservation.id,
                skytter_id: member.context.memberId,
                dato: reservation.reservation_date,
                lane_id: reservation.lane_id,
            })
            .select()
            .single();

        if (error) throw error;

        const { error: updateError } = await supabase
            .from("reservation")
            .update({ is_logged: true })
            .eq("id", reservation.id);

        if (updateError) throw updateError;

        return NextResponse.json(data);
    } catch (error) {
        console.log(error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
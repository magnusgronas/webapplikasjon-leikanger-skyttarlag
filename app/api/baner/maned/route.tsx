import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const year = searchParams.get("year");
    const month = searchParams.get("month");

    if (!year || !month) {
        return NextResponse.json({ error: "Mangler år eller måned" }, { status: 400 });
    }

    const startDate = `${year}-${month.padStart(2, "0")}-01`;

    const nextMonth = parseInt(month) === 12 ? 1 : parseInt(month) + 1;
    const nextYear = parseInt(month) === 12 ? parseInt(year) + 1 : parseInt(year);
    const endDate = `${nextYear}-${String(nextMonth).padStart(2, "0")}-01`;

    try {
        const { data, error } = await supabase
            .from("reservation")
            .select("*")
            .gte("reservation_date", startDate)
            .lt("reservation_date", endDate)
            .order("start_time", { ascending: true });

        if (error) throw error;

        return NextResponse.json({reservations: data});
    } catch (error) {
        console.error("Feil ved henting av månedens reservasjoner:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

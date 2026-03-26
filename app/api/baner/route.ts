import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

export async function GET() {
    const adminClient = createAdminClient();
    const { data, error } = await adminClient
        .from("lanes")
        .select("*")
        .order("distance", { ascending: true });

    if (error) {
        console.log(error.message);
        return NextResponse.json({ error: "Kunne ikke hente baner" }, { status: 500 });
    }

    return NextResponse.json(data);
}

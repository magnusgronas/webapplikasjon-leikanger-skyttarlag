import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

export async function GET() {
    const adminClient = createAdminClient();
    const { data, error } = await adminClient
        .from("info_banner")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

    if (error) {
        console.error("Feil ved henting av info banner:", error);
        return NextResponse.json({ error: "Kunne ikke hente info banner" }, { status: 500 });
    }

    return NextResponse.json(data);
}


import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { resolveCurrentMember } from "@/lib/dugnad/current-member";

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

// PATCH /api/loggbok/123 - update a log's text
export async function PATCH(
    request: Request,
    context: { params: Promise<{ id: string }> }
) {
    const member = await resolveCurrentMember(request);
    if (!member.ok) return NextResponse.json({ error: member.error }, { status: member.status });

    try {
        const { id } = await context.params;
        const { log } = await request.json();

        const { error } = await supabase
            .from("loggbok")
            .update({ log })
            .eq("id", id)
            .eq("skytter_id", member.context.memberId); // ensures you can only edit your own

        if (error) throw error;

        return NextResponse.json({ success: true });
    } catch (error) {
        console.log(error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

// DELETE /api/loggbok/123 - delete a log
export async function DELETE(
    request: Request,
    context: { params: Promise<{ id: string }> }
) {
    const member = await resolveCurrentMember(request);
    if (!member.ok) return NextResponse.json({ error: member.error }, { status: member.status });

    try {
        const { id } = await context.params;

        const { error } = await supabase
            .from("loggbok")
            .delete()
            .eq("id", id)
            .eq("skytter_id", member.context.memberId); // ensures you can only delete your own

        if (error) throw error;

        return NextResponse.json({ success: true });
    } catch (error) {
        console.log(error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}


// PATCH /api/loggbok/[id]/skip - mark reservation as logged without creating a log
export async function MARKED(
    request: Request,
    context: { params: Promise<{ id: string }> }
) {
    const member = await resolveCurrentMember(request);
    if (!member.ok) return NextResponse.json({ error: member.error }, { status: member.status });

    try {
        const { id } = await context.params;

        const { error } = await supabase
            .from("reservation")
            .update({ is_logged: true })
            .eq("id", id)
            .eq("member_id", member.context.memberId);

        if (error) throw error;

        return NextResponse.json({ success: true });
    } catch (error) {
        console.log(error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
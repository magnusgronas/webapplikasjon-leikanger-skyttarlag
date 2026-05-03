import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { resolveCurrentMember } from "@/lib/dugnad/current-member";

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

//auth and params resolver
const resolveRequest = async (request: Request, context: { params: Promise<{ id: string }> }) => {
    const member = await resolveCurrentMember(request);
    if (!member.ok)
        return {
            ok: false as const,
            response: NextResponse.json({ error: member.error }, { status: member.status }),
        };
    const { id } = await context.params;
    return { ok: true as const, member, id };
};

//Updates either the log text or marks reservation as logged
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
    const resolved = await resolveRequest(request, context);
    if (!resolved.ok) return resolved.response;

    try {
        const body = await request.json().catch(() => ({}));

        if (body.log !== undefined) {
            //Update log text
            const { error } = await supabase
                .from("loggbok")
                .update({ log: body.log })
                .eq("id", resolved.id)
                .eq("skytter_id", resolved.member.context.memberId);
            if (error) throw error;
        } else {
            //marks reservation as logged
            const { error } = await supabase
                .from("reservation")
                .update({ is_logged: true })
                .eq("id", resolved.id)
                .eq("member_id", resolved.member.context.memberId);
            if (error) throw error;
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("PATCH /api/loggbok/[id] error:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

//deletes a log
export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
    const resolved = await resolveRequest(request, context);
    if (!resolved.ok) return resolved.response;

    try {
        const { error } = await supabase
            .from("loggbok")
            .delete()
            .eq("id", resolved.id)
            .eq("skytter_id", resolved.member.context.memberId);

        if (error) throw error;

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("DELETE /api/loggbok/[id] error:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

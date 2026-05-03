import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { deleteFromR2 } from "@/lib/loggbok/r2";
import { getLoggbokImages, deleteImageRow } from "@/lib/loggbok/image";
import { resolveRequest } from "@/lib/loggbok/resolve-request";

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

//Updates either the log text or marks reservation as logged
export async function PATCH(
    request: Request,
    context: { params: Promise<{ id: string }> }
) {
    const resolved = await resolveRequest(request, context);
    if (!resolved.ok) return resolved.response;

    try {
        const body = await request.json().catch(() => ({}));

        if (body.log !== undefined) {
            const { error } = await supabase
                .from("loggbok")
                .update({ log: body.log })
                .eq("id", resolved.id)
                .eq("skytter_id", resolved.member.context.memberId);

            if (error) throw error;
        } else {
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
        return NextResponse.json(
            { error: "Internal Server Error" },
            { status: 500 }
        );
    }
}

//deletes a log
export async function DELETE(
    request: Request,
    context: { params: Promise<{ id: string }> }
) {
    const resolved = await resolveRequest(request, context);
    if (!resolved.ok) return resolved.response;

    try {
        const images = await getLoggbokImages(resolved.id);

        if (images.length > 0) {
            await Promise.all(
                images.map((image) =>
                    deleteFromR2(
                        process.env.CLOUDFLARE_R2_PUBLIC_URL!,
                        image.image_url
                    )
                )
            );
        }

        await deleteImageRow(resolved.id);

        const { error } = await supabase
            .from("loggbok")
            .delete()
            .eq("id", resolved.id)
            .eq("skytter_id", resolved.member.context.memberId);

        if (error) throw error;

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("DELETE /api/loggbok/[id] error:", error);
        return NextResponse.json(
            { error: "Internal Server Error" },
            { status: 500 }
        );
    }
}

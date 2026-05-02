
import { DeleteObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { NextResponse } from "next/server";
import { resolveCurrentMember } from "@/lib/dugnad/current-member";
import { r2 } from "@/lib/cloudflare_r2/client";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

const resolveRequest = async (request: Request, context: { params: Promise<{ id: string }> }) => {
    const member = await resolveCurrentMember(request);
    if (!member.ok) return { ok: false as const, response: NextResponse.json({ error: member.error }, { status: member.status }) };
    const { id } = await context.params;
    return { ok: true as const, member, id };
};


export async function POST(
    request: Request,
    context: { params: Promise<{ id: string }> }
) {
    const resolved = await resolveRequest(request, context);
    if (!resolved.ok) return resolved.response;

    try {
        const formData = await request.formData();
        const file = formData.get("file") as File;

        if (!file) {
            return NextResponse.json({ error: "No file provided" }, { status: 400 });
        }

        const path = `loggbok/${resolved.member.context.memberId}/${resolved.id}/${Date.now()}-${file.name}`;

        await r2.send(new PutObjectCommand({
            Bucket: process.env.CLOUDFLARE_R2_BUCKET_NAME!,
            Key: path,
            Body: Buffer.from(await file.arrayBuffer()),
            ContentType: file.type,
        }));

        const imageUrl = `${process.env.CLOUDFLARE_R2_PUBLIC_URL}/${path}`;

        const { error } = await supabase
            .from("loggbok_image")
            .insert({
                loggbok_id: resolved.id,
                image_url: imageUrl,
            });

        if (error) throw error;

        return NextResponse.json({ success: true, url: imageUrl });
    } catch (error) {
        console.error("POST error:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

//hente ei lisat av alle bilde unnder ein skytter id
export async function GET(
    request: Request,
    context: { params: Promise<{ id: string }> }
) {
    const resolved = await resolveRequest(request, context);
    if (!resolved.ok) return resolved.response;

    try {
        const { data, error } = await supabase
            .from("loggbok_image")
            .select("*")
            .eq("loggbok_id", resolved.id);

        if (error) throw error;

        return NextResponse.json({ images: data });
    } catch (error) {
        console.error("GET error:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

//Deletes an image form both the table and the r2
export async function DELETE(
    request: Request,
    context: { params: Promise<{ id: string }> }
) {
    const resolved = await resolveRequest(request, context);
    if (!resolved.ok) return resolved.response;

    try {
        const { imageId } = await request.json();

        //Get the image URL to delete it from the r2 also
        const { data: image, error: fetchError } = await supabase
            .from("loggbok_image")
            .select("image_url")
            .eq("loggbok_id", resolved.id)
            .eq("id", imageId)
            .single();

        if (fetchError || !image) return NextResponse.json({ error: "Image not found" }, { status: 404 });

        //Extract the path from the URL
        const path = image.image_url.replace(`${process.env.CLOUDFLARE_R2_PUBLIC_URL}/`, "");

        //Delete from R2
        await r2.send(new DeleteObjectCommand({
            Bucket: process.env.CLOUDFLARE_R2_BUCKET_NAME!,
            Key: path,
        }));

        //Delete from supabase
        const { error } = await supabase
            .from("loggbok_image")
            .delete()
            .eq("id", imageId);

        if (error) throw error;

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("DELETE /api/loggbok/[id]/image error:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
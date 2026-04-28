
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { NextResponse } from "next/server";
import { resolveCurrentMember } from "@/lib/dugnad/current-member";
import { r2 } from "@/lib/cloudflare_r2/client";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

export async function POST(
    request: Request,
    context: { params: Promise<{ id: string }> }
) {
    const member = await resolveCurrentMember(request);
    if (!member.ok) return NextResponse.json({ error: member.error }, { status: member.status });

    try {
        const { id } = await context.params;
        const formData = await request.formData();
        const file = formData.get("file") as File;

        if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });

        //Create a unique path for the file
        const path = `loggbok/${member.context.memberId}/${id}/${Date.now()}-${file.name}`;

        //Upload to R2
        await r2.send(new PutObjectCommand({
            Bucket: process.env.CLOUDFLARE_R2_BUCKET_NAME!,
            Key: path,
            Body: Buffer.from(await file.arrayBuffer()),
            ContentType: file.type,
        }));

        //Build the public URL
        const imageUrl = `${process.env.CLOUDFLARE_R2_PUBLIC_URL}/${path}`;

        //Save URL to loggbok_images table
        const { error } = await supabase
            .from("loggbok_image")
            .insert({
                loggbok_id: id,
                image_url: imageUrl,
            });

        if (error) throw error;

        return NextResponse.json({ success: true, url: imageUrl });
    } catch (error) {
        console.error("POST /api/loggbok/[id]/image error:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
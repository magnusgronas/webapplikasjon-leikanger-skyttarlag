import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { r2 } from "@/lib/cloudflare_r2/client";

export const deleteFromR2 = async (publicUrl: string, imageUrl: string) => {
    const path = imageUrl.replace(`${publicUrl}/`, "");

    await r2.send(
        new DeleteObjectCommand({
            Bucket: process.env.CLOUDFLARE_R2_BUCKET_NAME!,
            Key: path,
        }),
    );
};

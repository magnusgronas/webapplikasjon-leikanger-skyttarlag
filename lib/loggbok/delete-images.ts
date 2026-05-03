import { getLoggbokImages } from "@/lib/loggbok/image";
import { deleteFromR2 } from "@/lib/loggbok/r2";

export async function deleteLoggbokImages(loggbokId: string): Promise<void> {
    const images = await getLoggbokImages(loggbokId);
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
}
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

export const getLoggbokImages = async (loggbokId: string) => {
    const { data, error } = await supabase
        .from("loggbok_image")
        .select("id, image_url")
        .eq("loggbok_id", loggbokId);

    if (error) throw error;
    return data ?? [];
};

export const deleteImageRow = async (imageId: string) => {
    const { error } = await supabase
        .from("loggbok_image")
        .delete()
        .eq("id", imageId);

    if (error) throw error;
};
import imageCompression from "browser-image-compression";

export async function compressImage(file: File) {
    const options = {
        maxSizeMB: 1,
        maxWidthOrHeight: 1200,
        useWebWorker: true,
        fileType: "image/avif",
        initialQuality: 0.7,
    };

    const compressedFile = await imageCompression(file, options);

    return new File([compressedFile], file.name.replace(/\.\w+$/, ".avif"), {
        type: "image/avif",
    });
}

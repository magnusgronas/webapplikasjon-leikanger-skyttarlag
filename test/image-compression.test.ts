
import { describe, it, expect, vi } from "vitest";

vi.mock("browser-image-compression", () => ({
    default: vi.fn(async (file: File) => {
        return new File(["compressed"], file.name, { type: "image/avif" });
    }),
}));

const { compressImage } = await import("@/lib/loggbok/image_compression_helper");

describe("compressImage", () => {
    it("returns a file with avif extension", async () => {
        const input = new File(["Image data"], "photo.jpg", { type: "image/jpeg" });
        const result = await compressImage(input);
        expect(result.name).toBe("photo.avif");
    });

    it("returns a file with avif mime type", async () => {
        const input = new File(["image data"], "photo.jpg", { type: "image/jpeg" });
        const result = await compressImage(input);
        expect(result.type).toBe("image/avif");
    });

    it("returns a File instance", async () => {
        const input = new File(["image data"], "photo.png", { type: "image/png" });
        const result = await compressImage(input);
        expect(result).toBeInstanceOf(File);
    });
});
import { describe, it, expect, vi, beforeEach } from "vitest";
import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { deleteImageRow, getLoggbokImages } from "@/lib/loggbok/image";

const { mockR2Send } = vi.hoisted(() => ({
    mockR2Send: vi.fn().mockResolvedValue({}),
}));

vi.mock("@/lib/cloudflare_r2/client", () => ({
    r2: { send: mockR2Send },
}));

const mockSupabase = {
    from: vi.fn(),
    insert: vi.fn(),
    select: vi.fn(),
    eq: vi.fn(),
    single: vi.fn(),
};

vi.mock("@supabase/supabase-js", () => ({
    createClient: vi.fn(() => mockSupabase),
}));

vi.mock("@/lib/loggbok/resolve-request", () => ({
    resolveRequest: vi.fn(),
}));

vi.mock("@/lib/loggbok/image", () => ({
    getLoggbokImages: vi.fn(),
    deleteImageRow: vi.fn(),
}));

const { resolveRequest } = await import("@/lib/loggbok/resolve-request");
const { POST, DELETE } = await import("@/app/api/loggbok/[id]/image/route");

beforeEach(() => {
    vi.clearAllMocks();
    mockSupabase.from.mockImplementation(() => mockSupabase);
    mockSupabase.insert.mockImplementation(() => mockSupabase);
    mockSupabase.select.mockImplementation(() => mockSupabase);
    mockSupabase.eq.mockImplementation(() => mockSupabase);
    vi.mocked(getLoggbokImages).mockResolvedValue([]);
    vi.mocked(deleteImageRow).mockResolvedValue(undefined);

    process.env.CLOUDFLARE_R2_PUBLIC_URL = "https://pub-test.r2.dev";
    process.env.CLOUDFLARE_R2_BUCKET_NAME = "test-bucket";
});

describe("POST /api/loggbok/[id]/image", () => {
    it("builds a correct R2 public URL and saves it to the database", async () => {
        vi.mocked(resolveRequest).mockResolvedValue({
            ok: true,
            member: { context: { memberId: "skytter_123" } },
            id: "42",
        } as never);

        mockSupabase.insert.mockResolvedValue({ error: null });

        const file = new File(["fake image"], "photo.avif", { type: "image/avif" });
        const formData = new FormData();
        formData.append("file", file);

        const request = new Request("http://localhost/api/loggbok/42/image", {
            method: "POST",
            body: formData,
        });

        const context = { params: Promise.resolve({ id: "42" }) };
        const response = await POST(request, context);
        const body = await response.json();

        expect(body.url).toMatch(/^https:\/\/pub-test\.r2\.dev\/loggbok\/skytter_123\/42\//);
        expect(mockR2Send).toHaveBeenCalledOnce();
        const r2Call = mockR2Send.mock.calls[0][0];
        expect(r2Call.input.Bucket).toBe("test-bucket");
        expect(r2Call.input.Key).toMatch(/^loggbok\/skytter_123\/42\//);
    });

    it("returns 400 when no file is provided", async () => {
        vi.mocked(resolveRequest).mockResolvedValue({
            ok: true,
            member: { context: { memberId: "skytter_123" } },
            id: "42",
        } as never);

        const formData = new FormData();
        const request = new Request("http://localhost/api/loggbok/42/image", {
            method: "POST",
            body: formData,
        });

        const context = { params: Promise.resolve({ id: "42" }) };
        const response = await POST(request, context);

        expect(response.status).toBe(400);
    });
});

describe("DELETE /api/loggbok/[id]/image", () => {
    it("deletes the correct file from R2 using the stored URL", async () => {
        vi.mocked(resolveRequest).mockResolvedValue({
            ok: true,
            member: { context: { memberId: "skytter_123" } },
            id: "42",
        } as never);

        mockSupabase.single.mockResolvedValue({
            data: {
                image_url: "https://pub-test.r2.dev/loggbok/skytter_123/42/1234567890-photo.avif",
            },
            error: null,
        });

        const request = new Request("http://localhost/api/loggbok/42/image", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ imageId: 1 }),
        });

        const context = { params: Promise.resolve({ id: "42" }) };
        const response = await DELETE(request, context);
        const body = await response.json();

        expect(body.success).toBe(true);
        expect(mockR2Send).toHaveBeenCalledOnce();
        const r2Call = mockR2Send.mock.calls[0][0];
        expect(r2Call).toBeInstanceOf(DeleteObjectCommand);
        expect(r2Call.input.Key).toBe("loggbok/skytter_123/42/1234567890-photo.avif");
        expect(r2Call.input.Bucket).toBe("test-bucket");
    });

    it("returns 404 when image is not found in database", async () => {
        vi.mocked(resolveRequest).mockResolvedValue({
            ok: true,
            member: { context: { memberId: "skytter_123" } },
            id: "42",
        } as never);

        mockSupabase.single.mockResolvedValue({
            data: null,
            error: { message: "Not found" },
        });

        const request = new Request("http://localhost/api/loggbok/42/image", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ imageId: 999 }),
        });

        const context = { params: Promise.resolve({ id: "42" }) };
        const response = await DELETE(request, context);

        expect(response.status).toBe(404);
    });
});

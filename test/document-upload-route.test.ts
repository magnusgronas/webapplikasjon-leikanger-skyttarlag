import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextResponse } from "next/server";
import { MAX_DOCUMENT_SIZE_BYTES } from "@/lib/dokumenter/upload-limits";

const mockApplyCookies = vi.fn((resp: NextResponse) => resp);

const mockAdminMember = {
    memberId: "2033124",
    memberName: "Admin Test",
    clubId: 12,
    isAdmin: true,
};

const mockInsertSingle = vi.fn();
const mockUpdateEq = vi.fn();
const mockCreateSignedUploadUrl = vi.fn();

const mockSupabase = {
    from: vi.fn((table: string) => {
        if (table !== "document") {
            throw new Error(`Unexpected table: ${table}`);
        }
        return {
            insert: vi.fn().mockReturnValue({
                select: vi.fn().mockReturnValue({
                    single: mockInsertSingle,
                }),
            }),
            update: vi.fn().mockReturnValue({
                eq: mockUpdateEq,
            }),
        };
    }),
    storage: {
        from: vi.fn().mockReturnValue({
            createSignedUploadUrl: mockCreateSignedUploadUrl,
        }),
    },
};

const mockRouteClient = {
    authUserId: "user-admin",
    supabase: mockSupabase,
    applyCookies: mockApplyCookies,
};

vi.mock("@/lib/dugnad/route-auth", () => ({
    requireDugnadAdmin: vi.fn(),
    buildDugnadJson: vi.fn(
        (_req: Request, apply: typeof mockApplyCookies, body: unknown, init?: ResponseInit) =>
            apply(NextResponse.json(body, init)),
    ),
}));

const { requireDugnadAdmin } = await import("@/lib/dugnad/route-auth");
const { POST } = await import("@/app/api/admin/dokumenter/upload/route");

const validBody = {
    name: "Testdokument",
    category: "Annet",
    filename: "test.pdf",
    contentType: "application/pdf",
    sizeBytes: 1024,
};

const makeReq = (body: unknown) =>
    new Request("http://localhost/api/admin/dokumenter/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });

const mockAdminGuardOk = () => {
    vi.mocked(requireDugnadAdmin).mockResolvedValue({
        ok: true,
        currentMember: mockAdminMember,
        routeClient: mockRouteClient as never,
    });
};

const mockHappyDbAndStorage = () => {
    mockInsertSingle.mockResolvedValue({ data: { id: 99 }, error: null });
    mockUpdateEq.mockResolvedValue({ error: null });
    mockCreateSignedUploadUrl.mockResolvedValue({
        data: { signedUrl: "https://storage.example/upload", token: "signed-token" },
        error: null,
    });
};

beforeEach(() => {
    vi.clearAllMocks();
    mockHappyDbAndStorage();
});

describe("POST /api/admin/dokumenter/upload", () => {
    it("returns 403 when caller is not admin", async () => {
        vi.mocked(requireDugnadAdmin).mockResolvedValue({
            ok: false,
            response: NextResponse.json({ error: "admin_required" }, { status: 403 }),
        });

        const res = await POST(makeReq(validBody));

        expect(res.status).toBe(403);
        const body = await res.json();
        expect(body.error).toBe("admin_required");
        expect(mockInsertSingle).not.toHaveBeenCalled();
    });

    it("returns 400 when name is missing", async () => {
        mockAdminGuardOk();

        const res = await POST(makeReq({ ...validBody, name: "   " }));

        expect(res.status).toBe(400);
        const body = await res.json();
        expect(body.error).toBe("invalid_input");
        expect(mockInsertSingle).not.toHaveBeenCalled();
    });

    it("returns 400 when filename is missing", async () => {
        mockAdminGuardOk();

        const res = await POST(makeReq({ ...validBody, filename: "" }));

        expect(res.status).toBe(400);
        const body = await res.json();
        expect(body.error).toBe("invalid_input");
    });

    it("returns 400 when sizeBytes is missing", async () => {
        mockAdminGuardOk();
        const res = await POST(
            makeReq({
                name: validBody.name,
                category: validBody.category,
                filename: validBody.filename,
                contentType: validBody.contentType,
            }),
        );
        expect(res.status).toBe(400);
        const body = await res.json();
        expect(body.error).toBe("invalid_input");
    });

    it("returns 400 when file is too large", async () => {
        mockAdminGuardOk();

        const res = await POST(makeReq({ ...validBody, sizeBytes: MAX_DOCUMENT_SIZE_BYTES + 1 }));

        expect(res.status).toBe(400);
        const body = await res.json();
        expect(body.error).toBe("file_too_large");
        expect(mockInsertSingle).not.toHaveBeenCalled();
    });

    it("returns 200 with uploadUrl on success", async () => {
        mockAdminGuardOk();

        const res = await POST(makeReq(validBody));

        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body).toMatchObject({
            documentId: 99,
            path: "club/12/99/test.pdf",
            uploadUrl: "https://storage.example/upload",
            contentType: "application/pdf",
        });
        expect(mockCreateSignedUploadUrl).toHaveBeenCalledWith("club/12/99/test.pdf");
    });

    it("returns 500 when document insert fails", async () => {
        mockAdminGuardOk();
        mockInsertSingle.mockResolvedValue({ data: null, error: { message: "db" } });

        const res = await POST(makeReq(validBody));

        expect(res.status).toBe(500);
        const body = await res.json();
        expect(body.error).toBe("document_insert_failed");
    });

    it("returns 500 when signed upload URL fails", async () => {
        mockAdminGuardOk();
        mockCreateSignedUploadUrl.mockResolvedValue({
            data: null,
            error: { message: "storage" },
        });

        const res = await POST(makeReq(validBody));

        expect(res.status).toBe(500);
        const body = await res.json();
        expect(body.error).toBe("signed_upload_failed");
    });
});

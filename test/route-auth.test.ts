import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextResponse } from "next/server";

const mockApplyCookies = vi.fn((resp) => resp);

const mockRouteClient = {
    authUserId: "user-123",
    supabase: {
        from: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn(),
    },
    applyCookies: mockApplyCookies,
};

const mockMemberContext = {
    memberId: "1234567",
    memberName: "Ola Nordmann",
    clubId: 10613,
    isAdmin: false,
};

vi.mock("@/lib/auth/route-session", () => ({
    getAuthenticatedRouteClient: vi.fn(),
    buildAuthenticatedJson: vi.fn(
        (_req: Request, apply: typeof mockApplyCookies, body: unknown, init?: ResponseInit) =>
            apply(NextResponse.json(body, init)),
    ),
}));

vi.mock("@/lib/dugnad/current-member", () => ({
    resolveCurrentMember: vi.fn(),
}));

vi.mock("@/lib/supabase/route", () => ({
    createRouteClient: vi.fn(() => ({
        supabase: {},
        applyCookies: mockApplyCookies,
    })),
}));

const { requireDugnadMember, requireDugnadAdmin, resolveDugnadAdminTask } = await import(
    "@/lib/dugnad/route-auth"
);
const { getAuthenticatedRouteClient } = await import("@/lib/auth/route-session");
const { resolveCurrentMember } = await import("@/lib/dugnad/current-member");

const req = new Request("http://localhost/api/dugnad/tasks");

beforeEach(() => {
    vi.clearAllMocks();
});

describe("requireDugnadMember", () => {
    it("returns 401 when not authenticated", async () => {
        vi.mocked(getAuthenticatedRouteClient).mockResolvedValue(null);

        const result = await requireDugnadMember(req);

        expect(result.ok).toBe(false);
        if (!result.ok) {
            expect(result.response.status).toBe(401);
            const body = await result.response.json();
            expect(body.error).toBe("not_authenticated");
        }
    });
});

describe("requireDugnadAdmin", () => {
    it("returns 403 when member is not admin", async () => {
        vi.mocked(getAuthenticatedRouteClient).mockResolvedValue(mockRouteClient as never);
        vi.mocked(resolveCurrentMember).mockResolvedValue({
            ok: true,
            context: { ...mockMemberContext, isAdmin: false },
        });

        const result = await requireDugnadAdmin(req);

        expect(result.ok).toBe(false);
        if (!result.ok) {
            expect(result.response.status).toBe(403);
            const body = await result.response.json();
            expect(body.error).toBe("admin_required");
        }
    });
});

describe("resolveDugnadAdminTask", () => {
    it("returns 400 for invalid task id", async () => {
        vi.mocked(getAuthenticatedRouteClient).mockResolvedValue(mockRouteClient as never);
        vi.mocked(resolveCurrentMember).mockResolvedValue({
            ok: true,
            context: { ...mockMemberContext, isAdmin: true },
        });

        const result = await resolveDugnadAdminTask(req, "abc");

        expect(result.ok).toBe(false);
        if (!result.ok) {
            expect(result.response.status).toBe(400);
            const body = await result.response.json();
            expect(body.error).toBe("invalid_task_id");
        }
    });
});

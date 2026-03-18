import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextResponse } from "next/server";

const mockApplyCookies = vi.fn((resp) => resp);
const mockRpc = vi.fn();

vi.mock("@/lib/dugnad/route-auth", () => ({
    resolveDugnadAdminTask: vi.fn(),
    buildDugnadJson: vi.fn(
        (_req: Request, apply: typeof mockApplyCookies, body: unknown, init?: ResponseInit) =>
            apply(NextResponse.json(body, init)),
    ),
}));

const { resolveDugnadAdminTask } = await import("@/lib/dugnad/route-auth");
const { POST } = await import("@/app/api/dugnad/tasks/[taskId]/completion/route");

const makeReq = (body: unknown) =>
    new Request("http://localhost/api/dugnad/tasks/1/completion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });

const ctx = { params: Promise.resolve({ taskId: "1" }) };

const mockAdminTask = {
    ok: true as const,
    currentMember: { memberId: "1234567", memberName: "Ola", clubId: 99, isAdmin: true },
    routeClient: {
        authUserId: "user-123",
        supabase: { rpc: mockRpc },
        applyCookies: mockApplyCookies,
    },
    taskId: 1,
};

beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(resolveDugnadAdminTask).mockResolvedValue(mockAdminTask as never);
});

describe("POST /api/dugnad/tasks/[taskId]/completion", () => {
    it("rejects non-boolean completed", async () => {
        const res = await POST(makeReq({ completed: "yes" }), ctx);

        expect(res.status).toBe(400);
        const body = await res.json();
        expect(body.error).toBe("invalid_completion_state");
    });

    it("completes task via RPC", async () => {
        mockRpc.mockResolvedValue({ error: null });

        const res = await POST(makeReq({ completed: true }), ctx);

        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body.status).toBe("completed");
        expect(mockRpc).toHaveBeenCalledWith("set_dugnad_task_completion", {
            target_task_id: 1,
            target_completed: true,
        });
    });
});

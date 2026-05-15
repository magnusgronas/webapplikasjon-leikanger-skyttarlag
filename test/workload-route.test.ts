import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextResponse } from "next/server";

const mockApplyCookies = vi.fn((resp: NextResponse) => resp);

const mockAdminMember = {
    memberId: "1001",
    memberName: "Admin",
    clubId: 12,
    isAdmin: true,
};

const mockTasks = [
    { id: 1, workload: 5 },
    { id: 2, workload: 10 },
];

const mockRegistrations = [
    { member_id: "m1", volunteer_task_id: 1 },
    { member_id: "m1", volunteer_task_id: 2 },
    { member_id: "m2", volunteer_task_id: 2 },
];

const mockMembers = [
    { id: "m1", name: "Ola" },
    { id: "m2", name: "Kari" },
];

type MockQueryResult<T> = {
    data: T | null;
    error: { message: string } | null;
};
const mockTasksResult: MockQueryResult<typeof mockTasks> = {
    data: mockTasks,
    error: null,
};
const mockRegistrationsResult: MockQueryResult<typeof mockRegistrations> = {
    data: mockRegistrations,
    error: null,
};
const mockMembersResult: MockQueryResult<typeof mockMembers> = {
    data: mockMembers,
    error: null,
};

const createTasksThenable = (result: MockQueryResult<typeof mockTasks>) => ({
    gte: vi.fn().mockResolvedValue(result),
    then(
        onFulfilled: (value: MockQueryResult<typeof mockTasks>) => void,
        onRejected?: (reason: unknown) => void,
    ) {
        return Promise.resolve(result).then(onFulfilled, onRejected);
    },
});

const mockVolunteerTaskIn = vi.fn();
const mockMemberSelectIn = vi.fn();

const buildDefaultRouteFrom = () =>
    vi.fn((table: string) => {
        if (table === "volunteer_task") {
            return {
                select: vi.fn().mockReturnValue({
                    eq: vi.fn().mockReturnValue(createTasksThenable(mockTasksResult)),
                }),
            };
        }
        if (table === "member_volunteer_task") {
            return {
                select: vi.fn().mockReturnValue({
                    in: mockVolunteerTaskIn,
                }),
            };
        }
        throw new Error(`Unexpected table: ${table}`);
    });

const mockRouteSupabase = {
    from: buildDefaultRouteFrom(),
};

const mockRouteClient = {
    authUserId: "admin-user",
    supabase: mockRouteSupabase,
    applyCookies: mockApplyCookies,
};

vi.mock("@/lib/dugnad/route-auth", () => ({
    requireDugnadAdmin: vi.fn(),
    buildDugnadJson: vi.fn(
        (_req: Request, apply: typeof mockApplyCookies, body: unknown, init?: ResponseInit) =>
            apply(NextResponse.json(body, init)),
    ),
}));

vi.mock("@/lib/supabase/admin", () => ({
    createAdminClient: vi.fn(() => ({
        from: vi.fn(() => ({
            select: vi.fn().mockReturnValue({
                in: mockMemberSelectIn,
            }),
        })),
    })),
}));

const { requireDugnadAdmin } = await import("@/lib/dugnad/route-auth");
const { GET } = await import("@/app/api/dugnad/admin/workload/route");

const makeReq = (search = "") => new Request(`http://localhost/api/dugnad/admin/workload${search}`);

const mockAdminGuardOk = () => {
    vi.mocked(requireDugnadAdmin).mockResolvedValue({
        ok: true,
        currentMember: mockAdminMember,
        routeClient: mockRouteClient as never,
    });
};

beforeEach(() => {
    vi.clearAllMocks();
    mockRouteSupabase.from = buildDefaultRouteFrom();
    mockVolunteerTaskIn.mockResolvedValue(mockRegistrationsResult);
    mockMemberSelectIn.mockResolvedValue(mockMembersResult);
});

describe("GET /api/dugnad/admin/workload", () => {
    it("returns 403 when caller is not admin", async () => {
        vi.mocked(requireDugnadAdmin).mockResolvedValue({
            ok: false,
            response: NextResponse.json({ error: "admin_required" }, { status: 403 }),
        });

        const res = await GET(makeReq());

        expect(res.status).toBe(403);
        const body = await res.json();
        expect(body.error).toBe("admin_required");
    });

    it("returns 400 for invalid from query param", async () => {
        mockAdminGuardOk();

        const res = await GET(makeReq("?from=not-a-date"));

        expect(res.status).toBe(400);
        const body = await res.json();
        expect(body.error).toBe("invalid_from");
    });

    it("returns empty rows when there are no tasks", async () => {
        mockAdminGuardOk();
        const emptyTasks: MockQueryResult<typeof mockTasks> = { data: [], error: null };
        mockRouteSupabase.from = vi.fn((table: string) => {
            if (table === "volunteer_task") {
                return {
                    select: vi.fn().mockReturnValue({
                        eq: vi.fn().mockReturnValue(createTasksThenable(emptyTasks)),
                    }),
                };
            }
            throw new Error(`Unexpected table: ${table}`);
        });

        const res = await GET(makeReq());

        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body.rows).toEqual([]);
        expect(mockVolunteerTaskIn).not.toHaveBeenCalled();
    });

    it("returns workload rows sorted by workload descending", async () => {
        mockAdminGuardOk();

        const res = await GET(makeReq("?from=2026-01-01"));

        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body.rows).toEqual([
            { memberId: "m1", memberName: "Ola", workload: 15, registrationCount: 2 },
            { memberId: "m2", memberName: "Kari", workload: 10, registrationCount: 1 },
        ]);
    });

    it("returns 500 when tasks fetch fails", async () => {
        mockAdminGuardOk();
        const failedTasks: MockQueryResult<typeof mockTasks> = {
            data: null,
            error: { message: "db" },
        };
        mockRouteSupabase.from = vi.fn((table: string) => {
            if (table === "volunteer_task") {
                return {
                    select: vi.fn().mockReturnValue({
                        eq: vi.fn().mockReturnValue(createTasksThenable(failedTasks)),
                    }),
                };
            }
            throw new Error(`Unexpected table: ${table}`);
        });

        const res = await GET(makeReq());

        expect(res.status).toBe(500);
        const body = await res.json();
        expect(body.error).toBe("tasks_fetch_failed");
    });

    it("returns 500 when registration fetch fails", async () => {
        mockAdminGuardOk();
        mockVolunteerTaskIn.mockResolvedValue({ data: null, error: { message: "db" } });

        const res = await GET(makeReq());

        expect(res.status).toBe(500);
        const body = await res.json();
        expect(body.error).toBe("registration_fetch_failed");
    });

    it("returns 500 when members fetch fails", async () => {
        mockAdminGuardOk();
        mockMemberSelectIn.mockResolvedValue({ data: null, error: { message: "db" } });

        const res = await GET(makeReq());

        expect(res.status).toBe(500);
        const body = await res.json();
        expect(body.error).toBe("members_fetch_failed");
    });
});

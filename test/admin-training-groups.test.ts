import { describe, it, expect, vi, beforeEach } from "vitest";

const createMockQueryBuilder = () => {
    const builder = {
        from: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        lt: vi.fn().mockReturnThis(),
        gt: vi.fn().mockReturnThis(),
        lte: vi.fn().mockReturnThis(),
        gte: vi.fn().mockReturnThis(),
        insert: vi.fn().mockReturnThis(),
        update: vi.fn().mockReturnThis(),
        delete: vi.fn().mockReturnThis(),
        single: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockReturnThis(),
        then: vi.fn((resolve) => resolve({ data: null, error: null })),
    };
    return builder;
};

const mockSupabaseClient = createMockQueryBuilder();

vi.mock("@supabase/supabase-js", () => ({
    createClient: vi.fn(() => mockSupabaseClient),
}));

vi.mock("@/lib/supabase/admin", () => ({
    createAdminClient: vi.fn(() => mockSupabaseClient),
}));

vi.mock("@/lib/dugnad/route-auth", () => ({
    requireDugnadAdmin: vi.fn(),
}));

vi.mock("@/lib/auth/route-session", () => ({
    buildAuthenticatedJson: vi.fn((req, apply, body, init) => Response.json(body, init)),
}));

const { POST: createGroup } = await import("@/app/api/admin/treningsgruppe/route");
const { POST: addSchedule } = await import("@/app/api/admin/treningsgruppe/[id]/treningstid/route");
const { requireDugnadAdmin } = await import("@/lib/dugnad/route-auth");

import type { AuthenticatedRouteClient } from "@/lib/auth/route-session";
import type { CurrentMemberContext } from "@/lib/dugnad/current-member";
import type { DugnadGuardResult } from "@/lib/dugnad/route-auth";

describe("Admin Training Groups", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockSupabaseClient.then.mockImplementation((resolve) =>
            resolve({ data: null, error: null }),
        );
    });

    describe("POST /api/admin/treningsgruppe (Create)", () => {
        it("creates a new training group", async () => {
            const mockGuard = {
                ok: true as const,
                currentMember: {
                    memberId: "member-1",
                    memberName: "Test Member",
                    clubId: 10613,
                    isAdmin: true,
                },
                routeClient: {
                    authUserId: "user-1",
                    supabase: mockSupabaseClient as unknown as AuthenticatedRouteClient["supabase"],
                    applyCookies: (r: Response) => r,
                },
            };
            vi.mocked(requireDugnadAdmin).mockResolvedValue(
                mockGuard as unknown as DugnadGuardResult<CurrentMemberContext>,
            );

            mockSupabaseClient.then.mockImplementationOnce((resolve) =>
                resolve({ data: { id: "group-1", name: "Junior" }, error: null }),
            );

            const req = new Request("http://localhost/api/admin/treningsgruppe", {
                method: "POST",
                body: JSON.stringify({ name: "Junior", description: "For juniorer" }),
            });

            const res = await createGroup(req);
            expect(res.status).toBe(200);
            const body = await res.json();
            expect(body.group.name).toBe("Junior");
        });
    });

    describe("POST /api/admin/treningsgruppe/[id]/treningstid (Add Schedule)", () => {
        const scheduleData = {
            lane_id: 1,
            day_of_week: 1,
            start_time: "18:00:00",
            end_time: "20:00:00",
            target_start: 1,
            target_end: 5,
        };

        it("returns 409 when schedule overlaps with another group", async () => {
            const mockGuard = {
                ok: true as const,
                currentMember: {
                    memberId: "member-1",
                    memberName: "Test Member",
                    clubId: 10613,
                    isAdmin: true,
                },
                routeClient: {
                    authUserId: "user-1",
                    supabase: mockSupabaseClient as unknown as AuthenticatedRouteClient["supabase"],
                    applyCookies: (r: Response) => r,
                },
            };
            vi.mocked(requireDugnadAdmin).mockResolvedValue(
                mockGuard as unknown as DugnadGuardResult<CurrentMemberContext>,
            );

            mockSupabaseClient.then.mockImplementationOnce((resolve) =>
                resolve({
                    data: [{ id: "other-schedule", training_group: { name: "Senior" } }],
                    error: null,
                }),
            );

            const req = new Request("http://localhost/api/admin/treningsgruppe/123/treningstid", {
                method: "POST",
                body: JSON.stringify(scheduleData),
            });

            const res = await addSchedule(req, { params: Promise.resolve({ id: "123" }) });
            expect(res.status).toBe(409);
            const body = await res.json();
            expect(body.error).toContain("Overlapper med eksisterende treningstid for Senior");
        });

        it("adds schedule when no overlap", async () => {
            const mockGuard = {
                ok: true as const,
                currentMember: {
                    memberId: "member-1",
                    memberName: "Test Member",
                    clubId: 10613,
                    isAdmin: true,
                },
                routeClient: {
                    authUserId: "user-1",
                    supabase: mockSupabaseClient as unknown as AuthenticatedRouteClient["supabase"],
                    applyCookies: (r: Response) => r,
                },
            };
            vi.mocked(requireDugnadAdmin).mockResolvedValue(
                mockGuard as unknown as DugnadGuardResult<CurrentMemberContext>,
            );

            mockSupabaseClient.then.mockImplementationOnce((resolve) =>
                resolve({ data: [], error: null }),
            );
            mockSupabaseClient.then.mockImplementationOnce((resolve) =>
                resolve({ data: { id: "new-schedule", ...scheduleData }, error: null }),
            );

            const req = new Request("http://localhost/api/admin/treningsgruppe/123/treningstid", {
                method: "POST",
                body: JSON.stringify(scheduleData),
            });

            const res = await addSchedule(req, { params: Promise.resolve({ id: "123" }) });
            expect(res.status).toBe(200);
            const body = await res.json();
            expect(body.schedule.id).toBe("new-schedule");
        });
    });
});

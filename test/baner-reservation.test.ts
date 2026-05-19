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

vi.mock("@/lib/auth/route-session", () => ({
    getAuthenticatedRouteClient: vi.fn(),
}));

vi.mock("@/lib/auth/identity", () => ({
    getAuthIdentity: vi.fn(),
}));

process.env.NEXT_PUBLIC_SUPABASE_URL = "http://localhost:54321";
process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-key";

const { POST, PATCH, DELETE } = await import("@/app/api/baner/reserver/route");
const { getAuthenticatedRouteClient } = await import("@/lib/auth/route-session");
const { getAuthIdentity } = await import("@/lib/auth/identity");

import type { AuthenticatedRouteClient } from "@/lib/auth/route-session";
import type { AuthIdentityRecord } from "@/lib/auth/identity";

describe("POST /api/baner/reserver", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockSupabaseClient.then.mockImplementation((resolve) =>
            resolve({ data: null, error: null }),
        );
    });

    const validBody = {
        lane_id: "lane-1",
        date: "2026-06-01",
        target_number: 1,
        start_time: "10:00:00",
        end_time: "11:00:00",
        member_id: "member-1",
    };

    it("returns 401 when not authenticated", async () => {
        vi.mocked(getAuthenticatedRouteClient).mockResolvedValue(null);

        const req = new Request("http://localhost/api/baner/reserver", {
            method: "POST",
            body: JSON.stringify(validBody),
        });

        const res = await POST(req);
        expect(res.status).toBe(401);
    });

    it("returns 409 when there is an overlapping reservation", async () => {
        vi.mocked(getAuthenticatedRouteClient).mockResolvedValue({
            authUserId: "user-1",
            supabase: mockSupabaseClient as unknown as AuthenticatedRouteClient["supabase"],
            applyCookies: (r: Response) => r,
        } as unknown as AuthenticatedRouteClient);

        mockSupabaseClient.then.mockImplementationOnce((resolve) =>
            resolve({ data: [{ id: "existing-1" }], error: null }),
        );

        const req = new Request("http://localhost/api/baner/reserver", {
            method: "POST",
            body: JSON.stringify(validBody),
        });

        const res = await POST(req);
        expect(res.status).toBe(409);
        const body = await res.json();
        expect(body.error).toContain("allerede booket");
    });

    it("returns 409 when there is a training group priority overlap", async () => {
        vi.mocked(getAuthenticatedRouteClient).mockResolvedValue({
            authUserId: "user-1",
            supabase: mockSupabaseClient as unknown as AuthenticatedRouteClient["supabase"],
            applyCookies: (r: Response) => r,
        } as unknown as AuthenticatedRouteClient);

        mockSupabaseClient.then.mockImplementationOnce((resolve) =>
            resolve({ data: [], error: null }),
        );
        mockSupabaseClient.then.mockImplementationOnce((resolve) =>
            resolve({ data: [{ id: "group-1" }], error: null }),
        );

        const req = new Request("http://localhost/api/baner/reserver", {
            method: "POST",
            body: JSON.stringify(validBody),
        });

        const res = await POST(req);
        expect(res.status).toBe(409);
        const body = await res.json();
        expect(body.error).toContain("reservert for en treningsgruppe");
    });

    it("allows reservation on a different day than the training group schedule", async () => {
        vi.mocked(getAuthenticatedRouteClient).mockResolvedValue({
            authUserId: "user-1",
            supabase: mockSupabaseClient as unknown as AuthenticatedRouteClient["supabase"],
            applyCookies: (r: Response) => r,
        } as unknown as AuthenticatedRouteClient);

        // 1. reservation overlap check -> empty
        mockSupabaseClient.then.mockImplementationOnce((resolve) =>
            resolve({ data: [], error: null }),
        );
        // 2. priority overlap check (for a different day/time) -> empty
        mockSupabaseClient.then.mockImplementationOnce((resolve) =>
            resolve({ data: [], error: null }),
        );
        // 3. insert -> success
        mockSupabaseClient.then.mockImplementationOnce((resolve) =>
            resolve({ data: { id: "new-booking" }, error: null }),
        );

        const req = new Request("http://localhost/api/baner/reserver", {
            method: "POST",
            body: JSON.stringify({
                ...validBody,
                date: "2026-06-02", // Tuesday, assume group is on Monday
            }),
        });

        const res = await POST(req);
        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body.success).toBe(true);
    });

    it("returns 200 and success when booking is created", async () => {
        vi.mocked(getAuthenticatedRouteClient).mockResolvedValue({
            authUserId: "user-1",
            supabase: mockSupabaseClient as unknown as AuthenticatedRouteClient["supabase"],
            applyCookies: (r: Response) => r,
        } as unknown as AuthenticatedRouteClient);

        mockSupabaseClient.then.mockImplementationOnce((resolve) =>
            resolve({ data: [], error: null }),
        );
        mockSupabaseClient.then.mockImplementationOnce((resolve) =>
            resolve({ data: [], error: null }),
        );
        mockSupabaseClient.then.mockImplementationOnce((resolve) =>
            resolve({ data: { id: "new-booking" }, error: null }),
        );

        const req = new Request("http://localhost/api/baner/reserver", {
            method: "POST",
            body: JSON.stringify(validBody),
        });

        const res = await POST(req);
        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body.success).toBe(true);
        expect(body.booking.id).toBe("new-booking");
    });
});

describe("PATCH /api/baner/reserver", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockSupabaseClient.then.mockImplementation((resolve) =>
            resolve({ data: null, error: null }),
        );
    });

    it("returns 403 when user is not owner or admin", async () => {
        const mockRouteSupabase = createMockQueryBuilder();
        vi.mocked(getAuthenticatedRouteClient).mockResolvedValue({
            authUserId: "user-1",
            supabase: mockRouteSupabase as unknown as AuthenticatedRouteClient["supabase"],
            applyCookies: (r: Response) => r,
        } as unknown as AuthenticatedRouteClient);

        mockRouteSupabase.then.mockImplementationOnce((resolve) =>
            resolve({ data: { is_admin: false }, error: null }),
        );

        vi.mocked(getAuthIdentity).mockResolvedValue({
            member_id: "member-1",
            auth_user_id: "user-1",
            email: "test@example.com",
        } as AuthIdentityRecord);

        mockSupabaseClient.then.mockImplementationOnce((resolve) =>
            resolve({ data: { id: "res-123", member_id: "member-2" }, error: null }),
        );

        const req = new Request("http://localhost/api/baner/reserver", {
            method: "PATCH",
            body: JSON.stringify({ id: "res-123", target_number: 5 }),
        });

        const res = await PATCH(req);
        expect(res.status).toBe(403);
    });

    it("returns 200 and updated booking on success", async () => {
        const mockRouteSupabase = createMockQueryBuilder();
        vi.mocked(getAuthenticatedRouteClient).mockResolvedValue({
            authUserId: "user-1",
            supabase: mockRouteSupabase as unknown as AuthenticatedRouteClient["supabase"],
            applyCookies: (r: Response) => r,
        } as unknown as AuthenticatedRouteClient);

        mockRouteSupabase.then.mockImplementationOnce((resolve) =>
            resolve({ data: { is_admin: false }, error: null }),
        );
        vi.mocked(getAuthIdentity).mockResolvedValue({
            member_id: "member-1",
            auth_user_id: "user-1",
            email: "test@example.com",
        } as AuthIdentityRecord);

        mockSupabaseClient.then.mockImplementationOnce((resolve) =>
            resolve({ data: { id: "res-123", member_id: "member-1" }, error: null }),
        );
        mockSupabaseClient.then.mockImplementationOnce((resolve) =>
            resolve({ data: { id: "res-123", target_number: 5 }, error: null }),
        );

        const req = new Request("http://localhost/api/baner/reserver", {
            method: "PATCH",
            body: JSON.stringify({ id: "res-123", target_number: 5 }),
        });

        const res = await PATCH(req);
        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body.success).toBe(true);
        expect(body.booking.target_number).toBe(5);
    });
});

describe("DELETE /api/baner/reserver", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockSupabaseClient.then.mockImplementation((resolve) =>
            resolve({ data: null, error: null }),
        );
    });

    it("returns 403 when user is not admin", async () => {
        const mockRouteSupabase = createMockQueryBuilder();
        vi.mocked(getAuthenticatedRouteClient).mockResolvedValue({
            authUserId: "user-1",
            supabase: mockRouteSupabase as unknown as AuthenticatedRouteClient["supabase"],
            applyCookies: (r: Response) => r,
        } as unknown as AuthenticatedRouteClient);

        mockRouteSupabase.then.mockImplementationOnce((resolve) =>
            resolve({ data: { is_admin: false }, error: null }),
        );

        vi.mocked(getAuthIdentity).mockResolvedValue({
            member_id: "member-1",
            auth_user_id: "user-1",
            email: "test@example.com",
        } as AuthIdentityRecord);

        const req = new Request("http://localhost/api/baner/reserver?id=res-123", {
            method: "DELETE",
        });

        const res = await DELETE(req);
        expect(res.status).toBe(403);
    });

    it("returns 200 on successful deletion by admin", async () => {
        const mockRouteSupabase = createMockQueryBuilder();
        vi.mocked(getAuthenticatedRouteClient).mockResolvedValue({
            authUserId: "user-1",
            supabase: mockRouteSupabase as unknown as AuthenticatedRouteClient["supabase"],
            applyCookies: (r: Response) => r,
        } as unknown as AuthenticatedRouteClient);

        mockRouteSupabase.then.mockImplementationOnce((resolve) =>
            resolve({ data: { is_admin: true }, error: null }),
        );
        vi.mocked(getAuthIdentity).mockResolvedValue({
            member_id: "admin-1",
            auth_user_id: "admin-1",
            email: "admin@example.com",
        } as AuthIdentityRecord);

        mockRouteSupabase.then.mockImplementationOnce((resolve) => resolve({ error: null }));

        const req = new Request("http://localhost/api/baner/reserver?id=res-123", {
            method: "DELETE",
        });

        const res = await DELETE(req);
        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body.success).toBe(true);
    });
});

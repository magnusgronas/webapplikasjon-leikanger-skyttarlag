import { describe, it, expect, vi, beforeEach } from "vitest";

const createMockQueryBuilder = () => {
    const builder = {
        from: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockReturnThis(),
        then: vi.fn((resolve) => resolve({ data: null, error: null })),
    };
    return builder;
};

const mockSupabaseClient = createMockQueryBuilder();

vi.mock("@supabase/supabase-js", () => ({
    createClient: vi.fn(() => mockSupabaseClient),
}));

process.env.NEXT_PUBLIC_SUPABASE_URL = "http://localhost:54321";
process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-key";

const { GET } = await import("@/app/api/baner/[id]/availability/route");

describe("GET /api/baner/[id]/availability", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("returns 400 when date is missing", async () => {
        const req = new Request("http://localhost/api/baner/lane-1/availability");
        const res = await GET(req, { params: Promise.resolve({ id: "test" }) });
        expect(res.status).toBe(400);
    });

    it("returns combined bookings and target count on success", async () => {
        const req = new Request("http://localhost/api/baner/lane-1/availability?date=2026-06-01");

        mockSupabaseClient.then.mockImplementationOnce((resolve) =>
            resolve({ data: { num_targets: 10 }, error: null }),
        );
        mockSupabaseClient.then.mockImplementationOnce((resolve) =>
            resolve({
                data: [{ target_number: 1, start_time: "10:00:00", end_time: "11:00:00" }],
                error: null,
            }),
        );
        mockSupabaseClient.then.mockImplementationOnce((resolve) =>
            resolve({
                data: [
                    {
                        start_time: "18:00:00",
                        end_time: "20:00:00",
                        target_start: 5,
                        target_end: 6,
                    },
                ],
                error: null,
            }),
        );

        const res = await GET(req, { params: Promise.resolve({ id: "lane-1" }) });
        expect(res.status).toBe(200);

        const body = await res.json();
        expect(body.num_targets).toBe(10);
        expect(body.bookings).toHaveLength(3);
        expect(body.bookings).toContainEqual(expect.objectContaining({ target_number: 5 }));
        expect(body.bookings).toContainEqual(expect.objectContaining({ target_number: 6 }));
    });

    it("returns 500 on database error", async () => {
        const req = new Request("http://localhost/api/baner/lane-1/availability?date=2026-06-01");

        mockSupabaseClient.then.mockImplementationOnce((resolve) =>
            resolve({ data: null, error: { message: "Error" } }),
        );

        const res = await GET(req, { params: Promise.resolve({ id: "lane-1" }) });
        expect(res.status).toBe(500);
    });
});

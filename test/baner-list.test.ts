import { describe, it, expect, vi, beforeEach } from "vitest";

const mockSupabaseClient = {
    from: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    then: vi.fn((resolve) => resolve({ data: [], error: null })),
};

vi.mock("@supabase/supabase-js", () => ({
    createClient: vi.fn(() => mockSupabaseClient),
}));

process.env.NEXT_PUBLIC_SUPABASE_URL = "http://localhost:54321";
process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-key";

const { GET } = await import("@/app/api/baner/route");

describe("GET /api/baner", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("returns list of lanes on success", async () => {
        const mockLanes = [
            { id: "1", name: "Bane 1", distance: 100 },
            { id: "2", name: "Bane 2", distance: 200 },
        ];
        mockSupabaseClient.then.mockImplementationOnce((resolve) =>
            resolve({ data: mockLanes, error: null }),
        );

        const res = await GET();
        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body).toHaveLength(2);
        expect(body[0].name).toBe("Bane 1");
    });

    it("returns 500 on database error", async () => {
        mockSupabaseClient.then.mockImplementationOnce((resolve) =>
            resolve({
                data: null,
                error: { message: "DB Error" },
            }),
        );


        const res = await GET();
        expect(res.status).toBe(500);
        const body = await res.json();
        expect(body.error).toBe("Kunne ikke hente baner");
    });

});

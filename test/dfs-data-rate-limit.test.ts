import { describe, it, expect, vi, beforeEach } from "vitest";

const dfsMock = vi.fn();

vi.mock("@/lib/dfs/client", () => ({
    dfs: dfsMock,
}));

vi.mock("@/lib/auth/route-session", () => ({
    getAuthenticatedRouteClient: vi.fn(async () => ({
        authUserId: "user-1",
        supabase: {},
        applyCookies: (resp: Response) => resp,
    })),
    buildAuthenticatedJson: vi.fn(),
}));

vi.mock("@/lib/dfs/route-cookies", () => ({
    getDfsCookiesForRoute: vi.fn(async () => ({ cookies: "x", refreshFor: undefined })),
    hasCookies: vi.fn(() => true),
}));

vi.mock("@/lib/supabase/route", () => ({
    createRouteClient: vi.fn(() => ({ supabase: {}, applyCookies: (resp: Response) => resp })),
}));

const { fetchDfsJson } = await import("@/lib/dfs/route-calendar");
const { resetDfsDataBucket } = await import("@/lib/security/rate-limit-config");

const buildRequest = (ip: string) =>
    new Request("http://localhost/api/events", {
        headers: { "x-forwarded-for": ip },
    });

const DFS_DATA_CAPACITY = 30;

beforeEach(() => {
    vi.clearAllMocks();
    resetDfsDataBucket();

    dfsMock.mockImplementation(
        async () =>
            new Response(JSON.stringify({ ok: true }), {
                status: 200,
                headers: { "content-type": "application/json" },
            }),
    );
});

describe("calendar DFS path rate limit", () => {
    it("blocks the calendar fetch and stops calling DFS once the bucket is drained", async () => {
        const ip = "203.0.113.30";

        for (let attempt = 0; attempt < DFS_DATA_CAPACITY; attempt += 1) {
            const result = await fetchDfsJson(buildRequest(ip), "/api/calendar");
            expect(result.ok).toBe(true);
        }

        const callsBefore = dfsMock.mock.calls.length;
        const blocked = await fetchDfsJson(buildRequest(ip), "/api/calendar");

        expect(blocked.ok).toBe(false);
        if (!blocked.ok) {
            expect(blocked.response.status).toBe(429);
        }
        expect(dfsMock.mock.calls.length).toBe(callsBefore);
    });
});

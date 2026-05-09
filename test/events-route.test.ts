import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextResponse } from "next/server";

const mockApplyCookies = vi.fn((resp) => resp);

vi.mock("@/lib/dfs/route-calendar", () => ({
    fetchDfsJson: vi.fn(),
}));

vi.mock("@/lib/auth/route-session", () => ({
    buildAuthenticatedJson: vi.fn(
        (_req: Request, apply: typeof mockApplyCookies, body: unknown, init?: ResponseInit) =>
            apply(NextResponse.json(body, init)),
    ),
}));

const { fetchDfsJson } = await import("@/lib/dfs/route-calendar");
const { GET } = await import("@/app/api/events/route");

const buildRawEvent = () => ({
    eventId: 1001,
    eventArrType: "Bane",
    name: "Vårstevne",
    startTime: "2026-06-01T10:00:00Z",
    endTime: "2026-06-01T16:00:00Z",
    organizer: "Leikanger Skytterlag",
    organizerUrl: "",
    url: null,
    registrationUrl: "https://mittdfs.no/registration?eventId=1001&arrType=BANE",
    registrationFrom: "2026-05-01T00:00:00Z",
    registrationTo: "2026-05-30T23:59:59Z",
    registeredCount: 12,
    currentUserRegistered: false,
    unregister: null,
    unregisterUrl: null,
    mapUrl: "",
    coordinate: { lng: 6.0, lat: 61.18 },
    description: "",
    addToCalendarUrl: "",
    liveLink: null,
});

const dfsResponse = (events: ReturnType<typeof buildRawEvent>[]) => ({
    events: [{ year: "2026", months: [{ month: "06", events }] }],
});

const makeReq = (search: string) => new Request(`http://localhost/api/events?${search}`);

beforeEach(() => {
    vi.clearAllMocks();
});

describe("GET /api/events", () => {
    it("returns 400 when dateFrom is missing", async () => {
        const res = await GET(makeReq("dateTo=2026-06-30"));

        expect(res.status).toBe(400);
        const body = await res.json();
        expect(body.error).toContain("dateFrom and dateTo are required");
        expect(fetchDfsJson).not.toHaveBeenCalled();
    });

    it("returns 400 when dateTo is missing", async () => {
        const res = await GET(makeReq("dateFrom=2026-06-01"));

        expect(res.status).toBe(400);
        expect(fetchDfsJson).not.toHaveBeenCalled();
    });

    it("forwards the upstream error response when DFS is unavailable", async () => {
        const upstream = NextResponse.json({ error: "dfs_unavailable" }, { status: 502 });
        vi.mocked(fetchDfsJson).mockResolvedValue({ ok: false, response: upstream });

        const res = await GET(makeReq("dateFrom=2026-06-01&dateTo=2026-06-30"));

        expect(res.status).toBe(502);
        const body = await res.json();
        expect(body.error).toBe("dfs_unavailable");
    });

    it("returns flattened events on success", async () => {
        vi.mocked(fetchDfsJson).mockResolvedValue({
            ok: true,
            body: dfsResponse([buildRawEvent()]),
            apply: mockApplyCookies,
        });

        const res = await GET(makeReq("dateFrom=2026-06-01&dateTo=2026-06-30"));

        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body.events).toHaveLength(1);
        expect(body.events[0]).toMatchObject({
            eventId: 1001,
            name: "Vårstevne",
            arrType: "BANE",
        });
    });

    it("forwards filter query params verbatim to the DFS calendar fetch", async () => {
        vi.mocked(fetchDfsJson).mockResolvedValue({
            ok: true,
            body: dfsResponse([]),
            apply: mockApplyCookies,
        });

        await GET(
            makeReq(
                "tab=mine&dateFrom=2026-06-01&dateTo=2026-06-30&includeLocalEvents=true&gunRegionId=10&exercise=BANE",
            ),
        );

        const dfsCall = vi.mocked(fetchDfsJson).mock.calls[0]?.[1] ?? "";
        expect(dfsCall).toContain("tab=mine");
        expect(dfsCall).toContain("dateFrom=2026-06-01");
        expect(dfsCall).toContain("dateTo=2026-06-30");
        expect(dfsCall).toContain("includeLocalEvents=true");
        expect(dfsCall).toContain("gunRegionId=10");
        expect(dfsCall).toContain("exercise=BANE");
    });

    it("omits includeLocalEvents from the upstream call when not 'true'", async () => {
        vi.mocked(fetchDfsJson).mockResolvedValue({
            ok: true,
            body: dfsResponse([]),
            apply: mockApplyCookies,
        });

        await GET(makeReq("dateFrom=2026-06-01&dateTo=2026-06-30&includeLocalEvents=false"));

        const dfsCall = vi.mocked(fetchDfsJson).mock.calls[0]?.[1] ?? "";
        expect(dfsCall).not.toContain("includeLocalEvents");
    });

    it("returns an empty events array when the upstream returns a malformed body", async () => {
        vi.mocked(fetchDfsJson).mockResolvedValue({
            ok: true,
            body: { unexpected: "shape" },
            apply: mockApplyCookies,
        });

        const res = await GET(makeReq("dateFrom=2026-06-01&dateTo=2026-06-30"));

        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body.events).toEqual([]);
    });
});

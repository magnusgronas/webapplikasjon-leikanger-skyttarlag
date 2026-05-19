import { describe, it, expect, vi, beforeEach } from "vitest";

const createMockQueryBuilder = () => {
    const builder = {
        from: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        not: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        single: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockReturnThis(),
        delete: vi.fn().mockReturnThis(),
        then: vi.fn((resolve) => resolve({ data: null, error: null })),
    };
    return builder;
};

const mockSupabaseClient = createMockQueryBuilder();

vi.mock("@supabase/supabase-js", () => ({
    createClient: vi.fn(() => mockSupabaseClient),
}));

vi.mock("@/lib/auth/identity", () => ({
    getAuthIdentity: vi.fn(),
}));

vi.mock("@/lib/auth/route-session", () => ({
    getAuthenticatedRouteClient: vi.fn(),
    buildAuthenticatedJson: vi.fn((req, apply, body, init) => Response.json(body, init)),
}));

vi.mock("@/lib/auth/session", () => ({
    applyRollingSession: vi.fn((req, res) => res),
}));

vi.mock("@/lib/supabase/route", () => ({
    createRouteClient: vi.fn(() => ({
        applyCookies: <T extends Response | NextResponse>(r: T) => r,
    })),
}));

vi.mock("@/lib/dfs/client", () => ({
    dfs: vi.fn(),
}));

global.fetch = vi.fn();

const { GET: getProfile } = await import("@/app/api/profile/route");
const { GET: getReservations } = await import("@/app/api/profile/reservasjoner/route");
const { GET: getResults } = await import("@/app/api/profile/resultater/route");
const { GET: getImage } = await import("@/app/api/profile/image/route");
const { getAuthIdentity } = await import("@/lib/auth/identity");
const { getAuthenticatedRouteClient } = await import("@/lib/auth/route-session");
const { dfs: mockDfs } = await import("@/lib/dfs/client");

import type { AuthenticatedRouteClient } from "@/lib/auth/route-session";
import type { AuthIdentityRecord } from "@/lib/auth/identity";
import { NextResponse } from "next/server";

describe("Profile API", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockSupabaseClient.then.mockImplementation((resolve) =>
            resolve({ data: null, error: null }),
        );
    });

    describe("GET /api/profile", () => {
        it("returns formatted profile data on success", async () => {
            const mockAuthSupabase = createMockQueryBuilder();
            vi.mocked(getAuthenticatedRouteClient).mockResolvedValue({
                authUserId: "user-1",
                supabase: mockAuthSupabase as unknown as AuthenticatedRouteClient["supabase"],
                applyCookies: <T extends Response | NextResponse>(r: T) => r as unknown as T,
            } as AuthenticatedRouteClient);

            vi.mocked(getAuthIdentity).mockResolvedValue({
                member_id: "1234567",
                auth_user_id: "user-1",
                email: "ola@nordmann.no",
            } as AuthIdentityRecord);

            mockAuthSupabase.then.mockImplementationOnce((resolve) =>
                resolve({
                    data: {
                        id: "1234567",
                        name: "Ola Nordmann",
                        is_admin: false,
                        klasse: "4",
                        klasse_inne: "V55",
                        member_type: "Senior",
                        dob: "1980-05-15",
                        address: "Veien 1",
                        shooting_club: { name: "Leikanger" },
                    },
                    error: null,
                }),
            );

            mockAuthSupabase.then.mockImplementationOnce((resolve) =>
                resolve({
                    data: [
                        {
                            completed_at: "2026-05-01",
                            volunteer_task: { title: "Dugnad 1", deadline: "2026-05-01" },
                        },
                    ],
                    error: null,
                }),
            );

            const req = new Request("http://localhost/api/profile");
            const res = await getProfile(req);

            expect(res.status).toBe(200);
            const body = await res.json();
            expect(body.name).toBe("Ola Nordmann");
            expect(body.dob).toBe("15.05.1980");
            expect(body.completedDugnadCount).toBe(1);
        });
    });

    describe("GET /api/profile/reservasjoner", () => {
        it("returns combined reservations and group schedules", async () => {
            vi.mocked(getAuthenticatedRouteClient).mockResolvedValue({
                authUserId: "user-1",
                supabase: mockSupabaseClient as unknown as AuthenticatedRouteClient["supabase"],
                applyCookies: <T extends Response | NextResponse>(r: T) => r as unknown as T,
            } as AuthenticatedRouteClient);
            vi.mocked(getAuthIdentity).mockResolvedValue({
                member_id: "1234567",
                auth_user_id: "user-1",
                email: "ola@nordmann.no",
            } as AuthIdentityRecord);

            mockSupabaseClient.then.mockImplementationOnce((resolve) =>
                resolve({
                    data: [{ id: 1, reservation_date: "2026-06-01", lanes: { name: "Bane 1" } }],
                    error: null,
                }),
            );

            mockSupabaseClient.then.mockImplementationOnce((resolve) =>
                resolve({
                    data: [
                        {
                            training_group: {
                                name: "Juniorlaget",
                                training_group_schedule: [
                                    { id: 10, day_of_week: 1, lanes: { name: "Bane 2" } },
                                ],
                            },
                        },
                    ],
                    error: null,
                }),
            );

            const req = new Request("http://localhost/api/profile/reservasjoner");
            const res = await getReservations(req);

            expect(res.status).toBe(200);
            const body = await res.json();
            expect(body.reservations).toHaveLength(1);
            expect(body.groupSchedules).toHaveLength(1);
            expect(body.groupSchedules[0].group_name).toBe("Juniorlaget");
        });
    });

    describe("GET /api/profile/resultater", () => {
        it("fetches results from DFS API", async () => {
            vi.mocked(getAuthenticatedRouteClient).mockResolvedValue({
                authUserId: "user-1",
                supabase: mockSupabaseClient as unknown as AuthenticatedRouteClient["supabase"],
                applyCookies: <T extends Response | NextResponse>(r: T) => r as unknown as T,
            } as AuthenticatedRouteClient);
            vi.mocked(getAuthIdentity).mockResolvedValue({
                member_id: "1234567",
                auth_user_id: "user-1",
                email: "ola@nordmann.no",
            } as AuthIdentityRecord);

            const mockDfsData = [{ CompetitionName: "Stevne 1", TotalValue: "245" }];
            vi.mocked(fetch).mockResolvedValue({
                ok: true,
                json: async () => mockDfsData,
            } as unknown as Response);

            const req = new Request("http://localhost/api/profile/resultater");
            const res = await getResults(req);

            expect(res.status).toBe(200);
            const body = await res.json();
            expect(body).toEqual(mockDfsData);
            expect(fetch).toHaveBeenCalledWith(
                expect.stringContaining("actorId=1234567"),
                expect.any(Object),
            );
        });
    });

    describe("GET /api/profile/image", () => {
        it("returns the image buffer from DFS", async () => {
            vi.mocked(getAuthenticatedRouteClient).mockResolvedValue({
                authUserId: "user-1",
                supabase: mockSupabaseClient as unknown as AuthenticatedRouteClient["supabase"],
                applyCookies: <T extends Response | NextResponse>(r: T) => r as unknown as T,
            } as AuthenticatedRouteClient);
            vi.mocked(getAuthIdentity).mockResolvedValue({
                member_id: "1234567",
                auth_user_id: "user-1",
                email: "ola@nordmann.no",
            } as AuthIdentityRecord);

            const mockBuffer = Buffer.from("fake-image-data");
            vi.mocked(mockDfs).mockResolvedValue({
                ok: true,
                headers: new Headers({ "content-length": mockBuffer.length.toString() }),
                arrayBuffer: async () => new Uint8Array(mockBuffer).buffer,
            } as unknown as Response);

            const req = new Request("http://localhost/api/profile/image");
            const res = await getImage(req);

            expect(res.status).toBe(200);
            expect(res.headers.get("Content-Type")).toBe("image/jpeg");
            const body = await res.arrayBuffer();
            expect(Buffer.from(body).toString()).toBe("fake-image-data");
        });

        it("returns 404 when no image is found", async () => {
            vi.mocked(getAuthenticatedRouteClient).mockResolvedValue({
                authUserId: "user-1",
                supabase: mockSupabaseClient as unknown as AuthenticatedRouteClient["supabase"],
                applyCookies: <T extends Response | NextResponse>(r: T) => r as unknown as T,
            } as AuthenticatedRouteClient);
            vi.mocked(getAuthIdentity).mockResolvedValue({
                member_id: "1234567",
                auth_user_id: "user-1",
                email: "ola@nordmann.no",
            } as AuthIdentityRecord);

            vi.mocked(mockDfs).mockResolvedValue({
                ok: true,
                headers: new Headers({ "content-length": "0" }),
            } as unknown as Response);

            const req = new Request("http://localhost/api/profile/image");
            const res = await getImage(req);

            expect(res.status).toBe(404);
        });
    });
});

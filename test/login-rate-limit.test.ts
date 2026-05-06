import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/dfs/client", () => ({
    dfs: vi.fn(),
    extractSetCookies: vi.fn(() => []),
    forwardCookies: vi.fn(() => ""),
}));

vi.mock("@/lib/auth/session", () => ({
    ensureDeviceId: vi.fn(() => ({ deviceId: "device-1", shouldSet: false })),
    getDeviceId: vi.fn(() => null),
    setDeviceCookie: vi.fn(),
    setSessionCookie: vi.fn(),
}));

vi.mock("@/lib/auth/supabase-auth", () => ({
    signInRouteAuth: vi.fn(async () => null),
    syncLocalAuthFromDfsLogin: vi.fn(async () => false),
    signOutRouteAuth: vi.fn(),
}));

vi.mock("@/lib/auth/identity", () => ({
    upsertAuthIdentity: vi.fn(),
}));

vi.mock("@/lib/auth/member-sync", () => ({
    syncMemberFromDfsSetCookies: vi.fn(),
    syncMemberFromStoredDfsCookies: vi.fn(),
}));

vi.mock("@/lib/dfs/stored-session", () => ({
    applyStoredDfsCookies: vi.fn(),
    deleteStoredDfsSession: vi.fn(),
    getStoredDfsSession: vi.fn(async () => null),
    getStoredTrustedDfsSession: vi.fn(async () => null),
    saveStoredDfsSession: vi.fn(async () => true),
}));

const { handleLoginRequest } = await import("@/lib/auth/dfs-auth-routes");
const { dfs } = await import("@/lib/dfs/client");
const { LOGIN_BUCKET_CAPACITY, LOGIN_IP_BUCKET_CAPACITY, resetLoginBucket } =
    await import("@/lib/security/rate-limit-config");

const buildMalformedRequest = (ip: string) =>
    new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: {
            "content-type": "application/json",
            "x-forwarded-for": ip,
        },
        body: JSON.stringify({ junk: true }),
    });

const PLACEHOLDER_PASSWORD = "x".repeat(8);

const buildLoginRequest = (email: string, ip: string) =>
    new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: {
            "content-type": "application/json",
            "x-forwarded-for": ip,
        },
        body: JSON.stringify({ email, password: PLACEHOLDER_PASSWORD }),
    });

beforeEach(() => {
    vi.clearAllMocks();
    resetLoginBucket();

    vi.mocked(dfs).mockImplementation(
        async () =>
            new Response(JSON.stringify({ status: "WRONG_USERNAME_OR_PASSWORD" }), {
                status: 200,
                headers: { "content-type": "application/json" },
            }),
    );
});

describe("login rate limit", () => {
    it("returns 429 with Retry-After once the per-key bucket is drained", async () => {
        const ip = "203.0.113.10";
        const email = "victim@example.com";

        for (let attempt = 0; attempt < LOGIN_BUCKET_CAPACITY; attempt += 1) {
            const response = await handleLoginRequest(buildLoginRequest(email, ip));
            expect(response.status).toBe(200);
        }

        const blocked = await handleLoginRequest(buildLoginRequest(email, ip));

        expect(blocked.status).toBe(429);
        expect(blocked.headers.get("Retry-After")).toMatch(/^\d+$/);
        const body = await blocked.json();
        expect(body.error).toBe("rate_limited");
    });

    it("includes a status the login client can render as an error message", async () => {
        const ip = "203.0.113.15";
        const email = "victim@example.com";

        for (let attempt = 0; attempt < LOGIN_BUCKET_CAPACITY; attempt += 1) {
            await handleLoginRequest(buildLoginRequest(email, ip));
        }

        const blocked = await handleLoginRequest(buildLoginRequest(email, ip));
        const body = await blocked.json();

        expect(body.status).toBe("RATE_LIMITED");
    });

    it("does not call DFS once the bucket is drained", async () => {
        const ip = "203.0.113.11";
        const email = "victim@example.com";

        for (let attempt = 0; attempt < LOGIN_BUCKET_CAPACITY; attempt += 1) {
            await handleLoginRequest(buildLoginRequest(email, ip));
        }

        const callsBefore = vi.mocked(dfs).mock.calls.length;
        await handleLoginRequest(buildLoginRequest(email, ip));

        expect(vi.mocked(dfs).mock.calls.length).toBe(callsBefore);
    });

    it("isolates the per-email bucket so one victim does not lock out other users", async () => {
        const ip = "203.0.113.12";

        for (let attempt = 0; attempt < LOGIN_BUCKET_CAPACITY; attempt += 1) {
            await handleLoginRequest(buildLoginRequest("victim@example.com", ip));
        }

        const otherUserResponse = await handleLoginRequest(
            buildLoginRequest("other@example.com", ip),
        );

        expect(otherUserResponse.status).toBe(200);
    });

    it("blocks credential stuffing that rotates emails from a single IP", async () => {
        const ip = "203.0.113.13";

        for (let attempt = 0; attempt < LOGIN_IP_BUCKET_CAPACITY; attempt += 1) {
            const response = await handleLoginRequest(
                buildLoginRequest(`user-${attempt}@example.com`, ip),
            );
            expect(response.status).toBe(200);
        }

        const blocked = await handleLoginRequest(buildLoginRequest("next@example.com", ip));
        expect(blocked.status).toBe(429);
    });

    it("charges the IP bucket on malformed bodies so probing cannot bypass the limit", async () => {
        const ip = "203.0.113.14";

        for (let attempt = 0; attempt < LOGIN_IP_BUCKET_CAPACITY; attempt += 1) {
            const response = await handleLoginRequest(buildMalformedRequest(ip));
            expect(response.status).toBe(200);
        }

        const valid = await handleLoginRequest(buildLoginRequest("real@example.com", ip));
        expect(valid.status).toBe(429);
    });

    it("does not couple buckets across IPs for the same email", async () => {
        const email = "shared@example.com";

        for (let attempt = 0; attempt < LOGIN_BUCKET_CAPACITY; attempt += 1) {
            await handleLoginRequest(buildLoginRequest(email, "203.0.113.20"));
        }

        const otherIpResponse = await handleLoginRequest(buildLoginRequest(email, "203.0.113.21"));
        expect(otherIpResponse.status).toBe(200);
    });

    it("returns a Retry-After value within the configured refill window", async () => {
        const ip = "203.0.113.22";
        const email = "victim@example.com";

        for (let attempt = 0; attempt < LOGIN_BUCKET_CAPACITY; attempt += 1) {
            await handleLoginRequest(buildLoginRequest(email, ip));
        }

        const blocked = await handleLoginRequest(buildLoginRequest(email, ip));
        const retryAfter = Number(blocked.headers.get("Retry-After"));

        expect(retryAfter).toBeGreaterThan(0);
        expect(retryAfter).toBeLessThanOrEqual(30);
    });
});

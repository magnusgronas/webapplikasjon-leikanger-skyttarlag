import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { TokenBucket, getClientIp } from "@/lib/security/rate-limit";

describe("TokenBucket", () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-05-06T00:00:00Z"));
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it("allows up to capacity requests then blocks", () => {
        const bucket = new TokenBucket({ capacity: 3, refillIntervalMs: 60_000 });

        expect(bucket.consume("user-a").allowed).toBe(true);
        expect(bucket.consume("user-a").allowed).toBe(true);
        expect(bucket.consume("user-a").allowed).toBe(true);
        expect(bucket.consume("user-a").allowed).toBe(false);
    });

    it("refills exactly one token after refillIntervalMs", () => {
        const bucket = new TokenBucket({ capacity: 2, refillIntervalMs: 30_000 });

        bucket.consume("user-a");
        bucket.consume("user-a");
        expect(bucket.consume("user-a").allowed).toBe(false);

        vi.advanceTimersByTime(30_000);

        expect(bucket.consume("user-a").allowed).toBe(true);
        expect(bucket.consume("user-a").allowed).toBe(false);
    });

    it("does not refill above capacity even after long idle", () => {
        const bucket = new TokenBucket({ capacity: 2, refillIntervalMs: 1_000 });

        bucket.consume("user-a");
        bucket.consume("user-a");

        vi.advanceTimersByTime(60 * 60 * 1_000);

        expect(bucket.consume("user-a").allowed).toBe(true);
        expect(bucket.consume("user-a").allowed).toBe(true);
        expect(bucket.consume("user-a").allowed).toBe(false);
    });

    it("isolates state between keys", () => {
        const bucket = new TokenBucket({ capacity: 1, refillIntervalMs: 60_000 });

        expect(bucket.consume("user-a").allowed).toBe(true);
        expect(bucket.consume("user-a").allowed).toBe(false);

        expect(bucket.consume("user-b").allowed).toBe(true);
    });

    it("returns retryAfterSeconds equal to seconds until next refill when blocked", () => {
        const bucket = new TokenBucket({ capacity: 1, refillIntervalMs: 30_000 });

        bucket.consume("user-a");
        vi.advanceTimersByTime(10_000);

        const result = bucket.consume("user-a");
        expect(result.allowed).toBe(false);
        expect(result.retryAfterSeconds).toBe(20);
    });

    it("evicts least-recently-used entries when maxEntries is exceeded", () => {
        const bucket = new TokenBucket({
            capacity: 1,
            refillIntervalMs: 60_000,
            maxEntries: 2,
        });

        bucket.consume("user-a");
        bucket.consume("user-b");
        bucket.consume("user-c");

        expect(bucket.consume("user-a").allowed).toBe(true);
    });
});

describe("getClientIp", () => {
    it("returns the first IP from x-forwarded-for", () => {
        const req = new Request("http://localhost/api/auth/login", {
            headers: { "x-forwarded-for": "203.0.113.1, 10.0.0.1" },
        });

        expect(getClientIp(req)).toBe("203.0.113.1");
    });

    it("falls back to x-real-ip when x-forwarded-for is absent", () => {
        const req = new Request("http://localhost/api/auth/login", {
            headers: { "x-real-ip": "203.0.113.7" },
        });

        expect(getClientIp(req)).toBe("203.0.113.7");
    });

    it("returns 'unknown' when no IP header is present", () => {
        const req = new Request("http://localhost/api/auth/login");
        expect(getClientIp(req)).toBe("unknown");
    });
});

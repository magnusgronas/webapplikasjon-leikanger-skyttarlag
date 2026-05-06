import { NextResponse } from "next/server";

const UNKNOWN_IP = "unknown";
const DEFAULT_MAX_ENTRIES = 10_000;

interface BucketState {
    tokens: number;
    lastRefillMs: number;
}

interface TokenBucketOptions {
    capacity: number;
    refillIntervalMs: number;
    maxEntries?: number;
}

export interface RateLimitResult {
    allowed: boolean;
    retryAfterSeconds: number;
}

/**
 * Per-key token bucket with in-memory state.
 *
 * State lives in a single `Map` keyed by an arbitrary string. Each entry holds
 * a token count and the last refill timestamp; refills happen lazily on
 * `consume()` so there is no background timer.
 *
 * Limits are enforced per process. On Vercel Fluid Compute multiple instances
 * may run in parallel, so the effective limit is `capacity * instances`. This
 * is acceptable as a first-line defence against credential stuffing and DFS
 * abuse from a single source; distributed enforcement requires a shared store.
 *
 * The map is bounded by `maxEntries` (default 10 000) and evicts the
 * least-recently-used entry when the bound is hit. This caps memory growth
 * from random keys (e.g. spoofed `x-forwarded-for` values).
 */
export class TokenBucket {
    private readonly capacity: number;
    private readonly refillIntervalMs: number;
    private readonly maxEntries: number;
    private readonly state = new Map<string, BucketState>();

    constructor(options: TokenBucketOptions) {
        this.capacity = options.capacity;
        this.refillIntervalMs = options.refillIntervalMs;
        this.maxEntries = options.maxEntries ?? DEFAULT_MAX_ENTRIES;
    }

    /**
     * Attempts to consume one token for the given key.
     *
     * @param key Bucket identity (e.g. `"ip:203.0.113.1"` or `"ip:1.2.3.4|email:foo"`).
     * @returns Whether the request is allowed plus seconds until the next token.
     */
    consume(key: string): RateLimitResult {
        const now = Date.now();
        const existing = this.state.get(key);
        const current = existing ?? { tokens: this.capacity, lastRefillMs: now };

        const elapsedMs = now - current.lastRefillMs;
        const refillCount = Math.floor(elapsedMs / this.refillIntervalMs);
        const refilledTokens = Math.min(this.capacity, current.tokens + refillCount);
        const refilledLastRefillMs =
            refillCount > 0
                ? current.lastRefillMs + refillCount * this.refillIntervalMs
                : current.lastRefillMs;

        if (refilledTokens <= 0) {
            const msUntilNextToken = refilledLastRefillMs + this.refillIntervalMs - now;
            this.touch(key, { tokens: 0, lastRefillMs: refilledLastRefillMs });
            return {
                allowed: false,
                retryAfterSeconds: Math.max(1, Math.ceil(msUntilNextToken / 1_000)),
            };
        }

        this.touch(key, {
            tokens: refilledTokens - 1,
            lastRefillMs: refilledLastRefillMs,
        });

        return { allowed: true, retryAfterSeconds: 0 };
    }

    /** Clears all state. Test-only. */
    reset(): void {
        this.state.clear();
    }

    private touch(key: string, next: BucketState): void {
        if (this.state.has(key)) {
            this.state.delete(key);
        } else if (this.state.size >= this.maxEntries) {
            const oldest = this.state.keys().next().value;
            if (oldest !== undefined) {
                this.state.delete(oldest);
            }
        }
        this.state.set(key, next);
    }
}

/**
 * Builds a `429 Too Many Requests` response with `Retry-After` set.
 *
 * The body carries both `status` and `error`. Auth route clients key off
 * `status` (the legacy DFS-style discriminator), and `status: "RATE_LIMITED"`
 * surfaces a translated message in the existing `AuthError` component.
 *
 * @param result Rate limit result from `TokenBucket.consume`.
 */
export const rateLimitedResponse = (result: RateLimitResult): NextResponse =>
    NextResponse.json(
        {
            status: "RATE_LIMITED",
            error: "rate_limited",
            retryAfter: result.retryAfterSeconds,
        },
        {
            status: 429,
            headers: { "Retry-After": String(result.retryAfterSeconds) },
        },
    );

/**
 * Resolves the client IP from forwarding headers Vercel sets in front of routes.
 *
 * @param req Incoming request.
 * @returns Trimmed client IP, or `"unknown"` when no header is present.
 */
export const getClientIp = (req: Request): string => {
    const forwardedFor = req.headers.get("x-forwarded-for");
    if (forwardedFor) {
        const firstHop = forwardedFor.split(",")[0]?.trim();
        if (firstHop) return firstHop;
    }

    const realIp = req.headers.get("x-real-ip")?.trim();
    if (realIp) return realIp;

    return UNKNOWN_IP;
};

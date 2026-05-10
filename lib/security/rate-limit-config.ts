import { NextResponse } from "next/server";
import { rateLimitedResponse, TokenBucket } from "@/lib/security/rate-limit";

export const LOGIN_BUCKET_CAPACITY = 5;
const LOGIN_BUCKET_REFILL_MS = 30_000;

export const LOGIN_IP_BUCKET_CAPACITY = 20;
const LOGIN_IP_BUCKET_REFILL_MS = 30_000;

const OTP_BUCKET_CAPACITY = 3;
const OTP_BUCKET_REFILL_MS = 5 * 60_000;

export const OTP_IP_BUCKET_CAPACITY = 10;
const OTP_IP_BUCKET_REFILL_MS = 5 * 60_000;

const DFS_DATA_BUCKET_CAPACITY = 30;
const DFS_DATA_BUCKET_REFILL_MS = 1_000;

const loginPerEmail = new TokenBucket({
    capacity: LOGIN_BUCKET_CAPACITY,
    refillIntervalMs: LOGIN_BUCKET_REFILL_MS,
});

const loginPerIp = new TokenBucket({
    capacity: LOGIN_IP_BUCKET_CAPACITY,
    refillIntervalMs: LOGIN_IP_BUCKET_REFILL_MS,
});

const otpPerKey = new TokenBucket({
    capacity: OTP_BUCKET_CAPACITY,
    refillIntervalMs: OTP_BUCKET_REFILL_MS,
});

const otpPerIp = new TokenBucket({
    capacity: OTP_IP_BUCKET_CAPACITY,
    refillIntervalMs: OTP_IP_BUCKET_REFILL_MS,
});

const dfsDataPerKey = new TokenBucket({
    capacity: DFS_DATA_BUCKET_CAPACITY,
    refillIntervalMs: DFS_DATA_BUCKET_REFILL_MS,
});

/**
 * Buckets exposed for the login routes.
 *
 * `perEmail` blocks brute force against one account from one IP. `perIp`
 * catches credential stuffing that rotates emails from one source.
 */
export const loginBuckets = {
    perEmail: loginPerEmail,
    perIp: loginPerIp,
};

/**
 * Builds the OTP bucket key from a request IP and a raw email value.
 *
 * Centralised so OTP and forgot routes share one canonical key shape and a
 * future change (e.g. dropping the email component) only happens in one place.
 *
 * @param ip Client IP from the request.
 * @param rawEmail Raw email string from the request body, possibly empty or unnormalised.
 */
export const otpBucketKey = (ip: string, rawEmail: string | undefined): string =>
    `ip:${ip}|email:${(rawEmail ?? "").trim().toLowerCase()}`;

/**
 * Charges the OTP IP bucket and the per-email bucket in order.
 *
 * @param ip Client IP from the request.
 * @param email Raw email string from the request body.
 * @returns 429 response when either bucket denies, otherwise `null`.
 */
export const checkOtpRateLimit = (ip: string, email: string | undefined): NextResponse | null => {
    const ipLimit = otpPerIp.consume(`ip:${ip}`);
    if (!ipLimit.allowed) return rateLimitedResponse(ipLimit);

    const perKeyLimit = otpPerKey.consume(otpBucketKey(ip, email));
    if (!perKeyLimit.allowed) return rateLimitedResponse(perKeyLimit);

    return null;
};

/**
 * Charges the DFS data bucket for an authenticated user from a given IP.
 *
 * @param authUserId Auth user id resolved from the route session.
 * @param ip Client IP from the request.
 * @returns 429 response when the bucket denies, otherwise `null`.
 */
export const checkDfsDataRateLimit = (authUserId: string, ip: string): NextResponse | null => {
    const limit = dfsDataPerKey.consume(`user:${authUserId}|ip:${ip}`);
    return limit.allowed ? null : rateLimitedResponse(limit);
};

/** Test-only. Clears every login bucket between cases. */
export const resetLoginBucket = (): void => {
    loginPerEmail.reset();
    loginPerIp.reset();
};

/** Test-only. */
export const resetOtpBucket = (): void => {
    otpPerKey.reset();
    otpPerIp.reset();
};

/** Test-only. */
export const resetDfsDataBucket = (): void => dfsDataPerKey.reset();

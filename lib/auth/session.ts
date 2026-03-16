import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

const SESSION_COOKIE = "skytter_session";
const DEVICE_COOKIE = "skytter_device";
const SESSION_TTL_SECONDS = 60 * 60 * 2;
const DEVICE_TTL_SECONDS = 60 * 60 * 24 * 365;

interface SessionPayload {
    sub: string;
    iat: number;
    exp: number;
}

const isProduction = process.env.NODE_ENV === "production";

/**
 * Parses a Cookie header into a name/value map.
 *
 * @param cookieHeader Raw Cookie header.
 * @returns Parsed cookies keyed by cookie name.
 */
const parseCookieHeader = (cookieHeader: string): Map<string, string> => {
    const parsed = new Map<string, string>();

    for (const rawEntry of cookieHeader.split(";")) {
        const entry = rawEntry.trim();
        if (!entry) continue;

        const separator = entry.indexOf("=");
        if (separator <= 0) continue;

        const key = entry.slice(0, separator).trim();
        const value = entry.slice(separator + 1).trim();
        if (!key || !value) continue;

        parsed.set(key, value);
    }

    return parsed;
};

/**
 * Reads one cookie value from the incoming request.
 *
 * @param req Incoming request.
 * @param name Cookie name.
 * @returns Cookie value, or `null` if it is missing.
 */
const getCookieValue = (req: Request, name: string): string | null => {
    const cookieHeader = req.headers.get("cookie") ?? "";
    return parseCookieHeader(cookieHeader).get(name) ?? null;
};

/**
 * Reads the app session signing secret from the environment.
 *
 * @returns Session secret, or `null` if it is missing or too short.
 */
const getSessionSecret = (): string | null => {
    const secret = process.env.APP_SESSION_SECRET;
    if (!secret || secret.trim().length < 32) return null;
    return secret;
};

/**
 * Signs a serialized session payload.
 *
 * @param payload Serialized session payload.
 * @param secret Session signing secret.
 * @returns HMAC signature for the payload.
 */
const sign = (payload: string, secret: string): string =>
    createHmac("sha256", secret).update(payload).digest("base64url");

/**
 * Serializes a session payload for cookie storage.
 *
 * @param payload Session payload.
 * @returns Base64url-encoded session payload.
 */
const encodePayload = (payload: SessionPayload): string =>
    Buffer.from(JSON.stringify(payload)).toString("base64url");

/**
 * Decodes a serialized session payload.
 *
 * @param payload Base64url-encoded session payload.
 * @returns Session payload, or `null` if decoding fails.
 */
const decodePayload = (payload: string): SessionPayload | null => {
    try {
        const decoded = Buffer.from(payload, "base64url").toString("utf8");
        const parsed = JSON.parse(decoded) as Partial<SessionPayload>;

        if (
            typeof parsed.sub !== "string" ||
            typeof parsed.iat !== "number" ||
            typeof parsed.exp !== "number"
        ) {
            return null;
        }

        return {
            sub: parsed.sub,
            iat: parsed.iat,
            exp: parsed.exp,
        };
    } catch {
        return null;
    }
};

/**
 * Builds a signed session token for one auth user.
 *
 * @param userId Auth user id.
 * @param secret Session signing secret.
 * @returns Signed session token.
 */
const buildSessionToken = (userId: string, secret: string): string => {
    const issuedAt = Math.floor(Date.now() / 1000);
    const payload = encodePayload({
        sub: userId,
        iat: issuedAt,
        exp: issuedAt + SESSION_TTL_SECONDS,
    });

    const signature = sign(payload, secret);
    return `${payload}.${signature}`;
};

/**
 * Verifies and decodes a signed session token.
 *
 * @param token Signed session token.
 * @param secret Session signing secret.
 * @returns Session payload, or `null` if the token is invalid or expired.
 */
const verifySessionToken = (token: string, secret: string): SessionPayload | null => {
    const [payloadPart, signaturePart] = token.split(".");
    if (!payloadPart || !signaturePart) return null;

    const expectedSignature = sign(payloadPart, secret);
    const expectedBuffer = Buffer.from(expectedSignature);
    const actualBuffer = Buffer.from(signaturePart);

    if (expectedBuffer.length !== actualBuffer.length) return null;
    if (!timingSafeEqual(expectedBuffer, actualBuffer)) return null;

    const payload = decodePayload(payloadPart);
    if (!payload) return null;

    const now = Math.floor(Date.now() / 1000);
    if (payload.exp <= now) return null;

    return payload;
};

/**
 * Reads the signed-in auth user id from the app session cookie.
 *
 * @param req Incoming request.
 * @returns Auth user id, or `null` if the session is missing or invalid.
 */
export const getSessionUserId = (req: Request): string | null => {
    const secret = getSessionSecret();
    if (!secret) return null;

    const token = getCookieValue(req, SESSION_COOKIE);
    if (!token) return null;

    const payload = verifySessionToken(token, secret);
    return payload?.sub ?? null;
};

/**
 * Writes a fresh app session cookie for one auth user.
 *
 * @param resp Response that should receive the session cookie.
 * @param userId Auth user id.
 * @returns `true` if the cookie was set; otherwise `false`.
 */
export const setSessionCookie = (resp: NextResponse, userId: string): boolean => {
    const secret = getSessionSecret();
    if (!secret) return false;

    const token = buildSessionToken(userId, secret);

    resp.cookies.set({
        name: SESSION_COOKIE,
        value: token,
        path: "/",
        httpOnly: true,
        sameSite: "lax",
        secure: isProduction,
        maxAge: SESSION_TTL_SECONDS,
    });

    return true;
};

/**
 * Clears the app session cookie from a response.
 *
 * @param resp Response that should clear the session cookie.
 */
export const clearSessionCookie = (resp: NextResponse) => {
    resp.cookies.set({
        name: SESSION_COOKIE,
        value: "",
        path: "/",
        httpOnly: true,
        sameSite: "lax",
        secure: isProduction,
        maxAge: 0,
        expires: new Date(0),
    });
};

/**
 * Refreshes the session cookie expiry when the request already has a valid session.
 *
 * @param req Incoming request.
 * @param resp Response that should carry the refreshed cookie.
 * @returns The same response instance.
 */
export const applyRollingSession = (req: Request, resp: NextResponse): NextResponse => {
    const userId = getSessionUserId(req);
    if (!userId) return resp;

    setSessionCookie(resp, userId);
    return resp;
};

/**
 * Returns the stable browser device id used for stored DFS sessions.
 *
 * @param req Incoming request.
 * @returns Existing device id, or a new one plus a flag that tells the caller to set it.
 */
export const ensureDeviceId = (req: Request): { deviceId: string; shouldSet: boolean } => {
    const existing = getCookieValue(req, DEVICE_COOKIE);
    if (existing) {
        return { deviceId: existing, shouldSet: false };
    }

    return {
        deviceId: randomBytes(16).toString("hex"),
        shouldSet: true,
    };
};

/**
 * Reads the stable browser device id cookie.
 *
 * @param req Incoming request.
 * @returns Device id, or `null` if it is missing.
 */
export const getDeviceId = (req: Request): string | null => getCookieValue(req, DEVICE_COOKIE);

/**
 * Writes the stable browser device id cookie.
 *
 * @param resp Response that should receive the device cookie.
 * @param deviceId Stable browser device id.
 */
export const setDeviceCookie = (resp: NextResponse, deviceId: string) => {
    resp.cookies.set({
        name: DEVICE_COOKIE,
        value: deviceId,
        path: "/",
        httpOnly: true,
        sameSite: "lax",
        secure: isProduction,
        maxAge: DEVICE_TTL_SECONDS,
    });
};

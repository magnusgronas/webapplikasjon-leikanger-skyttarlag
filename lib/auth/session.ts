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

const getCookieValue = (req: Request, name: string): string | null => {
    const cookieHeader = req.headers.get("cookie") ?? "";
    return parseCookieHeader(cookieHeader).get(name) ?? null;
};

const getSessionSecret = (): string | null => {
    const secret = process.env.APP_SESSION_SECRET;
    if (!secret || secret.trim().length < 32) return null;
    return secret;
};

const sign = (payload: string, secret: string): string =>
    createHmac("sha256", secret).update(payload).digest("base64url");

const encodePayload = (payload: SessionPayload): string =>
    Buffer.from(JSON.stringify(payload)).toString("base64url");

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

export const getSessionUserId = (req: Request): string | null => {
    const secret = getSessionSecret();
    if (!secret) return null;

    const token = getCookieValue(req, SESSION_COOKIE);
    if (!token) return null;

    const payload = verifySessionToken(token, secret);
    return payload?.sub ?? null;
};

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

export const applyRollingSession = (req: Request, resp: NextResponse): NextResponse => {
    const userId = getSessionUserId(req);
    if (!userId) return resp;

    setSessionCookie(resp, userId);
    return resp;
};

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

export const getDeviceId = (req: Request): string | null => getCookieValue(req, DEVICE_COOKIE);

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

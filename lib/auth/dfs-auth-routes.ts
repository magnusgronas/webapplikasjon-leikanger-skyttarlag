import { NextResponse } from "next/server";
import { upsertAuthIdentity } from "@/lib/auth/identity";
import {
    syncMemberFromDfsSetCookies,
    syncMemberFromStoredDfsCookies,
} from "@/lib/auth/member-sync";
import { ensureDeviceId, getDeviceId, setDeviceCookie, setSessionCookie } from "@/lib/auth/session";
import { signInRouteAuth, syncLocalAuthFromDfsLogin } from "@/lib/auth/supabase-auth";
import { dfs, extractSetCookies, forwardCookies } from "@/lib/dfs/client";
import {
    applyStoredDfsCookies,
    getStoredDfsSession,
    getStoredTrustedDfsSession,
    saveStoredDfsSession,
} from "@/lib/dfs/stored-session";

interface DfsAuthPayload {
    status: string;
    [key: string]: unknown;
}

interface BaseCredentials {
    email: string;
    password: string;
}

interface VerifyCredentials extends BaseCredentials {
    oneTimePassword: string;
}

interface CompleteAuthOptions {
    req: Request;
    email: string;
    password: string;
    dfsPath: string;
    dfsBody: Record<string, string>;
    localFailureStatus: string;
}

/**
 * Normalizes a login email before it is sent to DFS or Supabase.
 *
 * @param email Raw login email.
 * @returns Trimmed lowercase email.
 */
const normalizeEmail = (email: string): string => email.trim().toLowerCase();

/**
 * Validates a DFS auth payload that contains a status field.
 *
 * @param value Raw parsed JSON value.
 * @returns DFS auth payload, or `null` if the shape is invalid.
 */
const parseStatusPayload = (value: unknown): DfsAuthPayload | null => {
    if (typeof value !== "object" || value === null) return null;
    const parsed = value as Record<string, unknown>;
    if (typeof parsed.status !== "string") return null;
    return parsed as DfsAuthPayload;
};

/**
 * Validates login credentials with email and password.
 *
 * @param value Raw request payload.
 * @returns Parsed credentials, or `null` if required fields are missing.
 */
const parseEmailPassword = (value: unknown): BaseCredentials | null => {
    if (typeof value !== "object" || value === null) return null;

    const input = value as Record<string, unknown>;
    const email = typeof input.email === "string" ? normalizeEmail(input.email) : "";
    const password = typeof input.password === "string" ? input.password : "";

    if (!email || !password) return null;
    return { email, password };
};

/**
 * Validates OTP verification credentials.
 *
 * @param value Raw request payload.
 * @returns Parsed verification credentials, or `null` if required fields are missing.
 */
const parseVerifyCredentials = (value: unknown): VerifyCredentials | null => {
    const parsed = parseEmailPassword(value);
    if (!parsed || typeof value !== "object" || value === null) return null;

    const input = value as Record<string, unknown>;
    const oneTimePassword = typeof input.oneTimePassword === "string" ? input.oneTimePassword : "";
    if (!oneTimePassword) return null;

    return {
        ...parsed,
        oneTimePassword,
    };
};

/**
 * Reads a DFS auth payload from a JSON response.
 *
 * @param response DFS response.
 * @returns DFS auth payload, or `null` if parsing fails.
 */
const readStatusPayload = async (response: Response): Promise<DfsAuthPayload | null> => {
    try {
        const json = await response.json();
        return parseStatusPayload(json);
    } catch {
        return null;
    }
};

/**
 * Finalizes login state from a DFS response.
 *
 * @param req Incoming request.
 * @param payload Parsed DFS auth payload.
 * @param setCookies DFS cookies returned from the auth response.
 * @param email Login email.
 * @param password Login password.
 * @returns Login response with DFS and local auth state applied.
 */
const finalizeFromDfs = async (
    req: Request,
    payload: DfsAuthPayload,
    setCookies: string[],
    email: string,
    password: string,
) => {
    const { deviceId, shouldSet } = ensureDeviceId(req);
    const response = NextResponse.json(payload);

    for (const cookie of setCookies) {
        response.headers.append("Set-Cookie", cookie);
    }

    if (shouldSet) {
        setDeviceCookie(response, deviceId);
    }

    if (payload.status !== "SUCCESSFULLY_LOGGED_IN") {
        return response;
    }

    const synced = await syncLocalAuthFromDfsLogin(email, password);
    if (!synced) {
        return response;
    }

    const signedIn = await signInRouteAuth(req, email, password);
    if (!signedIn) {
        return response;
    }

    await upsertAuthIdentity(signedIn.userId, email);
    await syncMemberFromDfsSetCookies({ authUserId: signedIn.userId, email, setCookies });
    setSessionCookie(response, signedIn.userId);
    await saveStoredDfsSession(signedIn.userId, deviceId, setCookies);
    signedIn.applyCookies(response);

    return response;
};

/**
 * Falls back to local auth when DFS is unavailable or returns invalid data.
 *
 * @param req Incoming request.
 * @param email Login email.
 * @param password Login password.
 * @param localFailureStatus Status returned when local auth also fails.
 * @returns Local login response.
 */
const fallbackToLocal = async (
    req: Request,
    email: string,
    password: string,
    localFailureStatus: string,
) => {
    const signedIn = await signInRouteAuth(req, email, password);
    if (!signedIn) {
        return NextResponse.json({ status: localFailureStatus });
    }

    const { deviceId, shouldSet } = ensureDeviceId(req);
    await upsertAuthIdentity(signedIn.userId, email);
    const storedDfsCookies = await getStoredDfsSession(signedIn.userId, deviceId);

    const response = NextResponse.json({
        status: "SUCCESSFULLY_LOGGED_IN",
        authSource: "local",
        dfsSessionActive: Boolean(storedDfsCookies),
    });

    setSessionCookie(response, signedIn.userId);

    if (shouldSet) {
        setDeviceCookie(response, deviceId);
    }

    if (storedDfsCookies) {
        await syncMemberFromStoredDfsCookies({
            authUserId: signedIn.userId,
            email,
            cookies: storedDfsCookies,
        });
        applyStoredDfsCookies(response, storedDfsCookies);
    }

    signedIn.applyCookies(response);

    return response;
};

/**
 * Signs in with a stored trusted-device DFS session when available.
 *
 * @param req Incoming request.
 * @param email Login email.
 * @param password Login password.
 * @returns Trusted-device login response, or `null` if the browser cannot be trusted.
 */
const tryTrustedDeviceLogin = async (
    req: Request,
    email: string,
    password: string,
): Promise<NextResponse | null> => {
    const deviceId = getDeviceId(req);
    if (!deviceId) {
        return null;
    }

    const trustedDfsSession = await signInRouteAuth(req, email, password);
    if (!trustedDfsSession) {
        return null;
    }

    const trustedDfsCookies = await getStoredTrustedDfsSession(trustedDfsSession.userId, deviceId);
    if (!trustedDfsCookies) {
        return null;
    }

    const activeDfsCookies = await getStoredDfsSession(trustedDfsSession.userId, deviceId);
    if (!activeDfsCookies) return null;

    await upsertAuthIdentity(trustedDfsSession.userId, email);

    if (activeDfsCookies) {
        await syncMemberFromStoredDfsCookies({
            authUserId: trustedDfsSession.userId,
            email,
            cookies: activeDfsCookies,
        });
    }

    const response = NextResponse.json({
        status: "SUCCESSFULLY_LOGGED_IN",
        authSource: "trusted_device",
        dfsSessionActive: Boolean(activeDfsCookies),
    });

    setSessionCookie(response, trustedDfsSession.userId);
    trustedDfsSession.applyCookies(response);

    if (activeDfsCookies) {
        applyStoredDfsCookies(response, activeDfsCookies);
    }

    return response;
};

/**
 * Executes the shared DFS auth flow for login and OTP verification.
 *
 * @param options DFS auth options for the request.
 * @returns Login response from DFS or the local fallback flow.
 */
const completeAuth = async ({
    req,
    email,
    password,
    dfsPath,
    dfsBody,
    localFailureStatus,
}: CompleteAuthOptions) => {
    try {
        const dfsResponse = await dfs(dfsPath, {
            method: "POST",
            body: dfsBody,
            cookies: forwardCookies(req),
        });

        const payload = await readStatusPayload(dfsResponse);
        const setCookies = extractSetCookies(dfsResponse);

        if (!payload || dfsResponse.status >= 500) {
            return fallbackToLocal(req, email, password, localFailureStatus);
        }

        return finalizeFromDfs(req, payload, setCookies, email, password);
    } catch {
        return fallbackToLocal(req, email, password, localFailureStatus);
    }
};

/**
 * Handles the initial DFS login attempt.
 *
 * @param req Request body with email and password.
 * @returns Login status from the trusted-device, DFS, or local fallback flow.
 */
export async function handleLoginRequest(req: Request) {
    const parsed = parseEmailPassword(await req.json());
    if (!parsed) {
        return NextResponse.json({ status: "WRONG_USERNAME_OR_PASSWORD" });
    }

    const trustedDeviceResponse = await tryTrustedDeviceLogin(req, parsed.email, parsed.password);
    if (trustedDeviceResponse) {
        return trustedDeviceResponse;
    }

    return completeAuth({
        req,
        email: parsed.email,
        password: parsed.password,
        dfsPath: "/Auth/Login",
        dfsBody: {
            username: parsed.email,
            password: parsed.password,
        },
        localFailureStatus: "WRONG_USERNAME_OR_PASSWORD",
    });
}

/**
 * Verifies a DFS one-time password and finalizes sign-in.
 *
 * @param req Request body with email, password, and one-time password.
 * @returns Login status after OTP verification or local fallback.
 */
export async function handleVerifyOtpRequest(req: Request) {
    const parsed = parseVerifyCredentials(await req.json());
    if (!parsed) {
        return NextResponse.json({ status: "OTP_VERIFICATION_FAILED" });
    }

    return completeAuth({
        req,
        email: parsed.email,
        password: parsed.password,
        dfsPath: "/Auth/VerifyOtp",
        dfsBody: {
            username: parsed.email,
            password: parsed.password,
            oneTimePassword: parsed.oneTimePassword,
        },
        localFailureStatus: "WRONG_USERNAME_OR_PASSWORD",
    });
}

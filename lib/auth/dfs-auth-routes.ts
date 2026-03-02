import { NextResponse } from "next/server";
import { upsertAuthIdentity } from "@/lib/auth/identity";
import { ensureDeviceId, setDeviceCookie, setSessionCookie } from "@/lib/auth/session";
import { signInLocalAuth, syncLocalAuthFromDfsLogin } from "@/lib/auth/supabase-auth";
import { dfs, extractSetCookies, forwardCookies } from "@/lib/dfs/client";
import {
    applyStoredDfsCookies,
    getStoredDfsSession,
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

const normalizeEmail = (email: string): string => email.trim().toLowerCase();

const parseStatusPayload = (value: unknown): DfsAuthPayload | null => {
    if (typeof value !== "object" || value === null) return null;
    const parsed = value as Record<string, unknown>;
    if (typeof parsed.status !== "string") return null;
    return parsed as DfsAuthPayload;
};

const parseEmailPassword = (value: unknown): BaseCredentials | null => {
    if (typeof value !== "object" || value === null) return null;

    const input = value as Record<string, unknown>;
    const email = typeof input.email === "string" ? normalizeEmail(input.email) : "";
    const password = typeof input.password === "string" ? input.password : "";

    if (!email || !password) return null;
    return { email, password };
};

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

const readStatusPayload = async (response: Response): Promise<DfsAuthPayload | null> => {
    try {
        const json = await response.json();
        return parseStatusPayload(json);
    } catch {
        return null;
    }
};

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

    await upsertAuthIdentity(synced.userId, email);
    setSessionCookie(response, synced.userId);
    await saveStoredDfsSession(synced.userId, deviceId, setCookies);

    return response;
};

const fallbackToLocal = async (
    req: Request,
    email: string,
    password: string,
    localFailureStatus: string,
) => {
    const signedIn = await signInLocalAuth(email, password);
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
        applyStoredDfsCookies(response, storedDfsCookies);
    }

    return response;
};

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

export async function handleLoginRequest(req: Request) {
    const parsed = parseEmailPassword(await req.json());
    if (!parsed) {
        return NextResponse.json({ status: "WRONG_USERNAME_OR_PASSWORD" });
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

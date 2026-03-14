import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

const DFS_COOKIE_NAMES = [
    ".EPiServerLogin",
    "ASP.NET_SessionId",
    "BrowserId",
    ".ASPXAUTH",
    ".ASPXROLES",
] as const;

const DFS_COOKIE_SET = new Set<string>(DFS_COOKIE_NAMES);
const FALLBACK_SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14;

interface StoredSessionRecord {
    encrypted_cookies: string;
    expires_at: string | null;
}

const isProduction = process.env.NODE_ENV === "production";

const decodeEncryptionKey = (): Buffer | null => {
    const rawKey = process.env.DFS_COOKIE_ENCRYPTION_KEY;
    if (!rawKey) return null;

    const trimmed = rawKey.trim();
    if (!trimmed) return null;

    if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
        return Buffer.from(trimmed, "hex");
    }

    try {
        const decoded = Buffer.from(trimmed, "base64");
        if (decoded.length === 32) {
            return decoded;
        }
    } catch {
        return null;
    }

    return null;
};

const encrypt = (plaintext: string, key: Buffer): string => {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();

    return [
        iv.toString("base64url"),
        tag.toString("base64url"),
        encrypted.toString("base64url"),
    ].join(".");
};

const decrypt = (ciphertext: string, key: Buffer): string | null => {
    const [ivPart, tagPart, payloadPart] = ciphertext.split(".");
    if (!ivPart || !tagPart || !payloadPart) return null;

    try {
        const iv = Buffer.from(ivPart, "base64url");
        const tag = Buffer.from(tagPart, "base64url");
        const payload = Buffer.from(payloadPart, "base64url");

        const decipher = createDecipheriv("aes-256-gcm", key, iv);
        decipher.setAuthTag(tag);

        const decrypted = Buffer.concat([decipher.update(payload), decipher.final()]);
        return decrypted.toString("utf8");
    } catch {
        return null;
    }
};

const parseCookiePair = (cookie: string): { name: string; value: string } | null => {
    const firstPart = cookie.split(";")[0]?.trim();
    if (!firstPart) return null;

    const separator = firstPart.indexOf("=");
    if (separator <= 0) return null;

    const name = firstPart.slice(0, separator).trim();
    const value = firstPart.slice(separator + 1).trim();
    if (!name) return null;

    return { name, value };
};

const parseCookieExpiry = (cookie: string): Date | null => {
    const segments = cookie.split(";").map((segment) => segment.trim());
    const maxAge = segments.find((segment) => segment.toLowerCase().startsWith("max-age="));
    if (maxAge) {
        const value = Number(maxAge.split("=")[1]);
        if (Number.isFinite(value)) {
            return new Date(Date.now() + value * 1000);
        }
    }

    const expires = segments.find((segment) => segment.toLowerCase().startsWith("expires="));
    if (!expires) return null;

    const value = expires.slice(expires.indexOf("=") + 1).trim();
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return null;
    return parsed;
};

const mergeDfsCookies = (
    setCookies: string[],
): { cookies: Record<string, string>; expiresAt: Date } => {
    const cookies: Record<string, string> = {};
    let expiresAt: Date | null = null;

    for (const header of setCookies) {
        const parsed = parseCookiePair(header);
        if (!parsed || !DFS_COOKIE_SET.has(parsed.name)) continue;

        const lowerHeader = header.toLowerCase();
        const isCleared = lowerHeader.includes("max-age=0");
        if (isCleared) {
            delete cookies[parsed.name];
            continue;
        }

        cookies[parsed.name] = parsed.value;

        if (parsed.name === ".EPiServerLogin") {
            const parsedExpiry = parseCookieExpiry(header);
            if (parsedExpiry) {
                expiresAt = parsedExpiry;
            }
        }
    }

    return {
        cookies,
        expiresAt: expiresAt ?? new Date(Date.now() + FALLBACK_SESSION_TTL_MS),
    };
};

const toCookieHeader = (cookies: Record<string, string>): string =>
    DFS_COOKIE_NAMES.filter((name) => cookies[name])
        .map((name) => `${name}=${cookies[name]}`)
        .join("; ");

/**
 * Saves the current DFS cookies for one auth user and browser device.
 *
 * @param authUserId Auth user id.
 * @param deviceId Stable browser device id.
 * @param setCookies Raw DFS `Set-Cookie` headers from a login response.
 * @returns `true` if the encrypted session was stored; otherwise `false`.
 */
export const saveStoredDfsSession = async (
    authUserId: string,
    deviceId: string,
    setCookies: string[],
): Promise<boolean> => {
    const key = decodeEncryptionKey();
    if (!key) return false;

    const merged = mergeDfsCookies(setCookies);
    if (!merged.cookies[".EPiServerLogin"]) {
        return false;
    }

    const encryptedCookies = encrypt(JSON.stringify(merged.cookies), key);
    const adminClient = createAdminClient();

    const result = await adminClient.from("member_dfs_session").upsert(
        {
            auth_user_id: authUserId,
            device_id: deviceId,
            encrypted_cookies: encryptedCookies,
            expires_at: merged.expiresAt.toISOString(),
            updated_at: new Date().toISOString(),
        },
        { onConflict: "auth_user_id,device_id" },
    );

    return !result.error;
};

/**
 * Loads and decrypts the stored DFS cookies for one auth user and device.
 *
 * @param authUserId Auth user id.
 * @param deviceId Stable browser device id.
 * @returns Stored DFS cookies, or `null` if the session is missing, expired, or invalid.
 */
export const getStoredDfsSession = async (
    authUserId: string,
    deviceId: string,
): Promise<Record<string, string> | null> => {
    const key = decodeEncryptionKey();
    if (!key) return null;

    const adminClient = createAdminClient();
    const result = await adminClient
        .from("member_dfs_session")
        .select("encrypted_cookies, expires_at")
        .eq("auth_user_id", authUserId)
        .eq("device_id", deviceId)
        .maybeSingle();

    if (result.error || !result.data) {
        return null;
    }

    const row = result.data as StoredSessionRecord;

    if (row.expires_at) {
        const expiresAt = new Date(row.expires_at);
        if (!Number.isNaN(expiresAt.getTime()) && expiresAt.getTime() <= Date.now()) {
            return null;
        }
    }

    const decrypted = decrypt(row.encrypted_cookies, key);
    if (!decrypted) return null;

    try {
        const parsed = JSON.parse(decrypted) as Record<string, string>;
        if (!parsed[".EPiServerLogin"]) return null;
        return parsed;
    } catch {
        return null;
    }
};

/**
 * Deletes the stored DFS session for one auth user and device.
 *
 * @param authUserId Auth user id.
 * @param deviceId Stable browser device id.
 */
export const deleteStoredDfsSession = async (authUserId: string, deviceId: string) => {
    const adminClient = createAdminClient();
    await adminClient
        .from("member_dfs_session")
        .delete()
        .eq("auth_user_id", authUserId)
        .eq("device_id", deviceId);
};

/**
 * Builds a DFS cookie header from the stored session for one device.
 *
 * @param authUserId Auth user id.
 * @param deviceId Stable browser device id.
 * @returns DFS cookie header, or `null` if no valid stored session exists.
 */
export const getStoredDfsCookieHeader = async (
    authUserId: string,
    deviceId: string,
): Promise<string | null> => {
    const session = await getStoredDfsSession(authUserId, deviceId);
    if (!session) return null;

    const header = toCookieHeader(session);
    return header || null;
};

/**
 * Applies stored DFS cookies to the outgoing response.
 *
 * @param resp Response that should receive the DFS cookies.
 * @param cookies Stored DFS cookies keyed by cookie name.
 */
export const applyStoredDfsCookies = (resp: NextResponse, cookies: Record<string, string>) => {
    for (const name of DFS_COOKIE_NAMES) {
        const value = cookies[name];
        if (!value) continue;

        resp.cookies.set({
            name,
            value,
            path: "/",
            httpOnly: true,
            sameSite: "lax",
            secure: isProduction,
        });
    }
};

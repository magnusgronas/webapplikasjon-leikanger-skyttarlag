import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import {
    buildDfsCookieHeader,
    DFS_COOKIE_NAMES,
    extractDfsCookies,
    parseCookiePair,
} from "@/lib/dfs/cookies";
import { createAdminClient } from "@/lib/supabase/admin";
const FALLBACK_SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14;
const TRUSTED_DEVICE_TTL_MS = 1000 * 60 * 60 * 24 * 365;

interface StoredSessionRecord {
    encrypted_cookies: string;
    expires_at: string | null;
    trusted_until: string | null;
}

const isProduction = process.env.NODE_ENV === "production";

/**
 * Reads and validates the DFS cookie encryption key from the environment.
 *
 * @returns 32-byte encryption key, or `null` if the configured key is missing or invalid.
 */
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

/**
 * Encrypts serialized DFS cookies for database storage.
 *
 * @param plaintext Serialized cookie payload.
 * @param key 32-byte encryption key.
 * @returns Encrypted payload encoded for storage.
 */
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

/**
 * Decrypts serialized DFS cookies from database storage.
 *
 * @param ciphertext Encrypted cookie payload.
 * @param key 32-byte encryption key.
 * @returns Decrypted cookie payload, or `null` if decryption fails.
 */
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

/**
 * Returns whether a stored timestamp is in the past.
 *
 * @param value Stored ISO timestamp.
 * @returns `true` when the timestamp is valid and expired.
 */
const isExpiredTimestamp = (value: string | null): boolean => {
    if (!value) {
        return false;
    }

    const parsed = new Date(value);
    return !Number.isNaN(parsed.getTime()) && parsed.getTime() <= Date.now();
};

/**
 * Loads one encrypted stored-session row.
 *
 * @param authUserId Auth user id.
 * @param deviceId Stable browser device id.
 * @returns Stored row, or `null` when missing.
 */
const loadStoredSessionRecord = async (
    authUserId: string,
    deviceId: string,
): Promise<StoredSessionRecord | null> => {
    const adminClient = createAdminClient();
    const result = await adminClient
        .from("member_dfs_session")
        .select("encrypted_cookies, expires_at, trusted_until")
        .eq("auth_user_id", authUserId)
        .eq("device_id", deviceId)
        .maybeSingle();

    if (result.error || !result.data) {
        return null;
    }

    return result.data as StoredSessionRecord;
};

/**
 * Decrypts one stored DFS session row.
 *
 * @param row Stored encrypted session row.
 * @param key 32-byte encryption key.
 * @returns Stored DFS cookies, or `null` if the payload is invalid.
 */
const decodeStoredSession = (
    row: StoredSessionRecord,
    key: Buffer,
): Record<string, string> | null => {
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
 * Loads stored DFS cookies after validating one expiry field.
 *
 * @param authUserId Auth user id.
 * @param deviceId Stable browser device id.
 * @param expiryField Stored expiry field that must still be valid.
 * @returns Stored DFS cookies, or `null` if the row is missing, expired, or invalid.
 */
const getStoredSessionByExpiry = async (
    authUserId: string,
    deviceId: string,
    expiryField: "expires_at" | "trusted_until",
): Promise<Record<string, string> | null> => {
    const key = decodeEncryptionKey();
    if (!key) return null;

    const row = await loadStoredSessionRecord(authUserId, deviceId);
    if (!row || isExpiredTimestamp(row[expiryField])) {
        return null;
    }

    return decodeStoredSession(row, key);
};

/**
 * Reads the effective expiry time from a DFS `Set-Cookie` header.
 *
 * @param cookie Raw `Set-Cookie` header.
 * @returns Parsed expiry time, or `null` if no valid expiry is present.
 */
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

/**
 * Merges DFS cookies from a login response and resolves their storage expiry.
 *
 * @param setCookies Raw DFS `Set-Cookie` headers.
 * @returns DFS cookies plus the expiry time that should be stored with them.
 */
const mergeDfsCookies = (
    setCookies: string[],
): { cookies: Record<string, string>; expiresAt: Date } => {
    const cookies = extractDfsCookies(setCookies);
    let expiresAt: Date | null = null;

    for (const header of setCookies) {
        const parsed = parseCookiePair(header);
        if (!parsed || !cookies[parsed.name]) {
            continue;
        }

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
            trusted_until: new Date(Date.now() + TRUSTED_DEVICE_TTL_MS).toISOString(),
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
): Promise<Record<string, string> | null> =>
    getStoredSessionByExpiry(authUserId, deviceId, "expires_at");

/**
 * Loads stored DFS cookies for trusted-device login.
 *
 * @param authUserId Auth user id.
 * @param deviceId Stable browser device id.
 * @returns Stored DFS cookies, or `null` if device trust is missing or expired.
 */
export const getStoredTrustedDfsSession = async (
    authUserId: string,
    deviceId: string,
): Promise<Record<string, string> | null> =>
    getStoredSessionByExpiry(authUserId, deviceId, "trusted_until");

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

    const header = buildDfsCookieHeader(session);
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

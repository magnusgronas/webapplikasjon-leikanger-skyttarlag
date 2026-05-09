import { createHmac } from "node:crypto";

const base64url = (input: Buffer | string): string =>
    Buffer.from(input)
        .toString("base64")
        .replace(/=+$/, "")
        .replace(/\+/g, "-")
        .replace(/\//g, "_");

/**
 * Signs a minimal HS256 JWT containing the standard Supabase claims.
 *
 * @param secret Shared secret used by PostgREST to verify the token.
 * @param authUserId Auth user UUID set as `sub`. PostgREST exposes this as
 *   `request.jwt.claim.sub`, which the schema's `auth.uid()` reads.
 * @param role Postgres role to switch into (`authenticated` or `service_role`).
 * @returns Encoded JWT string.
 */
export const signTestJwt = (secret: string, authUserId: string, role: string): string => {
    const header = base64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
    const payload = base64url(
        JSON.stringify({
            sub: authUserId,
            role,
            iat: Math.floor(Date.now() / 1000),
            exp: Math.floor(Date.now() / 1000) + 60 * 60,
        }),
    );
    const signature = base64url(
        createHmac("sha256", secret).update(`${header}.${payload}`).digest(),
    );
    return `${header}.${payload}.${signature}`;
};

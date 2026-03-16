const DFS_COOKIE_NAMES = [
    ".EPiServerLogin",
    "ASP.NET_SessionId",
    "BrowserId",
    ".ASPXAUTH",
    ".ASPXROLES",
] as const;

const DFS_COOKIE_SET = new Set<string>(DFS_COOKIE_NAMES);

/**
 * Parses a single `Set-Cookie` header into its cookie name and value.
 *
 * @param cookie Raw `Set-Cookie` header.
 * @returns Parsed cookie pair, or `null` if the header is invalid.
 */
export const parseCookiePair = (cookie: string): { name: string; value: string } | null => {
    const firstPart = cookie.split(";")[0]?.trim();
    if (!firstPart) return null;

    const separator = firstPart.indexOf("=");
    if (separator <= 0) return null;

    const name = firstPart.slice(0, separator).trim();
    const value = firstPart.slice(separator + 1).trim();
    if (!name) return null;

    return { name, value };
};

/**
 * Builds a DFS cookie header from stored DFS cookie values.
 *
 * @param cookies DFS cookies keyed by cookie name.
 * @returns Cookie header string ordered for DFS requests.
 */
export const buildDfsCookieHeader = (cookies: Record<string, string>): string =>
    DFS_COOKIE_NAMES.filter((name) => cookies[name])
        .map((name) => `${name}=${cookies[name]}`)
        .join("; ");

/**
 * Extracts the DFS cookies from a list of `Set-Cookie` headers.
 *
 * @param setCookies Raw `Set-Cookie` headers.
 * @returns DFS cookies keyed by cookie name.
 */
export const extractDfsCookies = (setCookies: string[]): Record<string, string> => {
    const cookies: Record<string, string> = {};

    for (const header of setCookies) {
        const parsed = parseCookiePair(header);
        if (!parsed || !DFS_COOKIE_SET.has(parsed.name)) {
            continue;
        }

        if (header.toLowerCase().includes("max-age=0")) {
            delete cookies[parsed.name];
            continue;
        }

        cookies[parsed.name] = parsed.value;
    }

    return cookies;
};

export { DFS_COOKIE_NAMES };

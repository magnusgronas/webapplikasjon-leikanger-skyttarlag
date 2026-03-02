const DFS_BASE = "https://mittdfs.no";

const DFS_COOKIE_NAMES = [
    ".EPiServerLogin",
    "ASP.NET_SessionId",
    "BrowserId",
    ".ASPXAUTH",
    ".ASPXROLES",
] as const;

const DFS_COOKIE_SET = new Set<string>(DFS_COOKIE_NAMES);

interface FetchOpts {
    method?: "GET" | "POST";
    body?: Record<string, string>;
    cookies?: string;
}

export const dfs = async (path: string, opts: FetchOpts = {}): Promise<Response> => {
    const { method = "GET", body, cookies } = opts;

    const headers: Record<string, string> = {};
    if (body) headers["Content-Type"] = "application/json";
    if (cookies) headers["Cookie"] = cookies;

    return fetch(`${DFS_BASE}${path}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
        redirect: "manual",
    });
};

export const extractSetCookies = (res: Response): string[] => {
    const raw = res.headers.getSetCookie?.() ?? [];
    return raw.map(rewriteCookie);
};

const rewriteCookie = (cookie: string): string =>
    cookie
        .split(";")
        .map((part) => part.trim())
        .filter((part) => {
            const lower = part.toLowerCase();
            return (
                !lower.startsWith("domain=") && !lower.startsWith("samesite=") && lower !== "secure"
            );
        })
        .join("; ");

export const forwardCookies = (req: Request): string => {
    const cookieHeader = req.headers.get("cookie") ?? "";
    if (!cookieHeader) return "";

    const allowed: string[] = [];

    for (const entry of cookieHeader.split(";")) {
        const trimmed = entry.trim();
        if (!trimmed) continue;

        const separator = trimmed.indexOf("=");
        if (separator <= 0) continue;

        const name = trimmed.slice(0, separator).trim();
        if (!DFS_COOKIE_SET.has(name)) continue;

        allowed.push(trimmed);
    }

    return allowed.join("; ");
};

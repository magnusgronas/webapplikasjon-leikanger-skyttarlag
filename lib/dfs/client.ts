const DFS_BASE = "https://mittdfs.no";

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
            return !lower.startsWith("domain=") && !lower.startsWith("samesite=") && lower !== "secure";
        })
        .join("; ");

export const forwardCookies = (req: Request): string => {
    return req.headers.get("cookie") ?? "";
};
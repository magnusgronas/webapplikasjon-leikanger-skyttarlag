export class FetcherError extends Error {
    info: unknown;
    status: number;

    constructor(message: string, info: unknown, status: number) {
        super(message);
        this.info = info;
        this.status = status;
        this.name = "FetcherError";
    }
}

export const fetcher = async <T>(url: string): Promise<T> => {
    const res = await fetch(url);

    if (!res.ok) {
        const info = await res.json().catch(() => ({ message: "Could not parse error response" }));
        throw new FetcherError("An error occurred while fetching the data.", info, res.status);
    }

    return res.json() as Promise<T>;
};

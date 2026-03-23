"use client";
import { useCallback, useEffect, useState } from "react";

/**
 * One row in the admin workload table.
 */
export interface AdminWorkloadRow {
    memberId: string;
    memberName: string;
    workload: number;
    registrationCount?: number;
}
interface AdminWorkloadResponse {
    rows?: AdminWorkloadRow[];
    error?: string;
}
interface UseAdminWorkloadStateArgs {
    enabled: boolean;
}

/**
 * Loads admin workload data from `/api/dugnad/admin/workload`.
 *
 * @param enabled If false, the hook does not fetch and returns empty state.
 * @returns An object containing: `rows`, `loading`, `error`, and `refresh()`.
 */
export const useAdminWorkloadState = ({ enabled }: UseAdminWorkloadStateArgs) => {
    const [rows, setRows] = useState<AdminWorkloadRow[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const refresh = useCallback(async () => {
        if (!enabled) {
            setRows([]);
            setLoading(false);
            setError("");
            return;
        }
        setLoading(true);
        setError("");
        try {
            const res = await fetch("/api/dugnad/admin/workload", { cache: "no-store" });
            if (!res.ok) {
                const body = (await res.json().catch(() => null)) as { error?: string } | null;
                setError(body?.error ?? "fetch_failed");
                setRows([]);
                return;
            }
            const data = (await res.json()) as AdminWorkloadResponse;
            setRows(Array.isArray(data.rows) ? data.rows : []);
        } catch {
            setError("network_error");
            setRows([]);
        } finally {
            setLoading(false);
        }
    }, [enabled]);
    useEffect(() => {
        void refresh();
    }, [refresh]);
    return { rows, loading, error, refresh };
};

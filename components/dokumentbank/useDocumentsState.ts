"use client";

import { useEffect, useMemo, useState } from "react";

export type DocumentRow = {
    id: number;
    name: string;
    category: string | null;
    path: string;
    createdAt: string;
};

const formatDate = (value: string) => {
    const m = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return value;
    const [, yyyy, mm, dd] = m;
    return `${dd}.${mm}.${yyyy}`;
};

export const useDocumentsState = () => {
    const [rows, setRows] = useState<DocumentRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorCode, setErrorCode] = useState("");

    const [query, setQuery] = useState("");
    const [categoryPill, setCategoryPill] = useState<string>("alle");

    const refresh = async () => {
        setLoading(true);
        setErrorCode("");
        try {
            const res = await fetch("/api/dokumenter", { cache: "no-store" });

            if (res.status === 401) {
                const body = (await res.json().catch(() => null)) as { error?: string } | null;
                setErrorCode(body?.error ?? "not_authenticated");
                setRows([]);
                return;
            }

            if (!res.ok) {
                const body = (await res.json().catch(() => null)) as { error?: string } | null;
                setErrorCode(body?.error ?? "fetch_failed");
                setRows([]);
                return;
            }

            const data = (await res.json()) as { rows: DocumentRow[] };
            setRows(Array.isArray(data.rows) ? data.rows : []);
        } catch {
            setErrorCode("network_error");
            setRows([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void refresh();
    }, []);

    const filteredRows = useMemo(() => {
        const q = query.trim().toLowerCase();
        return rows.filter((r) => {
            const matchesQuery = !q || r.name.toLowerCase().includes(q);
            const matchesCategory = categoryPill === "alle" || r.category === categoryPill;
            return matchesQuery && matchesCategory;
        });
    }, [rows, query, categoryPill]);

    return {
        rows,
        filteredRows,
        loading,
        errorCode,
        refresh,
        query,
        setQuery,
        categoryPill,
        setCategoryPill,
        formatDate,
    };
};

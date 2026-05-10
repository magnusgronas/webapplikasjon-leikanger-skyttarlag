"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";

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

interface DocumentsResponse {
    rows: DocumentRow[];
}

export const useDocumentsState = () => {
    const {
        data,
        error: swrError,
        isLoading: loading,
        mutate,
    } = useSWR<DocumentsResponse>("/api/dokumenter");

    const rows = useMemo(() => data?.rows || [], [data]);

    const errorCode = useMemo(() => {
        if (!swrError) return "";
        if (swrError.status === 401) return "not_authenticated";
        return swrError.info?.error ?? "fetch_failed";
    }, [swrError]);

    const [query, setQuery] = useState("");
    const [categoryPill, setCategoryPill] = useState<string>("alle");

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
        mutate,
        query,
        setQuery,
        categoryPill,
        setCategoryPill,
        formatDate,
    };
};

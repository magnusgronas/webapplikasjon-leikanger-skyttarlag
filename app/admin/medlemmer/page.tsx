"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/auth/auth-context";
import { useProfileState } from "@/app/profil/useProfileState";
import { useRouter } from "next/navigation";

type MemberRow = {
    id: string;
    name: string;
    isAdmin: boolean;
    clubId: number;
    clubName: string;
    klasse: string | null;
    memberType: string | null;
    dob: string | null;
    address: string | null;
};

const errorTextByCode: Record<string, string> = {
    admin_required: "Du har ikke tilgang (krever admin).",
    fetch_failed: "Kunne ikke hente medlemslisten.",
    network_error: "Nettverksfeil. Prøv igjen.",
};

export default function Page() {
    const { loggedIn, loading: authLoading } = useAuth();
    const { card, loading: profileLoading } = useProfileState();
    const isAdmin = loggedIn && !profileLoading && Boolean(card?.isAdmin);

    const [query, setQuery] = useState("");
    const [allRows, setAllRows] = useState<MemberRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const router = useRouter();
    const errorText = error ? (errorTextByCode[error] ?? `Ukjent feil: ${error}`) : "";
    const canLoad = useMemo(
        () => !authLoading && !profileLoading && isAdmin,
        [authLoading, profileLoading, isAdmin],
    );

    const filteredRows = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return allRows;

        return allRows.filter((r) => {
            return (
                r.id.toLowerCase().includes(q) ||
                r.name.toLowerCase().includes(q) ||
                r.clubName.toLowerCase().includes(q)
            );
        });
    }, [allRows, query]);

    useEffect(() => {
        if (!canLoad) {
            setLoading(false);
            return;
        }
        const run = async () => {
            setLoading(true);
            setError("");
            try {
                const res = await fetch("/api/admin/medlemmer", { cache: "no-store" });
                if (res.status === 403) {
                    setError("admin_required");
                    return;
                }
                if (!res.ok) {
                    setError("fetch_failed");
                    return;
                }
                const data = (await res.json()) as { rows: MemberRow[] };
                setAllRows(data.rows);
            } catch {
                setError("network_error");
            } finally {
                setLoading(false);
            }
        };
        void run();
    }, [canLoad]);
    if (authLoading || profileLoading) return <div className="p-4 text-sm">Laster...</div>;
    if (!isAdmin) return <div className="p-4 text-sm text-t-error">Ikke tilgang.</div>;
    return (
        <div className="-mx-4 -mt-4 min-h-[calc(100%+2rem)] app-bg p-3 text-t-text-body sm:p-4">
            <div className="mx-auto w-full max-w-280 py-3 sm:py-4 space-y-4">
                <div>
                    <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
                        Medlemsoversikt
                    </h1>
                </div>
                <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Søk på navn eller ID"
                    className="w-full rounded-md border border-t-glass-border bg-t-glass px-3 py-2 text-sm"
                />
                {loading && <p className="text-sm text-t-text-tertiary">Laster...</p>}
                {errorText && <p className="text-sm text-t-error">{errorText}</p>}
                {!loading && !error && (
                    <div className="overflow-x-auto rounded-md border border-t-glass-border bg-t-glass">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-t-glass-thead">
                                <tr className="text-xs font-medium tracking-wide text-t-text-secondary">
                                    <th className="py-3.5 pl-4 pr-3">ID</th>
                                    <th className="py-3.5 px-3">Navn</th>
                                    <th className="py-3.5 px-3">Rolle</th>
                                    <th className="py-3.5 px-3">Klubb</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredRows.map((r) => (
                                    <tr
                                        key={r.id}
                                        role="link"
                                        tabIndex={0}
                                        onClick={() =>
                                            router.push(
                                                `/admin/medlemmer/${encodeURIComponent(r.id)}`,
                                            )
                                        }
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter" || e.key === " ") {
                                                e.preventDefault();
                                                router.push(
                                                    `/admin/medlemmer/${encodeURIComponent(r.id)}`,
                                                );
                                            }
                                        }}
                                        className="border-t border-t-border cursor-pointer hover:bg-t-glass-hover focus:outline-none focus:ring-2 focus:ring-t-primary/40"
                                    >
                                        <td className="py-3.5 pl-4 pr-3 font-mono text-xs">
                                            {r.id}
                                        </td>
                                        <td className="py-3.5 px-3">{r.name}</td>
                                        <td className="py-3.5 px-3">
                                            {r.isAdmin ? "Admin" : "Medlem"}
                                        </td>
                                        <td className="py-3.5 px-3">{r.clubName}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}

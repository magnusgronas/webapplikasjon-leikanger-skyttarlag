"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { MemberInfo } from "@/components/profil/MemberInfo";
import type { MemberCard } from "@/app/profil/data";
import { useAuth } from "@/lib/auth/auth-context";
import { useProfileState } from "@/app/profil/useProfileState";

const loadErrorTextByCode: Record<string, string> = {
    forbidden: "Du har ikke tilgang til dette medlemmet.",
    not_found: "Fant ikke medlemmet.",
    fetch_failed: "Kunne ikke hente medlemmet. Prøv igjen.",
    network_error: "Nettverksfeil. Prøv igjen.",
};

const adminActionErrorTextByCode: Record<string, string> = {
    invalid_input: "Ugyldig forespørsel.",
    update_failed: "Kunne ikke oppdatere rollen. Prøv igjen.",
    network_error: "Nettverksfeil. Prøv igjen.",
    not_found: "Fant ikke medlemmet.",
    forbidden: "Du har ikke tilgang til å oppdatere dette medlemmet.",
};

export default function Page() {
    const params = useParams();
    const id = typeof params?.id === "string" ? params.id : "";

    const { loggedIn, loading: authLoading } = useAuth();
    const { card: myCard, loading: profileLoading } = useProfileState();
    const isAdmin = loggedIn && !profileLoading && Boolean(myCard?.isAdmin);
    const [savingAdmin, setSavingAdmin] = useState(false);
    const [adminError, setAdminError] = useState("");

    const [card, setCard] = useState<MemberCard | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadErrorText = error
    ? (loadErrorTextByCode[error] ?? `Ukjent feil: ${error}`)
    : "";

    const adminErrorText = adminError
    ? (adminActionErrorTextByCode[adminError] ?? `Ukjent feil: ${adminError}`)
    : "";

    useEffect(() => {
        if (!isAdmin || !id) {
            setLoading(false);
            return;
        }
        const load = async () => {
            try {
                const res = await fetch(`/api/admin/medlemmer/${encodeURIComponent(id)}`, {
                    cache: "no-store",
                });

                if (res.status === 403) {
                    setError("forbidden");
                    return;
                }
                if (res.status === 404) {
                    setError("not_found");
                    return;
                }
                if (!res.ok) {
                    setError("fetch_failed");
                    return;
                }

                const data = (await res.json()) as MemberCard;
                setCard(data);
            } catch {
                setError("network_error");
            } finally {
                setLoading(false);
            }
        };
        void load();
    }, [isAdmin, id]);

    const promoteToAdmin = async () => {
        if (!id) return;
        setAdminError("");
        setSavingAdmin(true);
        try {
            const res = await fetch(`/api/admin/medlemmer/${encodeURIComponent(id)}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ isAdmin: true }),
            });
            const body = (await res.json().catch(() => null)) as { error?: string } | null;
            if (!res.ok) {
                setAdminError(body?.error ?? "update_failed");
                return;
            }
            setCard((prev) => (prev ? { ...prev, isAdmin: true } : prev));
        } catch {
            setAdminError("network_error");
        } finally {
            setSavingAdmin(false);
        }
    };

    if (authLoading || profileLoading) {
        return <div className="p-4 text-sm">Laster...</div>;
    }
    if (!isAdmin) {
        return <div className="p-4 text-sm text-t-error">Ikke tilgang.</div>;
    }

    return (
        <div className="mx-auto w-full max-w-sm py-12 sm:py-20 text-t-text-body">
            <div className="space-y-5">
                <div>
                    <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Medlem</h1>
                    <p className="mt-1 text-sm text-t-text-secondary">
                        Medlemsinformasjon for admin
                    </p>
                </div>

                <section className="rounded-md border border-t-glass-border bg-t-glass p-5 backdrop-blur-md shadow-[0_10px_28px_var(--t-glass-shadow)]">
                    {loading && (
                        <p className="py-8 text-center text-sm text-t-text-muted">Laster...</p>
                    )}

                    {loadErrorText && (
                        <p className="py-8 text-center text-sm text-t-error">{loadErrorText}</p>
                    )}

                    {card && (
                        <MemberInfo
                            card={card}
                            roleAction={
                                card.isAdmin ? null : (
                                    <button
                                        type="button"
                                        disabled={savingAdmin}
                                        className="rounded-lg border border-t-primary-hover bg-t-primary px-3 py-1 text-[11px] font-medium text-t-primary-fg disabled:opacity-60"
                                        onClick={() => {
                                            if (
                                                !window.confirm(
                                                    "Er du sikker på at du vil gi administrator-rettigheter til dette medlemmet?",
                                                )
                                            ) {
                                                return;
                                            }
                                            void promoteToAdmin();
                                        }}
                                    >
                                        Gjør til administrator
                                    </button>
                                )
                            }
                        />
                    )}

                    {adminErrorText && (
                        <p className="mt-3 text-center text-sm text-t-error">{adminErrorText}</p>
                    )}

                    <div className="pt-4 text-center">
                        <Link href="/admin/medlemmer" className="text-sm underline">
                            Tilbake til oversikt
                        </Link>
                    </div>
                </section>
            </div>
        </div>
    );
}

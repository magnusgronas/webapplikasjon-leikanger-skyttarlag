"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { MemberInfo } from "@/components/profil/MemberInfo";
import type { MemberCard } from "@/app/profil/data";
import { useAuth } from "@/lib/auth/auth-context";
import { useProfileState } from "@/app/profil/useProfileState";

export default function Page() {
    const params = useParams();
    const id = typeof params?.id === "string" ? params.id : "";

    const { loggedIn, loading: authLoading } = useAuth();
    const { card: myCard, loading: profileLoading } = useProfileState();
    const isAdmin = loggedIn && !profileLoading && Boolean(myCard?.isAdmin);

    const [card, setCard] = useState<MemberCard | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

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

    if (authLoading || profileLoading) {
        return <div className="p-4 text-sm">Laster...</div>;
    }
    if (!isAdmin) {
        return <div className="p-4 text-sm text-t-error">Ikke tilgang.</div>;
    }

    return (
        <div className="-m-4 min-h-[calc(100%+2rem)] app-bg p-3 text-t-text-body sm:p-4">
            <div className="mx-auto w-full max-w-sm py-12 sm:py-20">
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

                        {error && (
                            <p className="py-8 text-center text-sm text-t-error">
                                Kunne ikke hente medlem. ({error})
                            </p>
                        )}

                        {card && <MemberInfo card={card} />}

                        <div className="pt-4 text-center">
                            <Link href="/admin/medlemmer" className="text-sm underline">
                                Tilbake til oversikt
                            </Link>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
}

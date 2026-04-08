"use client";

import { useProfileState } from "@/app/profil/useProfileState";
import { ProfileHeader } from "@/components/profil/ProfileHeader";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";

export default function ProfilLayout({ children }: Readonly<{ children: ReactNode }>) {
    const { card, loading, error } = useProfileState();
    const pathname = usePathname();

    const tabs = [
        { name: "Oversikt", href: "/profil" },
        { name: "Reservasjoner", href: "/profil/reservasjoner" },
        { name: "Resultater", href: "/profil/resultater" },
        { name: "Dugnader", href: "/profil/dugnader" },
    ];

    return (
        <div className="-m-4 min-h-[calc(100%+2rem)] app-bg p-3 text-t-text-body sm:p-4">
            <div className="mx-auto w-full max-w-md py-12 sm:py-20">
                <div className="space-y-5">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Profil</h1>
                        <p className="mt-1 text-sm text-t-text-secondary">
                            Medlemsinformasjon fra DFS
                        </p>
                    </div>

                    <section className="rounded-xl border border-t-glass-border bg-t-glass p-5 backdrop-blur-md shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                        {loading && (
                            <p className="py-8 text-center text-sm text-t-text-muted">Laster...</p>
                        )}

                        {error === "not_authenticated" && (
                            <div className="space-y-3 py-4 text-center">
                                <p className="text-sm text-t-text-tertiary">
                                    Du må logge inn for å se profilen din.
                                </p>
                                <Link href="/logg-inn" className="...">
                                    Logg inn
                                </Link>
                            </div>
                        )}

                        {card && (
                            <>
                                {/* Fast Header på tvers av faner */}
                                <ProfileHeader card={card} />

                                {/* Faner */}
                                <div className="mt-2 border-b border-t-glass-divider">
                                    <nav className="-mb-px flex space-x-6 overflow-x-auto" aria-label="Tabs">
                                        {tabs.map((tab) => {
                                            const isActive = pathname === tab.href;
                                            return (
                                                <Link
                                                    key={tab.name}
                                                    href={tab.href}
                                                    className={`whitespace-nowrap border-b-2 py-3 px-1 text-sm font-medium transition-colors ${
                                                        isActive
                                                            ? "border-t-primary text-t-text"
                                                            : "border-transparent text-t-text-secondary hover:border-t-glass-divider hover:text-t-text"
                                                    }`}
                                                >
                                                    {tab.name}
                                                </Link>
                                            );
                                        })}
                                    </nav>
                                </div>

                                {/* Fane-innholdet injiseres her */}
                                <div className="mt-6">
                                    {children}
                                </div>
                            </>
                        )}
                    </section>
                </div>
            </div>
        </div>
    );
}

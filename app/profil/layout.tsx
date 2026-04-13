"use client";

import { useProfileState } from "@/app/profil/useProfileState";
import { ProfileHeader } from "@/components/profil/ProfileHeader";
import ProfileLayoutSkeleton from "@/components/profil/ProfileLayoutSkeleton";
import { cn } from "@/lib/utils/tw";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";

export default function ProfilLayout({ children }: Readonly<{ children: ReactNode }>) {
    const { card, loading, error } = useProfileState();
    const pathname = usePathname();

    const tabs = [
        { name: "Medlemsdetaljer", href: "/profil" },
        { name: "Banereservasjoner", href: "/profil/reservasjoner" },
        { name: "Resultater", href: "/profil/resultater" },
        { name: "Dugnader", href: "/profil/dugnader" },
    ];

    return (
        <div className="-m-4 min-h-[calc(100%+2rem)] app-bg p-3 text-t-text-body sm:p-4">
            <div className="mx-auto w-full py-12 px-6 sm:py-20 max-w-3xl">
                <div className="space-y-5">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Profil</h1>
                        <p className="mt-1 text-sm text-t-text-secondary">
                            Medlemsinformasjon fra DFS
                        </p>
                    </div>

                    {error === "not_authenticated" && (
                        <div className="space-y-3 py-4 text-center">
                            <p className="text-sm text-t-text-tertiary">
                                Du må logge inn for å se profilen din.
                            </p>
                            <Link href="/logg-inn">Logg inn</Link>
                        </div>
                    )}
                </div>
                {!error && (
                    <>
                        {loading || !card ? (
                            <ProfileLayoutSkeleton />
                        ) : (
                            <>
                                <ProfileHeader card={card} />
                                <div className="mt-2 border-b border-t-glass-divider">
                                    <nav
                                        className="-mb-px flex space-x-6 overflow-x-auto"
                                        aria-label="Tabs"
                                    >
                                        {tabs.map((tab) => {
                                            const isActive = pathname === tab.href;
                                            return (
                                                <Link
                                                    key={tab.name}
                                                    href={tab.href}
                                                    className={cn(
                                                        "whitespace-nowrap border-b-2 px-1 py-3 text-sm font-medium transition-colors",
                                                        isActive
                                                            ? "border-t-primary text-t-text"
                                                            : "border-transparent text-t-text-secondary hover:border-t-glass-divider hover:text-t-text",
                                                    )}
                                                >
                                                    {tab.name}
                                                </Link>
                                            );
                                        })}
                                    </nav>
                                </div>
                            </>
                        )}

                        <div className="mt-6">{children}</div>
                    </>
                )}
            </div>
        </div>
    );
}

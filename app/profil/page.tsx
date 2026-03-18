"use client";

import { useProfileState } from "@/app/profil/useProfileState";
import { MemberInfo } from "@/components/profil/MemberInfo";
import Link from "next/link";

export default function Page() {
    const { card, loading, error } = useProfileState();

    return (
        <div className="-m-4 min-h-[calc(100%+2rem)] app-bg p-3 text-t-text-body sm:p-4">
            <div className="mx-auto w-full max-w-sm py-12 sm:py-20">
                <div className="space-y-5">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Profil</h1>
                        <p className="mt-1 text-sm text-t-text-secondary">
                            Medlemsinformasjon fra DFS
                        </p>
                    </div>

                    <section className="rounded-md border border-t-glass-border bg-t-glass p-5 backdrop-blur-md shadow-[0_10px_28px_var(--t-glass-shadow)]">
                        {loading && (
                            <p className="py-8 text-center text-sm text-t-text-muted">Laster...</p>
                        )}

                        {error === "not_authenticated" && (
                            <div className="space-y-3 py-4 text-center">
                                <p className="text-sm text-t-text-tertiary">
                                    Du må logge inn for å se profilen din.
                                </p>
                                <Link
                                    href="/logg-inn"
                                    className="inline-block rounded-lg border border-t-primary-hover bg-t-primary px-5 py-2 text-sm font-semibold text-t-primary-fg transition-colors hover:bg-t-primary-hover"
                                >
                                    Logg inn
                                </Link>
                            </div>
                        )}

                        {error && error !== "not_authenticated" && (
                            <p className="py-8 text-center text-sm text-t-error">
                                Kunne ikke hente profil. Prøv igjen senere.
                            </p>
                        )}

                        {card && <MemberInfo card={card} />}
                    </section>
                </div>
            </div>
        </div>
    );
}

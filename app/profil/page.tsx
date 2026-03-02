"use client";

import { useProfileState } from "@/app/profil/useProfileState";
import { MemberInfo } from "@/components/profil/MemberInfo";
import Link from "next/link";

export default function Page() {
    const { card, loading, error } = useProfileState();

    return (
        <div className="-m-4 min-h-[calc(100%+2rem)] app-bg p-3 text-[#2f3338] sm:p-4">
            <div className="mx-auto w-full max-w-sm py-12 sm:py-20">
                <div className="space-y-5">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Profil</h1>
                        <p className="mt-1 text-sm text-[#66707a]">Medlemsinformasjon fra DFS</p>
                    </div>

                    <section className="rounded-md border border-white/50 bg-white/48 p-5 backdrop-blur-md shadow-[0_10px_28px_rgba(65,110,158,0.14)]">
                        {loading && (
                            <p className="py-8 text-center text-sm text-[#95a0ab]">Laster...</p>
                        )}

                        {error === "not_authenticated" && (
                            <div className="space-y-3 py-4 text-center">
                                <p className="text-sm text-[#5f6973]">
                                    Du må logge inn for å se profilen din.
                                </p>
                                <Link
                                    href="/logg-inn"
                                    className="inline-block rounded-lg border border-[#8f7648] bg-[#9d8557] px-5 py-2 text-sm font-semibold text-[#f7f3e9] transition-colors hover:bg-[#8f7648]"
                                >
                                    Logg inn
                                </Link>
                            </div>
                        )}

                        {error && error !== "not_authenticated" && (
                            <p className="py-8 text-center text-sm text-[#c44a3a]">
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

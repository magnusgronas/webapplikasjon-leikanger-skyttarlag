"use client";

import { useAuth } from "@/lib/auth/auth-context";
import { useProfileState } from "@/app/profil/useProfileState";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Target, Users, Calendar, Book, FileText, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils/tw";
import { Skeleton } from "@/components/ui/skeleton";

export default function Home() {
    const { loggedIn, loading: authLoading } = useAuth();
    const { card, loading: profileLoading } = useProfileState();

    const actions = [
        {
            title: "Reserver bane",
            href: "/baner",
            icon: Target,
            color: "text-red-400",
            desc: "Finn ledig skive",
        },
        {
            title: "Dugnad",
            href: "/dugnad",
            icon: Users,
            color: "text-green-300",
            desc: "Se dine oppgaver",
        },
        {
            title: "Arrangement",
            href: "/arrangement",
            icon: Calendar,
            color: "text-blue-400",
            desc: "Hva skjer i laget?",
        },
        {
            title: "Dokumentbank",
            href: "/dokumentbank",
            icon: FileText,
            color: "text-purple-300",
            desc: "Reglement og info",
        },
        {
            title: "Loggbok",
            href: "/loggbok",
            icon: Book,
            color: "text-orange-300",
            desc: "Før logg for i dag",
        },
    ];

    if (authLoading) {
        return (
            <div className="mx-auto max-w-5xl space-y-12 pb-12">
                <section className="space-y-4">
                    <Skeleton className="h-32 pb-4" />
                    <Skeleton className="h-10 w-3/4 sm:h-12" />
                    <Skeleton className="h-6 w-1/2" />
                    <Skeleton className="h-32" />
                </section>
                <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {actions.map((i) => (
                        <Skeleton key={i.title} className="h-36 w-full rounded-xl" />
                    ))}
                </section>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-5xl space-y-12 pb-12">
            <div className="flex items-center justify-center h-32 bg-t-glass rounded-xl">
                <h1>Placeholder for infokort</h1>
            </div>
            {/* 1. Welcome Section */}
            <section className="space-y-2">
                {loggedIn && profileLoading ? (
                    <div className="space-y-4">
                        <Skeleton className="h-10 w-3/4 sm:h-12" />
                        <Skeleton className="h-6 w-1/2" />
                    </div>
                ) : (
                    <>
                        <h1 className="font-serif text-3xl tracking-tight sm:text-5xl text-t-text">
                            {loggedIn && card
                                ? `Velkommen tilbake, ${card.name.split(" ")[0]}!`
                                : "Velkommen til Leikanger Skyttarlag"}
                        </h1>
                        <p className="text-lg text-t-text-secondary max-w-2xl">
                            Her har du full oversikt over dine treninger, dugnader og
                            medlemsinformasjon.
                        </p>
                    </>
                )}
                {!loggedIn && (
                    <Button asChild className="mt-4">
                        <Link href="/logg-inn">Logg inn for å se din profil</Link>
                    </Button>
                )}
            </section>

            {/* 2. Quick Actions Grid */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {actions.map((action) => {
                    if (!loggedIn) return null;
                    return (
                        <Link
                            key={action.title}
                            href={action.href}
                            className="active:scale-95 group relative flex flex-col justify-between overflow-hidden rounded-xl border border-t-glass-border bg-t-glass p-6 shadow-sm transition-all duration-75 hover:bg-t-glass-active hover:shadow-xl backdrop-blur-sm"
                        >
                            <div className="flex items-start justify-between">
                                <div
                                    className={cn("rounded-lg p-2 bg-t-glass-inner", action.color)}
                                >
                                    <action.icon className="h-6 w-6" />
                                </div>
                                <ArrowRight className="h-5 w-5 text-t-text-muted opacity-0 -translate-x-2 transition-all group-hover:opacity-100 group-hover:translate-x-0" />
                            </div>
                            <div className="mt-4">
                                <h3 className="font-bold text-t-text text-lg">{action.title}</h3>
                                <p className="text-sm text-t-text-secondary mt-1">{action.desc}</p>
                            </div>
                        </Link>
                    );
                })}
            </section>
            <section>
                <div className="flex items-center justify-center h-32 bg-t-glass rounded-xl">
                    <h1>Placeholder for neste trening? (annet?)</h1>
                </div>
            </section>
        </div>
    );
}

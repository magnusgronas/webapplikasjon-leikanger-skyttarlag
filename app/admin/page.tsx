"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth/auth-context";
import { useProfileState } from "@/app/profil/useProfileState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils/tw";

const Guard = ({ children }: { children: React.ReactNode }) => {
    const { loggedIn, loading: authLoading } = useAuth();
    const { card, loading: profileLoading } = useProfileState();

    const loading = authLoading || profileLoading;
    const isAdmin = loggedIn && Boolean(card?.isAdmin);

    if (loading) return <div className="p-4 text-sm text-t-text-tertiary">Laster...</div>;
    if (!isAdmin) return <div className="p-4 text-sm text-t-error">Ikke tilgang.</div>;

    return <>{children}</>;
};

type AdminCardLinkProps = {
    href: string;
    title: string;
    description: string;
};

const AdminCardLink = ({ href, title, description }: AdminCardLinkProps) => (
    <Link
        href={href}
        className={cn("block rounded-md focus:outline-none focus:ring-2 focus:ring-t-primary/40")}
    >
        <Card className="border border-t-glass-border bg-t-glass backdrop-blur-md transition-colors hover:bg-t-glass-hover">
            <CardHeader>
                <CardTitle className="text-base">{title}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-t-text-secondary">{description}</CardContent>
        </Card>
    </Link>
);

export default function Page() {
    return (
        <Guard>
            <div className="-mx-4 -mt-4 min-h-[calc(100%+2rem)] app-bg p-3 text-t-text-body sm:p-4">
                <div className="mx-auto w-full max-w-280 py-3 sm:py-4 space-y-8">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
                            Administrasjon av Leikanger Skytterlag
                        </h1>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        <AdminCardLink
                            href="/admin/medlemmer"
                            title="Medlemsoversikt"
                            description="Medlemsoversikt og administrasjon i skytterlaget."
                        />
                        <AdminCardLink
                            href="/admin/treningsgrupper"
                            title="Opprett treningsgrupper"
                            description="Opprett en ny treningsgruppe, legg til medlemmer og sett treningsted og tid"
                        />
                        <AdminCardLink
                            href="/dugnad"
                            title="Opprette dugnadsoppgaver"
                            description="Opprett nye dugnadsoppgaver som medlemmer kan melde seg på."
                        />
                        <AdminCardLink
                            href="/dugnad/admin/workload"
                            title="Belastningsoversikt"
                            description="Oversikt over hvem som bidrar mest i skytterlaget."
                        />
                        <AdminCardLink
                            href="/dokumentbank"
                            title="Dokumentbank"
                            description="Last opp, endre, eller slett dokumenter fra skytterlaget."
                        />
                    </div>
                </div>
            </div>
        </Guard>
    );
}

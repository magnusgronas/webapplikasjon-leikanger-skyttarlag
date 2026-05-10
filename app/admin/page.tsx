"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils/tw";
import { ClipboardList, Dumbbell, Files, Info, LucideIcon, Target, Users } from "lucide-react";
import { AdminGuard } from "@/components/admin/AdminGuard";

type AdminCardLinkProps = {
    href: string;
    title: string;
    description: string;
    icon: LucideIcon;
};

const AdminCardLink = ({ href, title, description, icon: Icon }: AdminCardLinkProps) => (
    <Link
        href={href}
        className={cn("block rounded-md focus:outline-none focus:ring-2 focus:ring-t-primary/40")}
    >
        <Card className="border border-t-glass-border bg-t-glass backdrop-blur-md transition-colors hover:bg-t-glass-hover">
            <CardHeader>
                <CardTitle className="text-base flex gap-2 items-center">
                    <Icon />
                    {title}
                </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-t-text-secondary">{description}</CardContent>
        </Card>
    </Link>
);

export default function Page() {
    return (
        <AdminGuard>
            <div className="mx-auto w-full max-w-280 py-3 sm:py-4 space-y-8 text-t-text-body">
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
                        icon={Users}
                    />
                    <AdminCardLink
                        href="/admin/treningsgrupper"
                        title="Opprett treningsgrupper"
                        description="Opprett en ny treningsgruppe, legg til medlemmer og sett treningsted og tid"
                        icon={Target}
                    />
                    <AdminCardLink
                        href="/dugnad"
                        title="Opprette dugnadsoppgaver"
                        description="Opprett nye dugnadsoppgaver som medlemmer kan melde seg på."
                        icon={ClipboardList}
                    />
                    <AdminCardLink
                        href="/dugnad/admin/workload"
                        title="Belastningsoversikt"
                        description="Oversikt over hvem som bidrar mest i skytterlaget."
                        icon={Dumbbell}
                    />
                    <AdminCardLink
                        href="/dokumentbank"
                        title="Dokumentbank"
                        description="Last opp, endre, eller slett dokumenter fra skytterlaget."
                        icon={Files}
                    />
                    <AdminCardLink
                        href="/admin/infobanner"
                        title="Infobanner"
                        description="Administrer beskjeden som vises øverst på forsiden."
                        icon={Info}
                    />
                </div>
            </div>
        </AdminGuard>
    );
}

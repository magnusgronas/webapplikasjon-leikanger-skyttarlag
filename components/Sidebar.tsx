"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth/auth-context";
import { cn } from "@/lib/utils/tw";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { useProfileState } from "@/app/profil/useProfileState";

export const Sidebar = () => {
    const { loggedIn, logout } = useAuth();
    const { card, loading: profileLoading } = useProfileState();

    const showAdminWorkloadLink = loggedIn && !profileLoading && Boolean(card?.isAdmin);

    return (
        <aside className={cn("hidden h-full w-64 flex-col bg-nav p-6 md:flex")}>
            <div className="text-2xl font-title">Leikanger Skyttarlag</div>

            <nav className={cn("mt-6 flex flex-1 flex-col gap-y-1")}>
                <Link href="/">Hjem</Link>
                <Link href="/dugnad">Dugnad</Link>
                <Link href="/dugnad/oppgaver">Dugnadsoppgaver</Link>
                <Link href="/arrangement">Arrangement</Link>
                {showAdminWorkloadLink && (
                    <Link href="/dugnad/admin/workload">Belastningsoversikt</Link>
                )}
                {loggedIn && <Link href="/profil">Profil</Link>}
            </nav>
            <ThemeToggle />

            {loggedIn && (
                <Button
                    variant="outline"
                    size="sm"
                    onClick={logout}
                    className="mt-3 mb-10 self-start"
                >
                    Logg ut
                </Button>
            )}
        </aside>
    );
};

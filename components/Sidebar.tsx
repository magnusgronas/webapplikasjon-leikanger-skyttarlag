"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth/auth-context";
import { cn } from "@/lib/utils/tw";
import { ThemeToggle } from "@/components/theme-toggle";

export const Sidebar = () => {
    const { loggedIn, logout } = useAuth();

    return (
        <aside className={cn("hidden h-full w-64 flex-col bg-nav p-6 md:flex")}>
            <div className="text-2xl font-title">Leikanger Skytterlag</div>

            <nav className={cn("mt-6 flex flex-1 flex-col gap-y-1")}>
                <Link href="/">Hjem</Link>
                <Link href="/dugnad">Dugnad</Link>
                <Link href="/dugnad/oppgaver">Dugnadsoppgaver</Link>
                {loggedIn && <Link href="/profil">Profil</Link>}
            </nav>
            <ThemeToggle />

            {loggedIn && (
                <button
                    type="button"
                    onClick={logout}
                    className="cursor-pointer text-left text-sm text-muted hover:text-foreground"
                >
                    Logg ut
                </button>
            )}
        </aside>
    );
};

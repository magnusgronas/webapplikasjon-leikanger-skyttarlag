"use client";

import { useAuth } from "@/lib/auth/auth-context";
import { cn } from "@/lib/utils/tw";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import NavLinks from "@/components/NavLinks";
import Link from "next/link";

export const Sidebar = () => {
    const { loggedIn, logout } = useAuth();

    return (
        <aside className={cn("hidden h-full w-64 flex-col bg-nav p-6 md:flex")}>
            <Link href="/" className="text-2xl font-title mb-8 hover:opacity-80 transition-opacity">
                Leikanger Skyttarlag
            </Link>

            <nav className="flex-1 overflow-y-auto -mx-2 px-2">
                <NavLinks />
            </nav>

            <div className="mt-auto pt-6 flex flex-col gap-4 border-t">
                <ThemeToggle />
                {loggedIn && (
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={logout}
                        className="w-full"
                    >
                        Logg ut
                    </Button>
                )}
            </div>
        </aside>
    );
};

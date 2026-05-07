"use client";

import Link from "next/link";
import { MobileNav } from "@/components/MobileNav";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth/auth-context";
import { UserCircle } from "lucide-react";

export const Header = () => {
    const { loggedIn, loading } = useAuth();

    return (
        <header className="sticky top-0 z-50 shrink-0 md:max-h-16 bg-t-glass backdrop-blur-xl md:bg-nav md:backdrop-blur-none">
            <div className="flex h-14 md:h-16 items-center px-4 sm:px-8 gap-4 justify-end">
                <div className="flex items-center gap-3 flex-1 overflow-hidden md:hidden">
                    <MobileNav />
                    <div className="text-base font-semibold tracking-tight truncate">
                        Leikanger Skyttarlag
                    </div>
                </div>
                <div>
                    {!loading &&
                        (loggedIn ? (
                            <Link href="/profil">
                                <Button variant="ghost" className="gap-2 px-2 sm:px-3">
                                    <UserCircle className="md:w-6 md:h-6" />
                                    <span className="hidden md:inline font-medium">Min profil</span>
                                </Button>
                            </Link>
                        ) : (
                            <Link href="/logg-inn">
                                <Button variant="default" size="sm">
                                    Logg inn
                                </Button>
                            </Link>
                        ))}
                </div>
            </div>
        </header>
    );
};

"use client";

import Link from "next/link";
import { MobileNav } from "@/components/MobileNav";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth/auth-context";
import { usePathname } from "next/navigation";
import { navLinks } from "@/lib/config/nav";
import { UserCircle } from "lucide-react";

export const Header = () => {
    const { loggedIn, loading } = useAuth();
    const pathname = usePathname();

    const allLinks = navLinks.flatMap((link) =>
        link.children ? [link, ...link.children] : [link],
    );

    const activePage = allLinks.find((link) => pathname === link.href && link.href !== "/");

    return (
        <header className="sticky top-0 z-50 shrink-0 md:max-h-16 bg-t-glass backdrop-blur-xl md:bg-nav md:backdrop-blur-none">
            <div className="flex h-14 md:h-16 items-center justify-between px-4 sm:px-8 gap-4">
                <div className="flex items-center gap-3 flex-1 overflow-hidden md:hidden">
                    <MobileNav />
                    <div className="text-base font-semibold tracking-tight truncate">
                        Leikanger Skyttarlag
                    </div>
                </div>
                <div className="hidden md:flex items-center flex-1">
                    <span className="text-lg font-medium text-muted-foreground">
                        {activePage ? activePage.title : "Leikanger Skyttarlag"}
                    </span>
                </div>
                <div className="flex justify-end shrink-0">
                    {!loading &&
                        (loggedIn ? (
                            <Link href="/profil">
                                <Button variant="ghost" size="sm" className="gap-2 px-2 sm:px-3">
                                    <UserCircle className="w-5 h-5" />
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

"use client";

import { useProfileState } from "@/app/profil/useProfileState";
import { useAuth } from "@/lib/auth/auth-context";
import { navLinks } from "@/lib/config/nav";
import { cn } from "@/lib/utils/tw";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface NavLinksProps {
    onClick?: () => void;
}

export default function NavLinks({ onClick }: NavLinksProps) {
    const pathname = usePathname();
    const { loggedIn } = useAuth();

    const { card, loading: profileLoading } = useProfileState();
    const isAdmin = loggedIn && !profileLoading && Boolean(card?.isAdmin);

    return (
        <nav className="flex flex-col gap-1.5">
            {navLinks.map((link) => {
                if (link.requiresAdmin && !isAdmin) return null;
                if (link.requiresAuth && !loggedIn) return null;

                const isActive = pathname === link.href && link.href !== "/";

                return (
                    <Link
                        key={link.href}
                        href={link.href}
                        onClick={onClick}
                        className={cn(
                            "flex items-center gap-3 rounded-md px-3 py-2 font-medium transition-all",
                            isActive
                                ? "bg-primary text-primary-foreground shadow-sm"
                                : "text-muted-foreground hover:bg-muted hover:text-foreground",
                        )}
                    >
                        <link.icon className="h-4 w-4" />
                        {link.title}
                    </Link>
                );
            })}
        </nav>
    );
}

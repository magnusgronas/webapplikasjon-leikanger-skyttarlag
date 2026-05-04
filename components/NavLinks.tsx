"use client";

import { useProfileState } from "@/app/profil/useProfileState";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion";
import { useAuth } from "@/lib/auth/auth-context";
import { NavLink, navLinks } from "@/lib/config/nav";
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

    const isAuthorized = (link: NavLink) => {
        if (link.requiresAuth && !loggedIn) return false;
        if (link.requiresAdmin && !isAdmin) return false;
        return true;
    };

    const renderLink = (link: NavLink, isSubLink = false) => {
        if (!isAuthorized(link)) return null;

        const isActive = link.href ? pathname === link.href : false;

        return (
            <Link
                key={link.href || link.title}
                href={link.href || "#"}
                onClick={onClick}
                className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-4 md:py-2 text-sm font-medium transition-colors",
                    isSubLink && "ml-2",
                    isActive
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
            >
                {link.icon && <link.icon className={cn("h-4 w-4", isSubLink && "h-3.5 w-3.5")} />}
                {link.title}
            </Link>
        );
    };

    return (
        <nav className="flex flex-col gap-1.5">
            {navLinks.map((link) => {
                if (!isAuthorized(link)) return null;

                if (link.children && link.children.length > 0) {
                    const isAnyChildActive = link.children.some(
                        (child) =>
                            child.href &&
                            (pathname === child.href || pathname.startsWith(`${child.href}/`)),
                    );
                    return (
                        <Accordion
                            type="single"
                            collapsible
                            key={link.title}
                            defaultValue={isAnyChildActive ? link.title : undefined}
                            className="w-full"
                        >
                            <AccordionItem value={link.title} className="border-none">
                                <AccordionTrigger
                                    className={cn(
                                        "flex items-center justify-between gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors hover:no-underline hover:bg-muted text-muted-foreground",
                                        isAnyChildActive && "text-foreground font-semibold",
                                    )}
                                >
                                    <div className="flex items-center gap-3">
                                        {link.icon && <link.icon className="h-4 w-4" />}
                                        {link.title}
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="pb-0 pt-1 flex flex-col gap-1.5 border-l-2 border-muted ml-5 pl-1 mt-1">
                                    {link.children.map((child) => renderLink(child, true))}
                                </AccordionContent>
                            </AccordionItem>
                        </Accordion>
                    );
                }
                return renderLink(link);
            })}
        </nav>
    );
}

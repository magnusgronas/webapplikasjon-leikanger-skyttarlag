"use client";

import Link from "next/link";
import { MobileNav } from "@/components/MobileNav";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth/auth-context";
import { useAutoHideOnScroll } from "@/lib/hooks/useAutoHideOnScroll";
import { useMediaQuery } from "@/lib/hooks/useMediaQuery";
import { cn } from "@/lib/utils/tw";

export const Header = () => {
    const isMobile = useMediaQuery("(max-width: 767px)");
    const isHidden = useAutoHideOnScroll({
        enabled: isMobile,
        scrollTargetId: "app-main-scroll",
    });
    const { loggedIn, loading } = useAuth();

    return (
        <header
            className={cn(
                "overflow-hidden bg-nav transition-[max-height,opacity,transform] duration-200 md:max-h-16",
                isMobile && isHidden
                    ? "pointer-events-none max-h-0 -translate-y-1 opacity-0"
                    : "max-h-14 translate-y-0 opacity-100",
            )}
        >
            <div className={cn("flex h-14 items-center justify-between px-4 sm:px-8 md:h-16")}>
                {isMobile ? (
                    <>
                        <MobileNav />
                        <div className="text-base font-medium">Leikanger Skyttarlag</div>
                        {!loading &&
                            (loggedIn ? (
                                <Link href="/profil">
                                    <Button variant="outline" size="sm">
                                        Profil
                                    </Button>
                                </Link>
                            ) : (
                                <Link href="/logg-inn">
                                    <Button variant="outline" size="sm">
                                        Logg inn
                                    </Button>
                                </Link>
                            ))}
                    </>
                ) : (
                    <>
                        <div className="text-sm">Ting og tang</div>
                        {!loading &&
                            (loggedIn ? (
                                <Link href="/profil">
                                    <Button variant="outline">Profil</Button>
                                </Link>
                            ) : (
                                <Link href="/logg-inn">
                                    <Button variant="outline">Logg inn</Button>
                                </Link>
                            ))}
                    </>
                )}
            </div>
        </header>
    );
};

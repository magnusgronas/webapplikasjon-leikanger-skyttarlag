"use client";

import Link from "next/link";
import { cn } from "@/lib/utils/tw";
import { Button } from "@/components/ui/Button";
import { useAutoHideOnScroll } from "@/lib/hooks/useAutoHideOnScroll";
import { useMediaQuery } from "@/lib/hooks/useMediaQuery";
import { useAuth } from "@/lib/auth/auth-context";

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
                    ? "max-h-0 -translate-y-1 opacity-0 pointer-events-none"
                    : "max-h-14 translate-y-0 opacity-100",
            )}
        >
            <div className={cn("flex h-14 items-center justify-between px-4 sm:px-8 md:h-16")}>
                <div className={cn("flex items-center gap-4")}>
                    <div className="text-sm">Ting og tang</div>
                </div>
                <div className={cn("flex items-center gap-4")}>
                    {!loading &&
                        (loggedIn ? (
                            <Link href="/profil">
                                <Button>Profil</Button>
                            </Link>
                        ) : (
                            <Link href="/logg-inn">
                                <Button>Logg inn</Button>
                            </Link>
                        ))}
                </div>
            </div>
        </header>
    );
};

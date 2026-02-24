"use client";

import { cn } from "@/lib/utils/tw";
import { Button } from "@/components/ui/button";
import { useAutoHideOnScroll } from "@/lib/hooks/useAutoHideOnScroll";
import { useMediaQuery } from "@/lib/hooks/useMediaQuery";
import { ThemeToggle } from "@/components/theme-toggle";
import { MobileNav } from "@/components/MobileNav";

export const Header = () => {
    const isMobile = useMediaQuery("(max-width: 767px)");
    const isHidden = useAutoHideOnScroll({
        enabled: isMobile,
        scrollTargetId: "app-main-scroll",
    });

    return (
        <header
            className={cn(
                "overflow-hidden bg-sidebar transition-[max-height,opacity,transform] duration-200 md:max-h-16",
                isMobile && isHidden
                    ? "max-h-0 -translate-y-1 opacity-0 pointer-events-none"
                    : "max-h-14 translate-y-0 opacity-100",
            )}
        >
            <div className={cn("flex h-14 items-center justify-between px-4 sm:px-8 md:h-16")}>
                <MobileNav />
                {isMobile ? (
                    <div className="text-lg">Leikanger Skyttarlag</div>
                ) : (
                    <>
                        <div className="text-sm">Ting og tang</div>
                        <div className={cn("flex items-center gap-4")}>
                            <ThemeToggle />
                            <Button>Login</Button>
                        </div>
                    </>
                )}
            </div>
        </header>
    );
};

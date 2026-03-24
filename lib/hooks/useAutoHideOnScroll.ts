"use client";

import { useEffect, useRef, useState } from "react";

interface UseAutoHideOnScrollArgs {
    enabled: boolean;
    scrollTargetId: string;
    topThreshold?: number;
    delta?: number;
}

/**
 * Hides UI while the user scrolls down and shows it again near the top or on upward scroll.
 *
 * @param args Hook options for enablement, target element, and scroll thresholds.
 * @returns `true` if the UI should be hidden; otherwise `false`.
 */
export const useAutoHideOnScroll = ({
    enabled,
    scrollTargetId,
    topThreshold = 8,
    delta = 4,
}: UseAutoHideOnScrollArgs) => {
    const [isHidden, setIsHidden] = useState(false);
    const lastY = useRef(0);

    useEffect(() => {
        if (!enabled) return;

        const scrollEl = document.getElementById(scrollTargetId);
        if (!scrollEl) return;
        lastY.current = scrollEl.scrollTop;

        const BOTTOM_GUARD = 60;

        const onScroll = () => {
            const y = scrollEl.scrollTop;
            const diff = y - lastY.current;

            if (y <= topThreshold) {
                setIsHidden((prev) => (prev ? false : prev));
                lastY.current = y;
                return;
            }

            if (Math.abs(diff) <= delta) return;

            const nextHidden = diff > 0;

            if (!nextHidden) {
                const remaining = scrollEl.scrollHeight - scrollEl.clientHeight - y;
                if (remaining < BOTTOM_GUARD) {
                    lastY.current = y;
                    return;
                }
            }

            setIsHidden((prev) => (prev === nextHidden ? prev : nextHidden));
            lastY.current = y;
        };

        scrollEl.addEventListener("scroll", onScroll, { passive: true });
        return () => scrollEl.removeEventListener("scroll", onScroll);
    }, [enabled, scrollTargetId, topThreshold, delta]);

    return isHidden;
};

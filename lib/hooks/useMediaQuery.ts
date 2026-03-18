"use client";

import { useEffect, useState } from "react";

/**
 * Tracks whether the current window matches a media query.
 *
 * @param query Media query string.
 * @returns `true` if the query currently matches; otherwise `false`.
 */
export const useMediaQuery = (query: string) => {
    const [matches, setMatches] = useState(false);

    useEffect(() => {
        const mq = window.matchMedia(query);
        const onChange = () => setMatches(mq.matches);
        onChange();
        mq.addEventListener("change", onChange);
        return () => mq.removeEventListener("change", onChange);
    }, [query]);

    return matches;
};

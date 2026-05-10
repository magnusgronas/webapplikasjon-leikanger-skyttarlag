import React from "react";

/**
 * Detects URLs in text and returns an array of strings and clickable anchor tags.
 */
export const renderContentWithLinks = (
    text: string,
    linkClassName: string = "underline underline-offset-2 hover:opacity-70 transition-opacity font-medium break-all",
) => {
    if (!text) return null;

    // Regex to match URLs starting with http or https
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const parts = text.split(urlRegex);

    return parts.map((part, i) => {
        if (part.match(urlRegex)) {
            return (
                <a
                    key={i}
                    href={part}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClassName}
                >
                    {part}
                </a>
            );
        }
        return part;
    });
};

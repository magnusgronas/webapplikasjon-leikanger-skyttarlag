"use client";

import { useState } from "react";
import type { CalendarEvent } from "@/app/arrangement/data";
import { cn } from "@/lib/utils/tw";

export type EventStatus = "registered" | "open" | "pending" | "closed" | "phone";

export const getEventStatus = (event: CalendarEvent): EventStatus => {
    if (event.currentUserRegistered) return "registered";
    if (event.unregisterPhone) return "phone";

    const now = new Date();

    if (event.registrationUrl) {
        if (event.registrationFrom && new Date(event.registrationFrom) > now) return "pending";
        if (event.registrationTo && new Date(event.registrationTo) < now) return "closed";
        return "open";
    }

    if (event.registrationTo && new Date(event.registrationTo) > now) return "pending";
    return "closed";
};

const STATUS_LABELS: Record<EventStatus, string> = {
    registered: "P\u00e5meldt",
    open: "\u00c5pen",
    pending: "Ikke \u00e5pnet",
    closed: "Stengt",
    phone: "Tlf.",
};

const STATUS_STYLES: Record<EventStatus, string> = {
    registered: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
    open: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
    pending: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300",
    closed: "bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400",
    phone: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
};

const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString("nb-NO", { day: "numeric", month: "short", year: "numeric" });
};

const sameDay = (a: string, b: string) => a.slice(0, 10) === b.slice(0, 10);

const formatDateRange = (start: string, end: string | null | undefined) => {
    if (!end || sameDay(start, end)) return formatDate(start);
    return `${formatDate(start)} – ${formatDate(end)}`;
};

const hasCoord = (c: { lat: number; lng: number }) => c.lat !== 0 || c.lng !== 0;

const buildOsmUrl = (lat: number, lng: number) =>
    `https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.02},${lat - 0.01},${lng + 0.02},${lat + 0.01}&layer=mapnik&marker=${lat},${lng}`;

const buildDirectionsUrl = (
    dest: { lat: number; lng: number },
    origin?: { lat: number; lng: number } | null,
) => {
    const base = `https://www.google.com/maps/dir/?api=1&destination=${dest.lat},${dest.lng}`;
    return origin ? `${base}&origin=${origin.lat},${origin.lng}` : base;
};

const DFS_ORIGIN = "https://mittdfs.no";

const absolutize = (path: string) => (path.startsWith("http") ? path : `${DFS_ORIGIN}${path}`);

interface EventCardProps {
    event: CalendarEvent;
    submitting: boolean;
    distanceKm?: number;
    userCoord?: { lat: number; lng: number } | null;
    onRegister: (e: CalendarEvent) => void;
    onUnregister: (e: CalendarEvent) => void;
}

export const EventCard = ({
    event,
    submitting,
    distanceKm,
    userCoord,
    onRegister,
    onUnregister,
}: EventCardProps) => {
    const status = getEventStatus(event);
    const [showMap, setShowMap] = useState(false);
    const showPin = hasCoord(event.coordinate);

    return (
        <div className="overflow-hidden rounded-md border border-t-glass-border bg-t-glass backdrop-blur-md">
            <div className="p-4">
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                        <h3 className="truncate font-medium text-t-text">{event.name}</h3>
                        <p className="mt-0.5 text-sm text-t-text-secondary">
                            {formatDateRange(event.startTime, event.endTime)} &middot;{" "}
                            {event.organizer}
                            {distanceKm !== undefined && (
                                <span className="text-t-text-tertiary">
                                    {" "}
                                    &middot; ~{distanceKm} km
                                </span>
                            )}
                        </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                        {showPin && (
                            <button
                                type="button"
                                onClick={() => setShowMap(!showMap)}
                                aria-label="Vis kart"
                                className={cn(
                                    "flex h-7 w-7 items-center justify-center rounded-full text-sm transition-colors",
                                    showMap
                                        ? "bg-t-primary/10 text-t-primary"
                                        : "text-t-text-hint hover:bg-t-glass-hover hover:text-t-text-tertiary",
                                )}
                            >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                                    <path
                                        d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7Zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z"
                                        fill="currentColor"
                                    />
                                </svg>
                            </button>
                        )}
                        <span
                            className={cn(
                                "rounded-full px-2.5 py-0.5 text-xs font-medium",
                                STATUS_STYLES[status],
                            )}
                        >
                            {STATUS_LABELS[status]}
                        </span>
                    </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-sm text-t-text-tertiary">
                        {event.registeredCount} p&aring;meldte &middot;{" "}
                        {event.categories.length > 0
                            ? event.categories.join(" · ")
                            : event.eventType}
                        {event.unregisterPhone && (
                            <>
                                {" "}
                                &middot;{" "}
                                <a
                                    href={`tel:${event.unregisterPhone}`}
                                    className="text-t-primary hover:underline"
                                >
                                    Tlf: {event.unregisterPhone}
                                </a>
                            </>
                        )}
                    </span>

                    <div className="flex shrink-0 items-center gap-1.5">
                        {event.infoUrl && (
                            <a
                                href={absolutize(event.infoUrl)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded px-2.5 py-1 text-sm text-t-text-tertiary hover:bg-t-glass-hover hover:text-t-text"
                            >
                                Info
                            </a>
                        )}

                        {event.liveLink && (
                            <a
                                href={event.liveLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded px-2.5 py-1 text-sm text-t-text-tertiary hover:bg-t-glass-hover hover:text-t-text"
                            >
                                Live
                            </a>
                        )}

                        {status === "registered" && (
                            <button
                                type="button"
                                disabled={submitting}
                                onClick={() => onUnregister(event)}
                                className="rounded-md border border-t-error/30 px-3 py-1.5 text-sm text-t-error hover:bg-t-error/10 disabled:opacity-50"
                            >
                                Meld av
                            </button>
                        )}

                        {status === "open" && (
                            <button
                                type="button"
                                onClick={() => onRegister(event)}
                                className="rounded-md bg-t-primary px-3.5 py-1.5 text-sm font-medium text-t-primary-fg shadow-sm hover:bg-t-primary-hover"
                            >
                                Meld p&aring;
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {showMap && (
                <div className="border-t border-t-glass-divider">
                    <iframe
                        title={`Kart: ${event.name}`}
                        src={buildOsmUrl(event.coordinate.lat, event.coordinate.lng)}
                        className="h-48 w-full sm:h-56"
                        loading="lazy"
                    />
                    <div className="flex items-center gap-2 px-4 py-2.5">
                        {distanceKm !== undefined && (
                            <span className="text-xs text-t-text-tertiary">
                                ~{distanceKm} km fra deg
                            </span>
                        )}
                        <a
                            href={buildDirectionsUrl(event.coordinate, userCoord)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ml-auto rounded-md bg-t-primary px-3 py-1.5 text-xs font-medium text-t-primary-fg hover:bg-t-primary-hover"
                        >
                            Veibeskrivelse
                        </a>
                    </div>
                </div>
            )}
        </div>
    );
};

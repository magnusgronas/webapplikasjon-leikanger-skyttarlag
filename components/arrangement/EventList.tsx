"use client";

import { useMemo, useState } from "react";
import type { CalendarEvent } from "@/app/arrangement/data";
import { cn } from "@/lib/utils/tw";

const PAGE_SIZE = 10;

interface EventListProps {
    events: CalendarEvent[];
    loading: boolean;
    submitting: boolean;
    onRegister: (event: CalendarEvent) => void;
    onUnregister: (event: CalendarEvent) => void;
}

type EventStatus = "registered" | "open" | "closed" | "phone";

const isRegistrationOpen = (event: CalendarEvent): boolean => {
    if (!event.registrationUrl) return false;
    const now = new Date();
    if (event.registrationFrom && new Date(event.registrationFrom) > now) return false;
    if (event.registrationTo && new Date(event.registrationTo) < now) return false;
    return true;
};

const getStatus = (event: CalendarEvent): EventStatus => {
    if (event.currentUserRegistered) return "registered";
    if (event.unregisterPhone) return "phone";
    if (isRegistrationOpen(event)) return "open";
    return "closed";
};

const STATUS_LABELS: Record<EventStatus, string> = {
    registered: "Påmeldt",
    open: "Åpen",
    closed: "Stengt",
    phone: "Tlf.",
};

const STATUS_STYLES: Record<EventStatus, string> = {
    registered: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
    open: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
    closed: "bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400",
    phone: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
};

const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString("nb-NO", { day: "numeric", month: "short", year: "numeric" });
};

const EventCard = ({
    event,
    submitting,
    onRegister,
    onUnregister,
}: {
    event: CalendarEvent;
    submitting: boolean;
    onRegister: (e: CalendarEvent) => void;
    onUnregister: (e: CalendarEvent) => void;
}) => {
    const status = getStatus(event);

    return (
        <div className="rounded-md border border-t-glass-border bg-t-glass p-4 backdrop-blur-md">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                    <h3 className="truncate font-medium text-t-text">{event.name}</h3>
                    <p className="mt-0.5 text-sm text-t-text-secondary">
                        {formatDate(event.startTime)} &middot; {event.organizer}
                    </p>
                </div>
                <span
                    className={cn(
                        "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium",
                        STATUS_STYLES[status],
                    )}
                >
                    {STATUS_LABELS[status]}
                </span>
            </div>

            <div className="mt-3 flex items-center justify-between">
                <span className="text-sm text-t-text-tertiary">
                    {event.registeredCount} påmeldte &middot; {event.eventType}
                </span>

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
                        className="rounded-md bg-t-primary px-3 py-1.5 text-sm font-medium text-t-primary-fg hover:bg-t-primary-hover"
                    >
                        Meld på
                    </button>
                )}

                {status === "phone" && event.unregisterPhone && (
                    <span className="text-xs text-t-text-hint">Tlf: {event.unregisterPhone}</span>
                )}
            </div>
        </div>
    );
};

const Pagination = ({
    page,
    totalPages,
    onPage,
}: {
    page: number;
    totalPages: number;
    onPage: (p: number) => void;
}) => {
    if (totalPages <= 1) return null;

    return (
        <div className="flex items-center justify-center gap-1">
            <button
                type="button"
                disabled={page === 1}
                onClick={() => onPage(page - 1)}
                className="rounded-md px-2.5 py-1.5 text-sm text-t-text-secondary hover:bg-t-glass-hover disabled:opacity-30"
            >
                &lsaquo;
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                    key={p}
                    type="button"
                    onClick={() => onPage(p)}
                    className={cn(
                        "rounded-md px-3 py-1.5 text-sm transition-colors",
                        p === page
                            ? "bg-t-primary text-t-primary-fg"
                            : "text-t-text-secondary hover:bg-t-glass-hover",
                    )}
                >
                    {p}
                </button>
            ))}
            <button
                type="button"
                disabled={page === totalPages}
                onClick={() => onPage(page + 1)}
                className="rounded-md px-2.5 py-1.5 text-sm text-t-text-secondary hover:bg-t-glass-hover disabled:opacity-30"
            >
                &rsaquo;
            </button>
        </div>
    );
};

export const EventList = ({
    events,
    loading,
    submitting,
    onRegister,
    onUnregister,
}: EventListProps) => {
    const [page, setPage] = useState(1);

    const totalPages = Math.max(1, Math.ceil(events.length / PAGE_SIZE));
    const safePage = Math.min(page, totalPages);

    const pageEvents = useMemo(
        () => events.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
        [events, safePage],
    );

    // reset to page 1 when events change (tab/filter switch)
    const [prevLen, setPrevLen] = useState(events.length);
    if (events.length !== prevLen) {
        setPrevLen(events.length);
        if (page !== 1) setPage(1);
    }

    if (loading) {
        return (
            <div className="space-y-3">
                {Array.from({ length: 4 }, (_, i) => (
                    <div key={i} className="h-24 animate-pulse rounded-md bg-t-glass-field" />
                ))}
            </div>
        );
    }

    if (events.length === 0) {
        return <p className="text-sm text-t-text-tertiary">Ingen arrangementer funnet.</p>;
    }

    return (
        <div className="space-y-3">
            {pageEvents.map((event) => (
                <EventCard
                    key={`${event.eventId}-${event.arrType}`}
                    event={event}
                    submitting={submitting}
                    onRegister={onRegister}
                    onUnregister={onUnregister}
                />
            ))}
            <Pagination page={safePage} totalPages={totalPages} onPage={setPage} />
        </div>
    );
};

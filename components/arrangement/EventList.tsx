"use client";

import { useMemo, useState } from "react";
import type { CalendarEvent } from "@/app/arrangement/data";
import { EventCard } from "@/components/arrangement/EventCard";
import { CustomPagination } from "@/components/ui/custom-pagination";

const PAGE_SIZE = 10;

interface EventListProps {
    events: CalendarEvent[];
    loading: boolean;
    submitting: boolean;
    distanceMap?: Map<number, number>;
    userCoord?: { lat: number; lng: number } | null;
    onRegister: (event: CalendarEvent) => void;
    onUnregister: (event: CalendarEvent) => void;
}

export const EventList = ({
    events,
    loading,
    submitting,
    distanceMap,
    userCoord,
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
                    distanceKm={distanceMap?.get(event.eventId)}
                    userCoord={userCoord}
                    onRegister={onRegister}
                    onUnregister={onUnregister}
                />
            ))}
            <CustomPagination page={safePage} totalPages={totalPages} onPage={setPage} />
        </div>
    );
};

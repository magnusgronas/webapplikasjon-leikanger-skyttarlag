"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { CalendarEvent, EventDetail, EventTab, TargetSlot } from "@/app/arrangement/data";
import { useGeolocation } from "@/lib/hooks/useGeolocation";
import { haversineKm } from "@/lib/utils/distance";

const todayStr = () => new Date().toISOString().slice(0, 10);
const monthLater = () => {
    const d = new Date();
    d.setMonth(d.getMonth() + 1);
    return d.toISOString().slice(0, 10);
};

const CLOSED_CACHE_KEY = "closed-event-ids";
const CACHE_TTL_MS = 1000 * 60 * 60 * 24;

interface ClosedEntry {
    id: number;
    at: number;
}

const getClosedCache = (): Set<number> => {
    try {
        const raw = localStorage.getItem(CLOSED_CACHE_KEY);
        if (!raw) return new Set();
        const entries = JSON.parse(raw) as ClosedEntry[];
        const now = Date.now();
        const valid = entries.filter((e) => now - e.at < CACHE_TTL_MS);
        if (valid.length !== entries.length) {
            localStorage.setItem(CLOSED_CACHE_KEY, JSON.stringify(valid));
        }
        return new Set(valid.map((e) => e.id));
    } catch {
        return new Set();
    }
};

const addClosedId = (id: number) => {
    try {
        const raw = localStorage.getItem(CLOSED_CACHE_KEY);
        const entries: ClosedEntry[] = raw ? (JSON.parse(raw) as ClosedEntry[]) : [];
        if (!entries.some((e) => e.id === id)) {
            entries.push({ id, at: Date.now() });
        }
        localStorage.setItem(CLOSED_CACHE_KEY, JSON.stringify(entries));
    } catch {
        /* noop */
    }
};

const markClosed = (events: CalendarEvent[]): CalendarEvent[] => {
    const cached = getClosedCache();
    if (cached.size === 0) return events;
    return events.map((e) =>
        cached.has(e.eventId) ? { ...e, registrationUrl: null, registrationTo: null } : e,
    );
};

const json = async <T>(url: string, init?: RequestInit): Promise<T | null> => {
    try {
        const res = await fetch(url, { cache: "no-store", ...init });
        if (!res.ok) return null;
        return (await res.json()) as T;
    } catch {
        return null;
    }
};

export const useEventState = () => {
    const [tab, setTab] = useState<EventTab>("all");
    const [dateFrom, setDateFrom] = useState(todayStr);
    const [dateTo, setDateTo] = useState(monthLater);
    const [nearMe, setNearMe] = useState(false);
    const [events, setEvents] = useState<CalendarEvent[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const geo = useGeolocation(nearMe);
    const activeTab = nearMe ? "all" : tab;

    const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
    const [eventDetail, setEventDetail] = useState<EventDetail | null>(null);
    const [slots, setSlots] = useState<TargetSlot[]>([]);
    const [loadingDetail, setLoadingDetail] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const fetchEvents = useCallback(async () => {
        setLoading(true);
        setError("");

        const params = new URLSearchParams({ tab: activeTab, dateFrom, dateTo });
        const data = await json<{ events: CalendarEvent[] }>(`/api/events?${params}`);

        if (!data) {
            setError("Kunne ikke laste arrangementer.");
            setEvents([]);
        } else {
            setEvents(markClosed(data.events));
        }

        setLoading(false);
    }, [activeTab, dateFrom, dateTo]);

    useEffect(() => {
        let cancelled = false;

        void (async () => {
            if (cancelled) return;
            setLoading(true);
            setEvents([]);
            setError("");

            const params = new URLSearchParams({ tab: activeTab, dateFrom, dateTo });
            const data = await json<{ events: CalendarEvent[] }>(`/api/events?${params}`);
            if (cancelled) return;

            if (!data) {
                setError("Kunne ikke laste arrangementer.");
            } else {
                setEvents(markClosed(data.events));
            }
            setLoading(false);
        })();

        return () => {
            cancelled = true;
        };
    }, [activeTab, dateFrom, dateTo]);

    const openRegistration = async (event: CalendarEvent) => {
        setSelectedEvent(event);
        setEventDetail(null);
        setSlots([]);
        setLoadingDetail(true);

        const detail = await json<EventDetail>(
            `/api/events/${event.eventId}?arrType=${event.arrType}`,
        );
        setEventDetail(detail);
        setLoadingDetail(false);

        if (!detail || detail.registrationClosed) {
            addClosedId(event.eventId);
            setEvents((prev) =>
                prev.map((e) =>
                    e.eventId === event.eventId
                        ? { ...e, registrationUrl: null, registrationTo: null }
                        : e,
                ),
            );
        }
    };

    const loadGroup = async (groupId: number, exerciseId?: string, date?: string) => {
        if (!selectedEvent) return;
        setSlots([]);
        setLoadingDetail(true);

        const params = new URLSearchParams({ arrType: selectedEvent.arrType });
        if (exerciseId && date) {
            params.set("exerciseId", exerciseId);
            params.set("date", date);
        }

        const data = await json<{ slots: TargetSlot[] }>(
            `/api/events/${selectedEvent.eventId}/groups/${groupId}?${params}`,
        );
        setSlots(data?.slots ?? []);
        setLoadingDetail(false);
    };

    const register = async (
        targetId: string,
        groupId: number,
        exerciseId?: string,
        date?: string,
        gunClassCode?: string,
    ) => {
        if (!selectedEvent) return false;
        setSubmitting(true);

        const body: Record<string, unknown> = {
            arrType: selectedEvent.arrType,
            groupId,
            targetId,
            gunClassCode,
        };
        if (exerciseId && date) {
            body.exerciseId = exerciseId;
            body.date = date;
        }

        const data = await json<{ status: string }>(
            `/api/events/${selectedEvent.eventId}/register`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            },
        );

        setSubmitting(false);

        if (data?.status === "registered") {
            setSelectedEvent(null);
            void fetchEvents();
            return true;
        }
        return false;
    };

    const unregister = async (event: CalendarEvent) => {
        setSubmitting(true);

        const data = await json<{ status: string }>(`/api/events/${event.eventId}/unregister`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ arrType: event.arrType }),
        });

        setSubmitting(false);

        if (data?.status === "unregistered") {
            void fetchEvents();
            return true;
        }
        return false;
    };

    const closeModal = () => {
        setSelectedEvent(null);
        setEventDetail(null);
        setSlots([]);
    };

    const isValidCoord = (c: { lat: number; lng: number }) => c.lat !== 0 || c.lng !== 0;

    const distanceMap = useMemo(() => {
        if (!geo.coord) return new Map<number, number>();
        const map = new Map<number, number>();
        for (const e of events) {
            if (isValidCoord(e.coordinate)) {
                map.set(e.eventId, Math.round(haversineKm(geo.coord, e.coordinate)));
            }
        }
        return map;
    }, [events, geo.coord]);

    const sortedEvents = useMemo(() => {
        const from = dateFrom ? new Date(dateFrom).getTime() : 0;
        const filtered = events.filter((e) => new Date(e.startTime).getTime() >= from);

        if (nearMe && geo.coord) {
            return filtered.sort((a, b) => {
                const da = distanceMap.get(a.eventId) ?? Infinity;
                const db = distanceMap.get(b.eventId) ?? Infinity;
                return da - db;
            });
        }

        return filtered.sort((a, b) => a.startTime.localeCompare(b.startTime));
    }, [events, dateFrom, nearMe, geo.coord, distanceMap]);

    return {
        tab,
        setTab,
        dateFrom,
        setDateFrom,
        dateTo,
        setDateTo,
        nearMe,
        setNearMe,
        geoLoading: geo.loading,
        geoDenied: geo.denied,
        userCoord: geo.coord,
        distanceMap,
        events: sortedEvents,
        loading,
        error,
        selectedEvent,
        eventDetail,
        slots,
        loadingDetail,
        submitting,
        openRegistration,
        loadGroup,
        register,
        unregister,
        closeModal,
    };
};

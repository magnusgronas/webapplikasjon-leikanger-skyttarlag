"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { CalendarEvent, EventDetail, EventTab, TargetSlot } from "@/app/arrangement/data";
import { getEventStatus } from "@/components/arrangement/EventCard";
import type { CalendarFilter } from "@/lib/dfs/parse-calendar";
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

interface JsonOk<T> {
    ok: true;
    data: T;
}

interface JsonErr {
    ok: false;
    status: number;
    error: string | null;
}

const json = async <T>(url: string, init?: RequestInit): Promise<JsonOk<T> | JsonErr> => {
    try {
        const res = await fetch(url, { cache: "no-store", ...init });
        if (!res.ok) {
            let err: string | null = null;
            try {
                const body = (await res.json()) as { error?: unknown };
                if (typeof body.error === "string") err = body.error;
            } catch {
                /* noop */
            }
            return { ok: false, status: res.status, error: err };
        }
        return { ok: true, data: (await res.json()) as T };
    } catch {
        return { ok: false, status: 0, error: null };
    }
};

const isSessionExpired = (res: { ok: false; status: number; error: string | null }) =>
    res.status === 403 && res.error === "dfs_session_expired";

export const useEventState = () => {
    const [tab, setTab] = useState<EventTab>("all");
    const [dateFrom, setDateFrom] = useState(todayStr);
    const [dateTo, setDateTo] = useState(monthLater);
    const [nearMe, setNearMe] = useState(false);
    const [search, setSearch] = useState("");
    const [includeLocalEvents, setIncludeLocalEvents] = useState(false);
    const [statusFilter, setStatusFilter] = useState("all");
    const [gunRegionId, setGunRegionId] = useState("");
    const [exercise, setExercise] = useState("");
    const [filters, setFilters] = useState<CalendarFilter[]>([]);
    const [events, setEvents] = useState<CalendarEvent[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [sessionExpired, setSessionExpired] = useState(false);

    const geo = useGeolocation(nearMe);
    const activeTab = nearMe ? "all" : tab;

    useEffect(() => {
        let cancelled = false;
        void (async () => {
            const res = await json<{ filters: CalendarFilter[] }>("/api/events/filters");
            if (cancelled || !res.ok) return;
            setFilters(res.data.filters);
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
    const [eventDetail, setEventDetail] = useState<EventDetail | null>(null);
    const [slots, setSlots] = useState<TargetSlot[]>([]);
    const [loadingDetail, setLoadingDetail] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const buildQuery = useCallback(() => {
        const params = new URLSearchParams({ tab: activeTab, dateFrom, dateTo });
        if (includeLocalEvents) params.set("includeLocalEvents", "true");
        if (gunRegionId) params.set("gunRegionId", gunRegionId);
        if (exercise) params.set("exercise", exercise);
        return params;
    }, [activeTab, dateFrom, dateTo, includeLocalEvents, gunRegionId, exercise]);

    const fetchEvents = useCallback(async () => {
        setLoading(true);
        setError("");
        setSessionExpired(false);

        const res = await json<{ events: CalendarEvent[] }>(`/api/events?${buildQuery()}`);

        if (res.ok) {
            setEvents(markClosed(res.data.events));
        } else if (isSessionExpired(res)) {
            setSessionExpired(true);
            setEvents([]);
        } else {
            setError("Kunne ikke laste arrangementer.");
            setEvents([]);
        }

        setLoading(false);
    }, [buildQuery]);

    useEffect(() => {
        let cancelled = false;

        void (async () => {
            if (cancelled) return;
            setLoading(true);
            setEvents([]);
            setError("");
            setSessionExpired(false);

            const res = await json<{ events: CalendarEvent[] }>(`/api/events?${buildQuery()}`);
            if (cancelled) return;

            if (res.ok) {
                setEvents(markClosed(res.data.events));
            } else if (isSessionExpired(res)) {
                setSessionExpired(true);
            } else {
                setError("Kunne ikke laste arrangementer.");
            }
            setLoading(false);
        })();

        return () => {
            cancelled = true;
        };
    }, [buildQuery]);

    const openRegistration = async (event: CalendarEvent) => {
        setSelectedEvent(event);
        setEventDetail(null);
        setSlots([]);
        setLoadingDetail(true);

        const res = await json<EventDetail>(
            `/api/events/${event.eventId}?arrType=${event.arrType}`,
        );
        const detail = res.ok ? res.data : null;
        if (!res.ok && isSessionExpired(res)) {
            setSessionExpired(true);
            setSelectedEvent(null);
            setLoadingDetail(false);
            return;
        }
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

        const res = await json<{ slots: TargetSlot[] }>(
            `/api/events/${selectedEvent.eventId}/groups/${groupId}?${params}`,
        );
        if (!res.ok && isSessionExpired(res)) {
            setSessionExpired(true);
            setSelectedEvent(null);
            setLoadingDetail(false);
            return;
        }
        setSlots(res.ok ? res.data.slots : []);
        setLoadingDetail(false);
    };

    const register = async (
        targetId: string,
        groupId: number,
        exerciseId?: string,
        date?: string,
        gunClassCode?: string,
        skytterId?: string,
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
        if (skytterId) body.skytterId = skytterId;

        const res = await json<{ status: string }>(
            `/api/events/${selectedEvent.eventId}/register`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            },
        );

        setSubmitting(false);

        if (!res.ok && isSessionExpired(res)) {
            setSessionExpired(true);
            setSelectedEvent(null);
            return false;
        }
        if (res.ok && res.data.status === "registered") {
            setSelectedEvent(null);
            void fetchEvents();
            return true;
        }
        return false;
    };

    const unregister = async (event: CalendarEvent) => {
        setSubmitting(true);

        const res = await json<{ status: string }>(`/api/events/${event.eventId}/unregister`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ arrType: event.arrType }),
        });

        setSubmitting(false);

        if (!res.ok && isSessionExpired(res)) {
            setSessionExpired(true);
            return false;
        }
        if (res.ok && res.data.status === "unregistered") {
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
        const from = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : 0;
        const q = search.trim().toLowerCase();
        const to = dateTo ? new Date(`${dateTo}T23:59:59.999`).getTime() : Infinity;

        const MAX_DURATION_MS = 365 * 24 * 60 * 60 * 1000;
        const filtered = events.filter((e) => {
            const start = new Date(e.startTime).getTime();
            const end = e.endTime ? new Date(e.endTime).getTime() : start;
            if (end - start > MAX_DURATION_MS) return false;
            if (end < from) return false;
            if (start > to) return false;
            if (q && !`${e.name} ${e.organizer}`.toLowerCase().includes(q)) return false;
            if (statusFilter !== "all" && getEventStatus(e) !== statusFilter) return false;
            return true;
        });

        if (nearMe && geo.coord) {
            return filtered.sort((a, b) => {
                const da = distanceMap.get(a.eventId) ?? Infinity;
                const db = distanceMap.get(b.eventId) ?? Infinity;
                return da - db;
            });
        }

        return filtered.sort((a, b) => a.startTime.localeCompare(b.startTime));
    }, [events, dateFrom, dateTo, search, statusFilter, nearMe, geo.coord, distanceMap]);

    return {
        tab,
        setTab,
        dateFrom,
        setDateFrom,
        dateTo,
        setDateTo,
        nearMe,
        setNearMe,
        search,
        setSearch,
        includeLocalEvents,
        setIncludeLocalEvents,
        statusFilter,
        setStatusFilter,
        gunRegionId,
        setGunRegionId,
        exercise,
        setExercise,
        filters,
        geoLoading: geo.loading,
        geoDenied: geo.denied,
        userCoord: geo.coord,
        distanceMap,
        events: sortedEvents,
        loading,
        error,
        sessionExpired,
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

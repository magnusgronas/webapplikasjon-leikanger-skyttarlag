"use client";

import { useCallback, useMemo, useState } from "react";
import useSWR from "swr";
import type { CalendarEvent, EventDetail, EventTab, TargetSlot } from "@/app/arrangement/data";
import { getEventStatus } from "@/components/arrangement/EventCard";
import type { CalendarFilter } from "@/lib/dfs/parse-calendar";
import { useGeolocation } from "@/lib/hooks/useGeolocation";
import { haversineKm } from "@/lib/utils/distance";
import { FetcherError } from "@/lib/utils/fetcher";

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

const isSessionExpiredError = (error: unknown): boolean => {
    if (!(error instanceof FetcherError)) return false;
    if (error.status !== 403) return false;
    const info = error.info as { error?: unknown } | null;
    return info?.error === "dfs_session_expired";
};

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

    const geo = useGeolocation(nearMe);
    const activeTab = nearMe ? "all" : tab;

    const { data: filtersData } = useSWR<{ filters: CalendarFilter[] }>("/api/events/filters");
    const filters = filtersData?.filters || [];

    const buildQuery = useCallback(() => {
        const params = new URLSearchParams({ tab: activeTab, dateFrom, dateTo });
        if (includeLocalEvents) params.set("includeLocalEvents", "true");
        if (gunRegionId) params.set("gunRegionId", gunRegionId);
        if (exercise) params.set("exercise", exercise);
        return params.toString();
    }, [activeTab, dateFrom, dateTo, includeLocalEvents, gunRegionId, exercise]);

    const {
        data: eventsData,
        isLoading: loadingEvents,
        error: eventsError,
        mutate: mutateEvents,
    } = useSWR<{ events: CalendarEvent[] }>(`/api/events?${buildQuery()}`);
    const rawEvents = useMemo(() => eventsData?.events || [], [eventsData]);
    const events = useMemo(() => markClosed(rawEvents), [rawEvents]);

    const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);

    const {
        data: eventDetail,
        isLoading: loadingDetail,
        error: detailError,
    } = useSWR<EventDetail>(
        selectedEvent
            ? `/api/events/${selectedEvent.eventId}?arrType=${selectedEvent.arrType}`
            : null,
        {
            onSuccess: (detail) => {
                if (detail.registrationClosed && selectedEvent) {
                    addClosedId(selectedEvent.eventId);
                    void mutateEvents();
                }
            },
        },
    );

    const [groupParams, setGroupParams] = useState<{
        groupId: number;
        exerciseId?: string;
        date?: string;
    } | null>(null);
    const {
        data: slotsData,
        isLoading: loadingSlots,
        error: slotsError,
    } = useSWR<{ slots: TargetSlot[] }>(
        selectedEvent && groupParams
            ? `/api/events/${selectedEvent.eventId}/groups/${groupParams.groupId}?${new URLSearchParams(
                  {
                      arrType: selectedEvent.arrType,
                      ...(groupParams.exerciseId ? { exerciseId: groupParams.exerciseId } : {}),
                      ...(groupParams.date ? { date: groupParams.date } : {}),
                  },
              ).toString()}`
            : null,
    );
    const slots = slotsData?.slots || [];

    const [submitMutationError, setSubmitMutationError] = useState<unknown>(null);
    const [submitting, setSubmitting] = useState(false);

    const sessionExpired =
        isSessionExpiredError(eventsError) ||
        isSessionExpiredError(detailError) ||
        isSessionExpiredError(slotsError) ||
        isSessionExpiredError(submitMutationError);

    const error =
        !sessionExpired && eventsError ? "Kunne ikke laste arrangementer." : "";

    const openRegistration = (event: CalendarEvent) => {
        setSelectedEvent(event);
        setGroupParams(null);
    };

    const loadGroup = (groupId: number, exerciseId?: string, date?: string) => {
        setGroupParams({ groupId, exerciseId, date });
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
        setSubmitMutationError(null);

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

        try {
            const res = await fetch(`/api/events/${selectedEvent.eventId}/register`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            });

            if (!res.ok) {
                const info = await res.json().catch(() => ({}));
                setSubmitMutationError(new FetcherError("register failed", info, res.status));
                return false;
            }

            const data = (await res.json()) as { status?: string };
            if (data.status === "registered") {
                setSelectedEvent(null);
                await mutateEvents();
                return true;
            }
            return false;
        } catch {
            return false;
        } finally {
            setSubmitting(false);
        }
    };

    const unregister = async (event: CalendarEvent) => {
        setSubmitting(true);
        setSubmitMutationError(null);

        try {
            const res = await fetch(`/api/events/${event.eventId}/unregister`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ arrType: event.arrType }),
            });

            if (!res.ok) {
                const info = await res.json().catch(() => ({}));
                setSubmitMutationError(new FetcherError("unregister failed", info, res.status));
                return false;
            }

            const data = (await res.json()) as { status?: string };
            if (data.status === "unregistered") {
                await mutateEvents();
                return true;
            }
            return false;
        } catch {
            return false;
        } finally {
            setSubmitting(false);
        }
    };

    const closeModal = () => {
        setSelectedEvent(null);
        setGroupParams(null);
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
        loading: loadingEvents,
        error,
        sessionExpired,
        selectedEvent,
        eventDetail: eventDetail || null,
        slots,
        loadingDetail: loadingDetail || loadingSlots,
        submitting,
        openRegistration,
        loadGroup,
        register,
        unregister,
        closeModal,
    };
};

"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";

interface Coord {
    lat: number;
    lng: number;
}

export interface GeoState {
    coord: Coord | null;
    loading: boolean;
    denied: boolean;
}

const STORAGE_KEY = "user_geolocation";

const readCache = (): Coord | null => {
    try {
        const raw = sessionStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        const { lat, lng } = JSON.parse(raw) as Coord;
        return typeof lat === "number" && typeof lng === "number" ? { lat, lng } : null;
    } catch {
        return null;
    }
};

const writeCache = (c: Coord) => {
    try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(c));
    } catch {}
};

const IDLE: GeoState = { coord: null, loading: false, denied: false };
const SERVER: GeoState = IDLE;

/**
 * Requests browser geolocation once. Returns cached position on subsequent renders.
 *
 * @param enabled Pass false to skip the prompt entirely.
 */
export const useGeolocation = (enabled = true): GeoState => {
    const stateRef = useRef<GeoState>(IDLE);
    const listenersRef = useRef(new Set<() => void>());
    const requested = useRef(false);

    const subscribe = useCallback((cb: () => void) => {
        listenersRef.current.add(cb);
        return () => {
            listenersRef.current.delete(cb);
        };
    }, []);

    const notify = useCallback(() => {
        for (const cb of listenersRef.current) cb();
    }, []);

    const set = useCallback(
        (next: GeoState) => {
            stateRef.current = next;
            notify();
        },
        [notify],
    );

    const getSnapshot = useCallback(() => stateRef.current, []);
    const getServerSnapshot = useCallback(() => SERVER, []);

    useEffect(() => {
        if (!enabled || typeof navigator === "undefined" || !navigator.geolocation) return;

        const cached = readCache();
        if (cached) {
            set({ coord: cached, loading: false, denied: false });
            return;
        }

        if (requested.current) return;
        requested.current = true;

        set({ coord: null, loading: true, denied: false });

        // eslint-disable-next-line sonarjs/no-intrusive-permissions -- user explicitly opts in via distance filter
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const coord = { lat: pos.coords.latitude, lng: pos.coords.longitude };
                writeCache(coord);
                set({ coord, loading: false, denied: false });
            },
            (err) => {
                set({ coord: null, loading: false, denied: err.code === err.PERMISSION_DENIED });
            },
            { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
        );
    }, [enabled, set]);

    const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
    return enabled ? state : IDLE;
};

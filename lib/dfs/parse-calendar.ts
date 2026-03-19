/** Raw DFS calendar event from the authenticated API response. */
interface DfsCalendarEvent {
    eventId: number;
    eventArrType: string;
    name: string;
    startTime: string;
    endTime: string;
    organizer: string;
    organizerUrl: string;
    url: string | null;
    registrationUrl: string | null;
    registrationFrom: string | null;
    registrationTo: string | null;
    registeredCount: number;
    currentUserRegistered: boolean;
    unregister: string | null;
    unregisterUrl: string | null;
    mapUrl: string;
    coordinate: { lng: number; lat: number };
    description: string;
    addToCalendarUrl: string;
    liveLink: string | null;
}

const extractArrType = (event: DfsCalendarEvent): string => {
    const src = event.registrationUrl ?? event.url ?? "";
    const match = /arrType=([^&]+)/i.exec(src);
    return match?.[1] ?? "STEVNE";
};

/** Simplified event shape used by the app. */
export interface CalendarEvent {
    eventId: number;
    arrType: string;
    name: string;
    startTime: string;
    endTime: string;
    organizer: string;
    eventType: string;
    registrationUrl: string | null;
    registrationFrom: string | null;
    registrationTo: string | null;
    registeredCount: number;
    currentUserRegistered: boolean;
    unregisterUrl: string | null;
    unregisterPhone: string | null;
    mapUrl: string;
    coordinate: { lng: number; lat: number };
}

interface MonthGroup {
    month: string;
    events: DfsCalendarEvent[];
}

interface YearGroup {
    year: string;
    months: MonthGroup[];
}

const isDfsEvent = (val: unknown): val is DfsCalendarEvent =>
    !!val && typeof val === "object" && "eventId" in val && "name" in val;

const mapEvent = (raw: DfsCalendarEvent): CalendarEvent => ({
    eventId: raw.eventId,
    arrType: extractArrType(raw),
    name: raw.name,
    startTime: raw.startTime,
    endTime: raw.endTime,
    organizer: raw.organizer,
    eventType: raw.eventArrType,
    registrationUrl: raw.registrationUrl,
    registrationFrom: raw.registrationFrom,
    registrationTo: raw.registrationTo,
    registeredCount: raw.registeredCount,
    currentUserRegistered: raw.currentUserRegistered,
    unregisterUrl: raw.unregisterUrl,
    unregisterPhone: raw.unregister,
    mapUrl: raw.mapUrl,
    coordinate: raw.coordinate,
});

const extractMonthEvents = (months: MonthGroup[]): CalendarEvent[] =>
    months.flatMap((m) =>
        Array.isArray(m.events) ? m.events.filter(isDfsEvent).map(mapEvent) : [],
    );

/**
 * Flattens the year/month grouped DFS calendar response into a flat event list.
 *
 * @param data Raw DFS calendar API response body.
 * @returns Flat list of calendar events.
 */
export const flattenCalendarEvents = (data: unknown): CalendarEvent[] => {
    if (!data || typeof data !== "object") return [];

    const root = data as Record<string, unknown>;
    const years = root.events as YearGroup[] | undefined;
    if (!Array.isArray(years)) return [];

    return years.flatMap((y) => (Array.isArray(y.months) ? extractMonthEvents(y.months) : []));
};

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
    categories: string[];
    registrationUrl: string | null;
    registrationFrom: string | null;
    registrationTo: string | null;
    registeredCount: number;
    currentUserRegistered: boolean;
    unregisterUrl: string | null;
    unregisterPhone: string | null;
    mapUrl: string;
    coordinate: { lng: number; lat: number };
    infoUrl: string | null;
    liveLink: string | null;
    description: string;
}

const CATEGORY_KEYWORDS: Array<{ category: string; patterns: RegExp[] }> = [
    { category: "Bane", patterns: [/\bbane\b/i, /\bstang\b/i, /\bfelthurtig\b/i] },
    { category: "Felt", patterns: [/\bfelt\b/i, /\bfinfelt\b/i, /\bgrovfelt\b/i] },
    { category: "Inne", patterns: [/\binne\b/i, /innend/i] },
    { category: "Skogsløp", patterns: [/skogsl[øo]p/i] },
    { category: "Landskytterstevne", patterns: [/landskytter/i, /\bLS\b/] },
];

const deriveCategories = (eventArrType: string, name: string): string[] => {
    const result = new Set<string>();
    const haystack = `${eventArrType} ${name}`;
    for (const { category, patterns } of CATEGORY_KEYWORDS) {
        if (patterns.some((p) => p.test(haystack))) result.add(category);
    }
    if (result.size === 0 && eventArrType) result.add(eventArrType.replace(/^[\s-]+/, "").trim());
    return [...result];
};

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
    categories: deriveCategories(raw.eventArrType, raw.name),
    registrationUrl: raw.registrationUrl,
    registrationFrom: raw.registrationFrom,
    registrationTo: raw.registrationTo,
    registeredCount: raw.registeredCount,
    currentUserRegistered: raw.currentUserRegistered,
    unregisterUrl: raw.unregisterUrl,
    unregisterPhone: raw.unregister,
    mapUrl: raw.mapUrl,
    coordinate: raw.coordinate,
    infoUrl: raw.url,
    liveLink: raw.liveLink,
    description: raw.description,
});

const extractMonthEvents = (months: MonthGroup[]): CalendarEvent[] =>
    months.flatMap((m) =>
        Array.isArray(m.events) ? m.events.filter(isDfsEvent).map(mapEvent) : [],
    );

export interface FilterOption {
    value: string;
    name: string;
    type?: "district" | "team";
}

export interface CalendarFilter {
    name: string;
    label: string;
    options: FilterOption[];
}

interface RawFilter {
    name?: string;
    label?: string;
    options?: Array<{ value?: string; name?: string; type?: string }>;
}

/**
 * Extracts filter metadata (Samlag, Stevnetype, Skytterlag) from the DFS calendar response.
 *
 * @param data Raw DFS calendar API response body.
 */
export const extractCalendarFilters = (data: unknown): CalendarFilter[] => {
    if (!data || typeof data !== "object") return [];
    const root = data as Record<string, unknown>;
    const filters = root.filters;
    if (!Array.isArray(filters)) return [];

    return filters
        .filter((f): f is RawFilter => !!f && typeof f === "object")
        .map((f) => ({
            name: f.name ?? "",
            label: f.label ?? "",
            options: Array.isArray(f.options)
                ? f.options
                      .filter((o) => o.value && o.name)
                      .map((o) => ({
                          value: String(o.value),
                          name: String(o.name),
                          type:
                              o.type === "district" || o.type === "team"
                                  ? (o.type as "district" | "team")
                                  : undefined,
                      }))
                : [],
        }))
        .filter((f) => f.name && f.options.length > 0);
};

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

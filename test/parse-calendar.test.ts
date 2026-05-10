import { describe, it, expect } from "vitest";
import {
    extractCalendarFilters,
    flattenCalendarEvents,
    type CalendarEvent,
} from "@/lib/dfs/parse-calendar";

const buildRawEvent = (overrides: Record<string, unknown> = {}) => ({
    eventId: 1001,
    eventArrType: "Bane",
    name: "Vårstevne",
    startTime: "2026-06-01T10:00:00Z",
    endTime: "2026-06-01T16:00:00Z",
    organizer: "Leikanger Skytterlag",
    organizerUrl: "https://mittdfs.no/org/123",
    url: "https://mittdfs.no/event/1001",
    registrationUrl: "https://mittdfs.no/registration?eventId=1001&arrType=BANE",
    registrationFrom: "2026-05-01T00:00:00Z",
    registrationTo: "2026-05-30T23:59:59Z",
    registeredCount: 12,
    currentUserRegistered: false,
    unregister: null,
    unregisterUrl: null,
    mapUrl: "https://mittdfs.no/map/1001",
    coordinate: { lng: 6.0, lat: 61.18 },
    description: "Bane 100m",
    addToCalendarUrl: "https://mittdfs.no/cal/1001",
    liveLink: null,
    ...overrides,
});

const buildResponse = (events: ReturnType<typeof buildRawEvent>[]) => ({
    events: [{ year: "2026", months: [{ month: "06", events }] }],
});

describe("flattenCalendarEvents", () => {
    it("flattens nested year/month groups into a single event list in encounter order", () => {
        const data = {
            events: [
                {
                    year: "2026",
                    months: [
                        { month: "06", events: [buildRawEvent({ eventId: 1 })] },
                        { month: "07", events: [buildRawEvent({ eventId: 2 })] },
                    ],
                },
                {
                    year: "2027",
                    months: [{ month: "01", events: [buildRawEvent({ eventId: 3 })] }],
                },
            ],
        };

        const events = flattenCalendarEvents(data);

        expect(events.map((e) => e.eventId)).toEqual([1, 2, 3]);
    });

    it("maps simplified fields and renames raw 'unregister' to 'unregisterPhone'", () => {
        const data = buildResponse([
            buildRawEvent({
                eventId: 42,
                name: "Felt Cup",
                organizer: "Sogn Skyttersamlag",
                eventArrType: "Felt",
                unregister: "99887766",
            }),
        ]);

        const [event] = flattenCalendarEvents(data);

        expect(event).toMatchObject({
            eventId: 42,
            name: "Felt Cup",
            organizer: "Sogn Skyttersamlag",
            eventType: "Felt",
            unregisterPhone: "99887766",
            categories: ["Felt"],
        });
    });

    it("derives multiple categories when name and arr type contain different keywords", () => {
        const data = buildResponse([
            buildRawEvent({ eventArrType: "Felt", name: "Bane og felt cup" }),
        ]);
        const [event] = flattenCalendarEvents(data);

        expect(new Set(event.categories)).toEqual(new Set(["Bane", "Felt"]));
    });

    it("falls back to event arr type when no category keyword matches", () => {
        const data = buildResponse([
            buildRawEvent({ eventArrType: "Spesialøvelse", name: "Test" }),
        ]);
        const [event] = flattenCalendarEvents(data);

        expect(event.categories).toEqual(["Spesialøvelse"]);
    });

    it("recognises Landskytterstevne by 'LS' abbreviation", () => {
        const data = buildResponse([
            buildRawEvent({ eventArrType: "Stevne", name: "LS 2026 - Sandefjord" }),
        ]);
        const [event] = flattenCalendarEvents(data);

        expect(event.categories).toContain("Landskytterstevne");
    });

    it("extracts arrType from the registration URL", () => {
        const data = buildResponse([
            buildRawEvent({ registrationUrl: "https://mittdfs.no/x?arrType=DFSCUP&other=1" }),
        ]);
        const [event] = flattenCalendarEvents(data);

        expect(event.arrType).toBe("DFSCUP");
    });

    it("falls back to event url when registration url is null", () => {
        const data = buildResponse([
            buildRawEvent({ registrationUrl: null, url: "https://mittdfs.no/info?arrType=STANG" }),
        ]);
        const [event] = flattenCalendarEvents(data);

        expect(event.arrType).toBe("STANG");
    });

    it("defaults arrType to 'STEVNE' when neither url contains arrType", () => {
        const data = buildResponse([buildRawEvent({ registrationUrl: null, url: null })]);
        const [event] = flattenCalendarEvents(data);

        expect(event.arrType).toBe("STEVNE");
    });

    it("returns [] for unstructured input (null, missing 'events', non-array)", () => {
        expect(flattenCalendarEvents(null)).toEqual([]);
        expect(flattenCalendarEvents({})).toEqual([]);
        expect(flattenCalendarEvents({ events: "oops" })).toEqual([]);
    });

    it("filters out malformed event entries inside a month", () => {
        const data = {
            events: [
                {
                    year: "2026",
                    months: [
                        {
                            month: "06",
                            events: [buildRawEvent({ eventId: 1 }), null, { broken: true }],
                        },
                    ],
                },
            ],
        };

        const events = flattenCalendarEvents(data);

        expect(events.map((e: CalendarEvent) => e.eventId)).toEqual([1]);
    });
});

describe("extractCalendarFilters", () => {
    it("returns calendar filters with name, label and options", () => {
        const data = {
            filters: [
                {
                    name: "exercise",
                    label: "Stevnetype",
                    options: [
                        { value: "BANE", name: "Bane" },
                        { value: "FELT", name: "Felt" },
                    ],
                },
            ],
        };

        const filters = extractCalendarFilters(data);

        expect(filters).toEqual([
            {
                name: "exercise",
                label: "Stevnetype",
                options: [
                    { value: "BANE", name: "Bane", type: undefined },
                    { value: "FELT", name: "Felt", type: undefined },
                ],
            },
        ]);
    });

    it("preserves option type 'district' and 'team' but drops unknown types", () => {
        const data = {
            filters: [
                {
                    name: "gunRegionId",
                    label: "Samlag",
                    options: [
                        { value: "10", name: "Sogn", type: "district" },
                        { value: "10-1", name: "Leikanger", type: "team" },
                        { value: "x", name: "Other", type: "unknown" },
                    ],
                },
            ],
        };

        const [filter] = extractCalendarFilters(data);

        expect(filter.options[0].type).toBe("district");
        expect(filter.options[1].type).toBe("team");
        expect(filter.options[2].type).toBeUndefined();
    });

    it("filters out options missing value or name", () => {
        const data = {
            filters: [
                {
                    name: "exercise",
                    label: "Stevnetype",
                    options: [
                        { value: "BANE", name: "Bane" },
                        { value: "", name: "Missing value" },
                        { value: "X", name: "" },
                    ],
                },
            ],
        };

        const [filter] = extractCalendarFilters(data);

        expect(filter.options).toHaveLength(1);
        expect(filter.options[0].value).toBe("BANE");
    });

    it("drops filters that have no remaining valid options or no name", () => {
        const data = {
            filters: [
                { name: "x", label: "X", options: [{ value: "", name: "" }] },
                { label: "no name", options: [{ value: "A", name: "A" }] },
            ],
        };

        expect(extractCalendarFilters(data)).toEqual([]);
    });

    it("returns [] for unstructured input", () => {
        expect(extractCalendarFilters(null)).toEqual([]);
        expect(extractCalendarFilters({})).toEqual([]);
        expect(extractCalendarFilters({ filters: "x" })).toEqual([]);
    });
});

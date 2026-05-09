import { describe, it, expect, vi, afterEach } from "vitest";
import { getEventStatus } from "@/components/arrangement/EventCard";
import type { CalendarEvent } from "@/app/arrangement/data";

const NOW = "2026-05-09T12:00:00Z";

const freezeNow = () => vi.useFakeTimers({ now: new Date(NOW) });

afterEach(() => {
    vi.useRealTimers();
});

const buildEvent = (overrides: Partial<CalendarEvent> = {}): CalendarEvent => ({
    eventId: 1,
    arrType: "STEVNE",
    name: "Test stevne",
    startTime: "2026-06-01T10:00:00Z",
    endTime: "2026-06-01T16:00:00Z",
    organizer: "Testlaget",
    eventType: "Bane",
    categories: ["Bane"],
    registrationUrl: "https://mittdfs.no/registration?eventId=1",
    registrationFrom: "2026-05-01T00:00:00Z",
    registrationTo: "2026-05-30T23:59:59Z",
    registeredCount: 0,
    currentUserRegistered: false,
    unregisterUrl: null,
    unregisterPhone: null,
    mapUrl: "",
    coordinate: { lng: 0, lat: 0 },
    infoUrl: null,
    liveLink: null,
    description: "",
    ...overrides,
});

describe("getEventStatus", () => {
    it("returns 'registered' when the user is already signed up", () => {
        freezeNow();
        const event = buildEvent({ currentUserRegistered: true });
        expect(getEventStatus(event)).toBe("registered");
    });

    it("returns 'phone' when only a phone unregister contact is provided", () => {
        freezeNow();
        const event = buildEvent({
            unregisterPhone: "99887766",
            registrationUrl: null,
        });
        expect(getEventStatus(event)).toBe("phone");
    });

    it("'registered' takes precedence over 'phone' when both apply", () => {
        freezeNow();
        const event = buildEvent({
            currentUserRegistered: true,
            unregisterPhone: "99887766",
        });
        expect(getEventStatus(event)).toBe("registered");
    });

    it("returns 'open' when registration window is currently active", () => {
        freezeNow();
        expect(getEventStatus(buildEvent())).toBe("open");
    });

    it("returns 'pending' when registration window has not yet opened", () => {
        freezeNow();
        const event = buildEvent({
            registrationFrom: "2026-05-15T00:00:00Z",
            registrationTo: "2026-05-30T23:59:59Z",
        });
        expect(getEventStatus(event)).toBe("pending");
    });

    it("returns 'closed' when registration window has passed", () => {
        freezeNow();
        const event = buildEvent({
            registrationFrom: "2026-04-01T00:00:00Z",
            registrationTo: "2026-04-30T23:59:59Z",
        });
        expect(getEventStatus(event)).toBe("closed");
    });

    it("returns 'pending' when registrationUrl is missing but registrationTo is in the future", () => {
        freezeNow();
        const event = buildEvent({
            registrationUrl: null,
            registrationFrom: null,
            registrationTo: "2026-12-31T00:00:00Z",
        });
        expect(getEventStatus(event)).toBe("pending");
    });

    it("returns 'closed' when there is no registrationUrl and no future registrationTo", () => {
        freezeNow();
        const event = buildEvent({
            registrationUrl: null,
            registrationFrom: null,
            registrationTo: null,
        });
        expect(getEventStatus(event)).toBe("closed");
    });
});

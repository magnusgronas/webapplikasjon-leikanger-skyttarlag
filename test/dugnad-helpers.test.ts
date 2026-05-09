import { describe, it, expect, vi, afterEach } from "vitest";
import {
    DIFFICULTY_LABEL,
    deriveRowState,
    formatDeadline,
    formatTaskEffort,
    getStatus,
    getToggleClasses,
    getToggleLabel,
    isPastDeadline,
} from "@/components/dugnad/dugnad-helpers";
import type { Task, TaskRow } from "@/app/dugnad/data";

const TODAY = "2026-05-09";
const FUTURE = "2026-06-15";
const PAST = "2026-04-01";

const freezeDate = () => vi.useFakeTimers({ now: new Date(`${TODAY}T12:00:00Z`) });

afterEach(() => {
    vi.useRealTimers();
});

const buildTask = (overrides: Partial<Task> = {}): Task => ({
    id: "1",
    name: "Test oppgave",
    description: "Beskrivelse",
    deadline: FUTURE,
    estimatedHours: 3,
    difficulty: 2,
    workload: 6,
    isCompleted: false,
    maxParticipants: 5,
    ...overrides,
});

describe("formatDeadline", () => {
    it("formats an ISO date as a Norwegian short month and day", () => {
        expect(formatDeadline("2026-06-15")).toBe("15. juni");
    });

    it("does not shift the day across timezones (uses local midnight)", () => {
        expect(formatDeadline("2026-12-31")).toBe("31. des.");
    });
});

describe("isPastDeadline", () => {
    it("returns true for a past deadline", () => {
        freezeDate();
        expect(isPastDeadline(PAST)).toBe(true);
    });

    it("returns false when the deadline is today (signup still allowed on the day)", () => {
        freezeDate();
        expect(isPastDeadline(TODAY)).toBe(false);
    });

    it("returns false for a future deadline", () => {
        freezeDate();
        expect(isPastDeadline(FUTURE)).toBe(false);
    });
});

describe("formatTaskEffort", () => {
    it("formats hours and the Norwegian difficulty label", () => {
        expect(formatTaskEffort(buildTask({ estimatedHours: 5, difficulty: 3 }))).toBe(
            `5 t · ${DIFFICULTY_LABEL[3]}`,
        );
    });
});

describe("getStatus", () => {
    it("returns 'Utført' for a completed task even when past its deadline", () => {
        freezeDate();
        const status = getStatus(buildTask({ isCompleted: true, deadline: PAST }), "missing");
        expect(status.label).toBe("Utført");
    });

    it("returns 'Utgått' for an active task past its deadline", () => {
        freezeDate();
        const status = getStatus(buildTask({ deadline: PAST }), "few");
        expect(status.label).toBe("Utgått");
    });

    it("returns the registration-level label for an active future task", () => {
        freezeDate();
        expect(getStatus(buildTask(), "missing").label).toBe("Mangler folk");
        expect(getStatus(buildTask(), "few").label).toBe("Trenger flere");
        expect(getStatus(buildTask(), "covered").label).toBe("Full");
    });
});

describe("getToggleLabel", () => {
    it("returns 'Lagrer...' while pending, even when other states would apply", () => {
        expect(getToggleLabel(true, true, true, true, true)).toBe("Lagrer...");
    });

    it("'Utført' takes precedence over expired and registered", () => {
        expect(getToggleLabel(false, true, true, true, false)).toBe("Utført");
    });

    it("'Utgått' takes precedence over registered", () => {
        expect(getToggleLabel(false, false, true, true, false)).toBe("Utgått");
    });

    it("'Påmeldt' takes precedence over full (an already-registered user can unregister)", () => {
        expect(getToggleLabel(false, false, false, true, true)).toBe("Påmeldt");
    });

    it("returns 'Full' when the user is not registered and the task is at capacity", () => {
        expect(getToggleLabel(false, false, false, false, true)).toBe("Full");
    });

    it("returns '+' for an active, free, unregistered task", () => {
        expect(getToggleLabel(false, false, false, false, false)).toBe("+");
    });
});

describe("getToggleClasses", () => {
    it("uses the disabled style when signup is disabled", () => {
        expect(getToggleClasses(true, false, false)).toContain("cursor-not-allowed");
    });

    it("uses the disabled style while a request is pending, even if signup is allowed", () => {
        expect(getToggleClasses(false, true, false)).toContain("cursor-not-allowed");
    });

    it("uses the secondary style for an active row the user is already registered for", () => {
        expect(getToggleClasses(false, false, true)).toContain("bg-t-secondary");
    });

    it("uses the primary style for an active row the user can sign up for", () => {
        expect(getToggleClasses(false, false, false)).toContain("bg-t-primary");
    });
});

describe("deriveRowState", () => {
    const buildRow = (
        overrides: { task?: Partial<Task>; row?: Partial<TaskRow> } = {},
    ): TaskRow => ({
        task: buildTask(overrides.task),
        members: [],
        registrationsCount: 0,
        isRegistered: false,
        ...overrides.row,
    });

    it("derives an active, missing-people row that is open for signup", () => {
        freezeDate();
        const state = deriveRowState(buildRow());

        expect(state.regLevel).toBe("missing");
        expect(state.status.label).toBe("Mangler folk");
        expect(state.isFull).toBe(false);
        expect(state.isExpired).toBe(false);
        expect(state.disableSignup).toBe(false);
    });

    it("disables signup when the task is full and the user is not yet registered", () => {
        freezeDate();
        const state = deriveRowState(
            buildRow({
                task: { maxParticipants: 2 },
                row: { registrationsCount: 2, isRegistered: false },
            }),
        );

        expect(state.isFull).toBe(true);
        expect(state.disableSignup).toBe(true);
    });

    it("keeps signup enabled when the task is full but the user is already registered (so they can unregister)", () => {
        freezeDate();
        const state = deriveRowState(
            buildRow({
                task: { maxParticipants: 2 },
                row: { registrationsCount: 2, isRegistered: true },
            }),
        );

        expect(state.isFull).toBe(true);
        expect(state.disableSignup).toBe(false);
    });

    it("flags an active past-deadline task as expired and disables signup", () => {
        freezeDate();
        const state = deriveRowState(buildRow({ task: { deadline: PAST } }));

        expect(state.isExpired).toBe(true);
        expect(state.disableSignup).toBe(true);
        expect(state.status.label).toBe("Utgått");
    });

    it("does not flag a completed past-deadline task as expired but still disables signup", () => {
        freezeDate();
        const state = deriveRowState(buildRow({ task: { deadline: PAST, isCompleted: true } }));

        expect(state.isExpired).toBe(false);
        expect(state.status.label).toBe("Utført");
        expect(state.disableSignup).toBe(true);
    });
});

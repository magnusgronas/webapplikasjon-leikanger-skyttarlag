import { describe, it, expect, vi, afterEach } from "vitest";
import { isTaskArchived, matchesTaskFilter } from "@/lib/dugnad/task-filter";

const TODAY = "2026-03-18";
const FUTURE = "2026-04-01";
const PAST = "2026-03-01";

afterEach(() => {
    vi.useRealTimers();
});

const freezeDate = () => vi.useFakeTimers({ now: new Date(`${TODAY}T12:00:00Z`) });

describe("isTaskArchived", () => {
    it("completed task is archived", () => {
        freezeDate();
        expect(isTaskArchived(true, FUTURE)).toBe(true);
    });

    it("past deadline is archived", () => {
        freezeDate();
        expect(isTaskArchived(false, PAST)).toBe(true);
    });

    it("active future task is not archived", () => {
        freezeDate();
        expect(isTaskArchived(false, FUTURE)).toBe(false);
    });

    it("uses Oslo calendar date instead of raw UTC date", () => {
        vi.useFakeTimers({ now: new Date("2026-03-17T23:30:00Z") });
        expect(isTaskArchived(false, "2026-03-17")).toBe(true);
        expect(isTaskArchived(false, "2026-03-18")).toBe(false);
    });
});

describe("matchesTaskFilter", () => {
    it("non-admin never sees archived tasks", () => {
        freezeDate();
        expect(matchesTaskFilter(false, "active", true, FUTURE)).toBe(false);
        expect(matchesTaskFilter(false, "active", false, PAST)).toBe(false);
    });

    it("non-admin sees active tasks", () => {
        freezeDate();
        expect(matchesTaskFilter(false, "active", false, FUTURE)).toBe(true);
    });

    it("admin active filter hides archived", () => {
        freezeDate();
        expect(matchesTaskFilter(true, "active", true, FUTURE)).toBe(false);
        expect(matchesTaskFilter(true, "active", false, FUTURE)).toBe(true);
    });

    it("admin archived filter shows only archived", () => {
        freezeDate();
        expect(matchesTaskFilter(true, "archived", true, FUTURE)).toBe(true);
        expect(matchesTaskFilter(true, "archived", false, FUTURE)).toBe(false);
    });

    it("admin all filter shows everything", () => {
        freezeDate();
        expect(matchesTaskFilter(true, "all", true, PAST)).toBe(true);
        expect(matchesTaskFilter(true, "all", false, FUTURE)).toBe(true);
    });
});

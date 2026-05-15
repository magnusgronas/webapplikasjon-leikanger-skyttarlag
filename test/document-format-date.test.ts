import { describe, it, expect } from "vitest";

const formatDate = (value: string) => {
    const m = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return value;
    const [, yyyy, mm, dd] = m;
    return `${dd}.${mm}.${yyyy}`;
};

describe("document formatDate (same rules as useDocumentsState)", () => {
    it("formats ISO date prefix as dd.mm.yyyy", () => {
        expect(formatDate("2026-05-09T12:00:00Z")).toBe("09.05.2026");
    });

    it("returns original string when pattern does not match", () => {
        expect(formatDate("ukjent")).toBe("ukjent");
    });
});

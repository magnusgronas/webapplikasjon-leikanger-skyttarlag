import { describe, it, expect } from "vitest";
import { getRegistrationLevel } from "@/app/dugnad/data";

describe("getRegistrationLevel", () => {
    it("returns 'missing' when nobody is registered", () => {
        expect(getRegistrationLevel(0, 4)).toBe("missing");
    });

    it("returns 'few' when registrations are below capacity", () => {
        expect(getRegistrationLevel(2, 4)).toBe("few");
    });

    it("returns 'covered' when registrations equal capacity", () => {
        expect(getRegistrationLevel(4, 4)).toBe("covered");
    });

    it("returns 'covered' when registrations exceed capacity", () => {
        expect(getRegistrationLevel(5, 4)).toBe("covered");
    });
});

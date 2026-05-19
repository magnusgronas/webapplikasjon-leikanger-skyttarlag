import { describe, it, expect } from "vitest";
import { parseDocumentId } from "@/lib/dokumenter/admin-document";

describe("parseDocumentId", () => {
    it("accepts positive integers", () => {
        expect(parseDocumentId("42")).toBe(42);
    });

    it("rejects invalid ids", () => {
        expect(parseDocumentId("abc")).toBeNull();
        expect(parseDocumentId("0")).toBeNull();
        expect(parseDocumentId("-1")).toBeNull();
    });
});

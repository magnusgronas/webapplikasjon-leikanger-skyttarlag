import { describe, it, expect } from "vitest";
import { isDocumentFileTooLarge, MAX_DOCUMENT_SIZE_BYTES } from "@/lib/dokumenter/upload-limits";

describe("isDocumentFileTooLarge", () => {
    it("returns false at exact limit", () => {
        expect(isDocumentFileTooLarge(MAX_DOCUMENT_SIZE_BYTES)).toBe(false);
    });

    it("returns true one byte over limit", () => {
        expect(isDocumentFileTooLarge(MAX_DOCUMENT_SIZE_BYTES + 1)).toBe(true);
    });
});

import { describe, it, expect } from "vitest";

type Row = { id: number; name: string; category: string | null };

const filterLikeUseDocumentsState = (rows: Row[], query: string, categoryPill: string): Row[] => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
        const matchesQuery = !q || r.name.toLowerCase().includes(q);
        const matchesCategory = categoryPill === "alle" || r.category === categoryPill;
        return matchesQuery && matchesCategory;
    });
};

const rows: Row[] = [
    { id: 1, name: "Sakliste årsmøte", category: "Årsmøte" },
    { id: 2, name: "Banereglement", category: "Bane" },
    { id: 3, name: "Uten kategori", category: null },
    { id: 4, name: "Arrangementsplan", category: "Arrangement" },
];

describe("document list filter (same rules as useDocumentsState)", () => {
    it("returns all rows when query is empty and pill is alle", () => {
        expect(filterLikeUseDocumentsState(rows, "", "alle")).toHaveLength(4);
    });

    it("filters by category pill", () => {
        const result = filterLikeUseDocumentsState(rows, "", "Bane");
        expect(result).toHaveLength(1);
        expect(result[0]?.name).toBe("Banereglement");
    });

    it("excludes null category when a specific pill is selected", () => {
        expect(filterLikeUseDocumentsState(rows, "", "Bane")).not.toContainEqual(
            expect.objectContaining({ id: 3 }),
        );
    });

    it("includes null category when pill is alle", () => {
        expect(filterLikeUseDocumentsState(rows, "", "alle")).toContainEqual(
            expect.objectContaining({ id: 3 }),
        );
    });

    it("filters by name case-insensitively", () => {
        const result = filterLikeUseDocumentsState(rows, "sakliste", "alle");
        expect(result).toHaveLength(1);
        expect(result[0]?.id).toBe(1);
    });

    it("trims query whitespace", () => {
        expect(filterLikeUseDocumentsState(rows, "  bane  ", "alle")).toHaveLength(1);
    });

    it("applies both query and category", () => {
        const result = filterLikeUseDocumentsState(rows, "plan", "Arrangement");
        expect(result).toHaveLength(1);
        expect(result[0]?.id).toBe(4);
    });

    it("returns empty when nothing matches", () => {
        expect(filterLikeUseDocumentsState(rows, "finnes ikke", "alle")).toHaveLength(0);
        expect(filterLikeUseDocumentsState(rows, "", "Annet")).toHaveLength(0);
    });
});

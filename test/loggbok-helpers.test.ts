import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Reservation, LoggbokEntry } from "@/lib/loggbok/helper_functions";

const mockSupabase = {
    from: vi.fn(),
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    eq: vi.fn(),
    order: vi.fn(),
    single: vi.fn(),
    maybeSingle: vi.fn(),
};

vi.mock("@/lib/supabase/admin", () => ({
    createAdminClient: vi.fn(() => mockSupabase),
}));

const { getReservasjons, createLog, loadLogs, deleteLog, updateLog } =
    await import("@/lib/loggbok/helper_functions");

const mockReservations: Reservation[] = [
    {
        id: 1,
        member_id: "skytter_123",
        training_group_id: 1,
        lane_id: 2,
        is_group_training: false,
        reservation_date: "2026-05-09",
        start_time: 10,
        end_time: 11,
        is_logged: false,
    },
];

const mockLogEntry: LoggbokEntry = {
    id: 1,
    reservation_id: 1,
    skytter_id: "skytter_123",
    dato: "2026-05-09",
    lane_id: 2,
    log: "",
};

beforeEach(() => {
    vi.clearAllMocks();
    mockSupabase.from.mockImplementation(() => mockSupabase);
    mockSupabase.select.mockImplementation(() => mockSupabase);
    mockSupabase.insert.mockImplementation(() => mockSupabase);
    mockSupabase.update.mockImplementation(() => mockSupabase);
    mockSupabase.delete.mockImplementation(() => mockSupabase);
    mockSupabase.eq.mockImplementation(() => mockSupabase);
    mockSupabase.order.mockImplementation(() => mockSupabase);
});

describe("getReservasjons", () => {
    it("returns all reservations with a false is_logged flag for a given skytter_id", async () => {
        mockSupabase.order.mockResolvedValue({
            data: mockReservations,
            error: null,
        });

        const result = await getReservasjons("skytter_123");
        expect(result).toHaveLength(1);
        expect(result[0].member_id).toBe("skytter_123");
        expect(result[0].is_logged).toBe(false);
    });

    it("throws when supabase returns an error", async () => {
        mockSupabase.order.mockResolvedValue({
            data: null,
            error: { message: "Database error" },
        });

        await expect(getReservasjons("skytter_123")).rejects.toThrow();
    });
});

describe("createLog", () => {
    it("creates a log entry and returns it", async () => {
        mockSupabase.single.mockResolvedValue({
            data: mockLogEntry,
            error: null,
        });
        mockSupabase.eq.mockImplementation(() => mockSupabase);
        mockSupabase.eq.mockResolvedValueOnce({ data: null, error: null });

        const result = await createLog(mockReservations[0], "skytter_123");
        expect(result.skytter_id).toBe("skytter_123");
        expect(result.dato).toBe("2026-05-09");
        expect(result.lane_id).toBe(2);
    });

    it("throws when insert fails", async () => {
        mockSupabase.single.mockResolvedValue({
            data: null,
            error: { message: "Insert failed" },
        });

        await expect(createLog(mockReservations[0], "skytter_123")).rejects.toThrow();
    });
});

describe("loadLogs", () => {
    it("returns logs for a given skytter_id", async () => {
        mockSupabase.order.mockResolvedValue({
            data: [mockLogEntry],
            error: null,
        });

        const result = await loadLogs("skytter_123");
        expect(result).toHaveLength(1);
        expect(result[0].skytter_id).toBe("skytter_123");
    });

    it("returns empty array when no logs exist", async () => {
        mockSupabase.order.mockResolvedValue({
            data: [],
            error: null,
        });

        const result = await loadLogs("skytter_123");
        expect(result).toHaveLength(0);
    });

    it("throws when supabase returns an error", async () => {
        mockSupabase.order.mockResolvedValue({
            data: null,
            error: { message: "Database error" },
        });

        await expect(loadLogs("skytter_123")).rejects.toThrow();
    });
});

describe("deleteLog", () => {
    it("does not throw when deleting a log", async () => {
        mockSupabase.eq.mockResolvedValue({
            error: null,
        });

        await expect(deleteLog(1)).resolves.not.toThrow();
    });

    it("throws when delete fails", async () => {
        mockSupabase.eq.mockResolvedValue({
            error: { message: "Delete failed" },
        });

        await expect(deleteLog(1)).rejects.toThrow();
    });
});

describe("updateLog", () => {
    it("does not throw when updating a log", async () => {
        mockSupabase.eq.mockResolvedValue({
            error: null,
        });

        await expect(updateLog(1, "Ny logg tekst")).resolves.not.toThrow();
    });

    it("throws when update fails", async () => {
        mockSupabase.eq.mockResolvedValue({
            error: { message: "Update failed" },
        });

        await expect(updateLog(1, "Ny logg tekst")).rejects.toThrow();
    });
});

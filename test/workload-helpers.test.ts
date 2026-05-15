import { describe, it, expect } from "vitest";

type VolunteerTaskRecord = { id: number; workload: number };
type MemberVolunteerTaskRecord = { member_id: string; volunteer_task_id: number };
type MemberRecord = { id: string; name: string };
type MemberWorkloadAgg = { workload: number; registrationCount: number };

const workloadMapFromTasks = (tasks: VolunteerTaskRecord[]): Map<number, number> => {
    const workloadByTaskId = new Map<number, number>();
    for (const task of tasks) {
        workloadByTaskId.set(task.id, task.workload);
    }
    return workloadByTaskId;
};

const aggregateWorkloadByMember = (
    registrations: MemberVolunteerTaskRecord[],
    workloadByTaskId: Map<number, number>,
): Map<string, MemberWorkloadAgg> => {
    const aggByMemberId = new Map<string, MemberWorkloadAgg>();

    for (const reg of registrations) {
        const workload = workloadByTaskId.get(reg.volunteer_task_id);
        if (workload === undefined) continue;

        const prev = aggByMemberId.get(reg.member_id);
        if (!prev) {
            aggByMemberId.set(reg.member_id, { workload, registrationCount: 1 });
        } else {
            prev.workload += workload;
            prev.registrationCount += 1;
        }
    }

    return aggByMemberId;
};

const parseFromQueryParam = (
    raw: string | null,
): { ok: true; from: string | null } | { ok: false } => {
    if (raw === null) {
        return { ok: true, from: null };
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
        return { ok: false };
    }
    return { ok: true, from: raw };
};

const nameRecordFromMembers = (members: MemberRecord[]): Record<string, string> => {
    const nameByMemberId: Record<string, string> = {};
    for (const member of members) {
        nameByMemberId[member.id] = member.name;
    }
    return nameByMemberId;
};

const buildWorkloadRows = (
    aggByMemberId: Map<string, MemberWorkloadAgg>,
    nameByMemberId: Record<string, string>,
) =>
    Array.from(aggByMemberId.entries())
        .map(([memberId, agg]) => ({
            memberId,
            memberName: nameByMemberId[memberId] ?? memberId,
            workload: agg.workload,
            registrationCount: agg.registrationCount,
        }))
        .sort((a, b) => b.workload - a.workload);

const buildWorkloadFetchUrl = (from?: string) =>
    from
        ? `/api/dugnad/admin/workload?from=${encodeURIComponent(from)}`
        : "/api/dugnad/admin/workload";

describe("parseFromQueryParam", () => {
    it("allows missing from", () => {
        expect(parseFromQueryParam(null)).toEqual({ ok: true, from: null });
    });

    it("accepts valid YYYY-MM-DD", () => {
        expect(parseFromQueryParam("2026-01-15")).toEqual({ ok: true, from: "2026-01-15" });
    });

    it("rejects invalid date format", () => {
        expect(parseFromQueryParam("15.01.2026").ok).toBe(false);
        expect(parseFromQueryParam("2026-1-01").ok).toBe(false);
        expect(parseFromQueryParam("").ok).toBe(false);
    });
});

describe("workloadMapFromTasks", () => {
    it("maps task id to workload", () => {
        const map = workloadMapFromTasks([
            { id: 1, workload: 5 },
            { id: 2, workload: 3 },
        ]);
        expect(map.get(1)).toBe(5);
        expect(map.get(2)).toBe(3);
    });
});

describe("aggregateWorkloadByMember", () => {
    const workloadByTaskId = workloadMapFromTasks([
        { id: 1, workload: 5 },
        { id: 2, workload: 3 },
        { id: 3, workload: 10 },
    ]);

    it("sums workload and counts registrations per member", () => {
        const agg = aggregateWorkloadByMember(
            [
                { member_id: "m1", volunteer_task_id: 1 },
                { member_id: "m1", volunteer_task_id: 2 },
            ],
            workloadByTaskId,
        );
        expect(agg.get("m1")).toEqual({ workload: 8, registrationCount: 2 });
    });

    it("ignores registrations for unknown task ids", () => {
        const agg = aggregateWorkloadByMember(
            [{ member_id: "m1", volunteer_task_id: 999 }],
            workloadByTaskId,
        );
        expect(agg.size).toBe(0);
    });

    it("aggregates multiple members separately", () => {
        const agg = aggregateWorkloadByMember(
            [
                { member_id: "m1", volunteer_task_id: 1 },
                { member_id: "m2", volunteer_task_id: 3 },
            ],
            workloadByTaskId,
        );
        expect(agg.get("m1")?.workload).toBe(5);
        expect(agg.get("m2")?.workload).toBe(10);
    });
});

describe("nameRecordFromMembers", () => {
    it("indexes member names by id", () => {
        expect(
            nameRecordFromMembers([
                { id: "m1", name: "Ola" },
                { id: "m2", name: "Kari" },
            ]),
        ).toEqual({ m1: "Ola", m2: "Kari" });
    });
});

describe("buildWorkloadRows", () => {
    it("sorts by workload descending and falls back to memberId for name", () => {
        const agg = new Map<string, MemberWorkloadAgg>([
            ["m1", { workload: 5, registrationCount: 1 }],
            ["m2", { workload: 12, registrationCount: 2 }],
        ]);
        const rows = buildWorkloadRows(agg, { m1: "Ola" });
        expect(rows[0]?.memberId).toBe("m2");
        expect(rows[1]?.memberName).toBe("Ola");
        expect(rows[0]?.workload).toBe(12);
    });

    it("uses memberId as memberName when name is missing", () => {
        const agg = new Map<string, MemberWorkloadAgg>([
            ["m9", { workload: 1, registrationCount: 1 }],
        ]);
        const rows = buildWorkloadRows(agg, {});
        expect(rows[0]?.memberName).toBe("m9");
    });
});

describe("buildWorkloadFetchUrl", () => {
    it("builds base url without from", () => {
        expect(buildWorkloadFetchUrl()).toBe("/api/dugnad/admin/workload");
    });

    it("encodes from query param", () => {
        expect(buildWorkloadFetchUrl("2026-05-01")).toBe(
            "/api/dugnad/admin/workload?from=2026-05-01",
        );
    });
});

import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { NextResponse } from "next/server";
import { PostgrestClient } from "@supabase/postgrest-js";
import {
    getJwtSecret,
    isDockerAvailable,
    resetData,
    startTestStack,
    type TestStack,
} from "./container";
import { signTestJwt } from "./jwt";

const skipIfNoDocker = isDockerAvailable() ? describe : describe.skip;

const mockApplyCookies = vi.fn((resp: NextResponse) => resp);

vi.mock("@/lib/dugnad/route-auth", async () => {
    const actual =
        await vi.importActual<typeof import("@/lib/dugnad/route-auth")>("@/lib/dugnad/route-auth");
    return {
        ...actual,
        requireDugnadMember: vi.fn(),
        buildDugnadJson: vi.fn(
            (_req: Request, apply: typeof mockApplyCookies, body: unknown, init?: ResponseInit) =>
                apply(NextResponse.json(body, init)),
        ),
    };
});

const { requireDugnadMember } = await import("@/lib/dugnad/route-auth");
const { POST } = await import("@/app/api/dugnad/tasks/[taskId]/toggle/route");

const TOTAL_USERS = 50;
const RAMP_STEPS = [1, 10, 50] as const;

interface SeededUser {
    memberId: string;
    authUserId: string;
    taskId: number;
    supabase: ReturnType<typeof buildSupabaseClient>;
}

interface SeededWorld {
    clubId: number;
    users: SeededUser[];
}

const padId = (n: number) => String(n).padStart(8, "0");

const seedWorld = async (stack: TestStack, userCount: number): Promise<SeededWorld> => {
    const club = await stack.pool.query<{ id: number }>(
        `insert into public.shooting_club (name) values ('LoadClub') returning id`,
    );
    const clubId = Number(club.rows[0].id);

    const list = await stack.pool.query<{ id: number }>(
        `insert into public.volunteer_list (shooting_club_id, title)
         values ($1, 'LoadDugnad') returning id`,
        [clubId],
    );
    const listId = Number(list.rows[0].id);

    const authIds: string[] = [];
    const memberRows: string[] = [];
    const authParams: string[] = [];
    const memberParams: (string | number | boolean)[] = [];
    const identityRows: string[] = [];
    const identityParams: string[] = [];

    for (let i = 0; i < userCount; i += 1) {
        const idx = i + 1;
        const authUserId = `00000000-0000-0000-0000-${padId(idx).padStart(12, "0")}`;
        const memberId = `m-${idx}`;
        authIds.push(authUserId);

        authParams.push(`($${authParams.length + 1})`);

        const baseIdx = memberParams.length;
        memberRows.push(`($${baseIdx + 1}, $${baseIdx + 2}, $${baseIdx + 3}, $${baseIdx + 4})`);
        memberParams.push(memberId, clubId, `Member ${idx}`, false);

        const identityBaseIdx = identityParams.length;
        identityRows.push(
            `($${identityBaseIdx + 1}, $${identityBaseIdx + 2}, $${identityBaseIdx + 3})`,
        );
        identityParams.push(authUserId, `m${idx}@example.com`, memberId);
    }

    await stack.pool.query(
        `insert into auth.users (id) values ${authParams.join(", ")}`,
        authIds,
    );

    await stack.pool.query(
        `insert into public.member (id, shooting_club_id, name, is_admin)
         values ${memberRows.join(", ")}`,
        memberParams,
    );

    await stack.pool.query(
        `insert into public.member_auth_identity (auth_user_id, email, member_id)
         values ${identityRows.join(", ")}`,
        identityParams,
    );

    const taskRows: string[] = [];
    const taskParams: (string | number)[] = [];
    for (let i = 0; i < userCount; i += 1) {
        const baseIdx = taskParams.length;
        taskRows.push(
            `($${baseIdx + 1}, $${baseIdx + 2}, 'desc', date '2026-12-01', 1, 5, 1, 1)`,
        );
        taskParams.push(listId, `Task ${i + 1}`);
    }

    const tasks = await stack.pool.query<{ id: number }>(
        `insert into public.volunteer_task
            (volunteer_list_id, title, description, deadline, workload, max_participants, estimated_hours, difficulty)
         values ${taskRows.join(", ")}
         returning id`,
        taskParams,
    );

    const users: SeededUser[] = tasks.rows.map((row, i) => {
        const idx = i + 1;
        const authUserId = `00000000-0000-0000-0000-${padId(idx).padStart(12, "0")}`;
        const memberId = `m-${idx}`;
        return {
            memberId,
            authUserId,
            taskId: Number(row.id),
            supabase: buildSupabaseClient(stack.postgrestUrl, authUserId),
        };
    });

    return { clubId, users };
};

const buildSupabaseClient = (postgrestUrl: string, authUserId: string) => {
    const jwt = signTestJwt(getJwtSecret(), authUserId, "authenticated");
    const rest = new PostgrestClient(postgrestUrl, {
        headers: { Authorization: `Bearer ${jwt}` },
    });
    return { from: rest.from.bind(rest), rpc: rest.rpc.bind(rest) };
};

const makeReq = (taskId: number) =>
    new Request(`http://localhost/api/dugnad/tasks/${taskId}/toggle`, { method: "POST" });

const ctx = (taskId: number) => ({ params: Promise.resolve({ taskId: String(taskId) }) });

interface StepResult {
    concurrency: number;
    requests: number;
    okCount: number;
    errorCount: number;
    totalMs: number;
    throughputPerSec: number;
    p50: number;
    p95: number;
    p99: number;
    max: number;
}

const percentile = (sorted: number[], p: number): number => {
    if (sorted.length === 0) return 0;
    const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
    return sorted[Math.max(0, idx)];
};

const runStep = async (
    world: SeededWorld,
    clubId: number,
    concurrency: number,
): Promise<StepResult> => {
    const selected = world.users.slice(0, concurrency);

    vi.mocked(requireDugnadMember).mockImplementation(async (req: Request) => {
        const url = new URL(req.url);
        const taskIdStr = url.pathname.split("/").at(-2);
        const user = selected.find((u) => String(u.taskId) === taskIdStr);
        if (!user) {
            return {
                ok: false,
                response: NextResponse.json({ error: "not_found" }, { status: 404 }),
            };
        }
        return {
            ok: true,
            currentMember: {
                memberId: user.memberId,
                memberName: user.memberId,
                clubId,
                isAdmin: false,
            },
            routeClient: {
                authUserId: user.authUserId,
                supabase: user.supabase as never,
                applyCookies: mockApplyCookies,
            },
        };
    });

    const start = performance.now();
    const results = await Promise.all(
        selected.map(async (user) => {
            const reqStart = performance.now();
            const res = await POST(makeReq(user.taskId), ctx(user.taskId));
            return { status: res.status, ms: performance.now() - reqStart };
        }),
    );
    const totalMs = performance.now() - start;

    const latencies = results.map((r) => r.ms).sort((a, b) => a - b);
    const okCount = results.filter((r) => r.status === 200).length;

    return {
        concurrency,
        requests: results.length,
        okCount,
        errorCount: results.length - okCount,
        totalMs,
        throughputPerSec: (results.length / totalMs) * 1000,
        p50: percentile(latencies, 50),
        p95: percentile(latencies, 95),
        p99: percentile(latencies, 99),
        max: latencies[latencies.length - 1] ?? 0,
    };
};

const formatRow = (r: StepResult): string =>
    [
        String(r.concurrency).padStart(4),
        String(r.requests).padStart(4),
        String(r.okCount).padStart(3),
        String(r.errorCount).padStart(3),
        r.p50.toFixed(1).padStart(7),
        r.p95.toFixed(1).padStart(7),
        r.p99.toFixed(1).padStart(7),
        r.max.toFixed(1).padStart(7),
        r.totalMs.toFixed(0).padStart(7),
        r.throughputPerSec.toFixed(1).padStart(7),
    ].join("  ");

skipIfNoDocker("POST /api/dugnad/tasks/[taskId]/toggle (load, real container)", () => {
    let stack: TestStack;
    let world: SeededWorld;

    beforeAll(async () => {
        stack = await startTestStack();
        await resetData(stack.pool);
        world = await seedWorld(stack, TOTAL_USERS);
    }, 180_000);

    afterAll(async () => {
        if (stack) await stack.stop();
    });

    it(`handles ramp ${RAMP_STEPS.join(" -> ")} concurrent toggles`, async () => {
        const results: StepResult[] = [];
        for (const concurrency of RAMP_STEPS) {
            await stack.pool.query(`truncate table public.member_volunteer_task`);
            const step = await runStep(world, world.clubId, concurrency);
            results.push(step);
        }

        const header =
            "conc   req  ok  err   p50ms   p95ms   p99ms   maxms   wallMs  req/s";
        const lines = results.map(formatRow);
        const report = [
            "",
            "=== toggle route load test ===",
            header,
            ...lines,
            "",
            "Notes:",
            "- Local Testcontainers Postgres + PostgREST, single machine.",
            "- Each virtual user toggles their own task (no row contention).",
            "- Numbers reflect app + DB on this hardware, NOT hosted Supabase capacity.",
            "",
        ].join("\n");

        process.stdout.write(`${report}\n`);

        expect(results.every((r) => r.errorCount === 0)).toBe(true);
    }, 120_000);
});

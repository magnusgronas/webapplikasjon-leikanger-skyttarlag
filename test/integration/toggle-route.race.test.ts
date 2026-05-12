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

const TOTAL_USERS = 100;
const MAX_PARTICIPANTS = 5;
const PRE_FILLED = 4;
const ITERATIONS = 20;

interface SeededUser {
    memberId: string;
    authUserId: string;
    supabase: ReturnType<typeof buildSupabaseClient>;
}

interface SeededWorld {
    clubId: number;
    taskId: number;
    contenders: SeededUser[];
}

const padId = (n: number) => String(n).padStart(12, "0");

const buildSupabaseClient = (postgrestUrl: string, authUserId: string) => {
    const jwt = signTestJwt(getJwtSecret(), authUserId, "authenticated");
    const rest = new PostgrestClient(postgrestUrl, {
        headers: { Authorization: `Bearer ${jwt}` },
    });
    return { from: rest.from.bind(rest), rpc: rest.rpc.bind(rest) };
};

const seedWorld = async (stack: TestStack): Promise<SeededWorld> => {
    const club = await stack.pool.query<{ id: number }>(
        `insert into public.shooting_club (name) values ('RaceClub') returning id`,
    );
    const clubId = Number(club.rows[0].id);

    const list = await stack.pool.query<{ id: number }>(
        `insert into public.volunteer_list (shooting_club_id, title)
         values ($1, 'RaceDugnad') returning id`,
        [clubId],
    );
    const listId = Number(list.rows[0].id);

    const task = await stack.pool.query<{ id: number }>(
        `insert into public.volunteer_task
            (volunteer_list_id, title, description, deadline, workload, max_participants, estimated_hours, difficulty)
         values ($1, 'Hot task', 'Everyone wants this', date '2026-12-01', 1, $2, 1, 1)
         returning id`,
        [listId, MAX_PARTICIPANTS],
    );
    const taskId = Number(task.rows[0].id);

    const authIds: string[] = [];
    const authParams: string[] = [];
    const memberRows: string[] = [];
    const memberParams: (string | number | boolean)[] = [];
    const identityRows: string[] = [];
    const identityParams: string[] = [];

    const totalSeeded = TOTAL_USERS + PRE_FILLED;
    for (let i = 0; i < totalSeeded; i += 1) {
        const idx = i + 1;
        const authUserId = `00000000-0000-0000-0000-${padId(idx)}`;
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

    const preFillRows: string[] = [];
    const preFillParams: (string | number)[] = [];
    for (let i = 0; i < PRE_FILLED; i += 1) {
        const baseIdx = preFillParams.length;
        preFillRows.push(`($${baseIdx + 1}, $${baseIdx + 2})`);
        preFillParams.push(`m-${TOTAL_USERS + i + 1}`, taskId);
    }
    await stack.pool.query(
        `insert into public.member_volunteer_task (member_id, volunteer_task_id)
         values ${preFillRows.join(", ")}`,
        preFillParams,
    );

    const contenders: SeededUser[] = [];
    for (let i = 0; i < TOTAL_USERS; i += 1) {
        const idx = i + 1;
        const authUserId = `00000000-0000-0000-0000-${padId(idx)}`;
        const memberId = `m-${idx}`;
        contenders.push({
            memberId,
            authUserId,
            supabase: buildSupabaseClient(stack.postgrestUrl, authUserId),
        });
    }

    return { clubId, taskId, contenders };
};

const makeReq = (taskId: number) =>
    new Request(`http://localhost/api/dugnad/tasks/${taskId}/toggle`, { method: "POST" });

const ctx = (taskId: number) => ({ params: Promise.resolve({ taskId: String(taskId) }) });

skipIfNoDocker("POST /api/dugnad/tasks/[taskId]/toggle (race, real container)", () => {
    let stack: TestStack;
    let world: SeededWorld;

    beforeAll(async () => {
        stack = await startTestStack();
    }, 180_000);

    afterAll(async () => {
        if (stack) await stack.stop();
    });

    it(`runs ${ITERATIONS} rounds of ${TOTAL_USERS} concurrent toggles for ${MAX_PARTICIPANTS - PRE_FILLED} slot(s)`, async () => {
        const remainingSlots = MAX_PARTICIPANTS - PRE_FILLED;

        interface RoundResult {
            round: number;
            elapsedMs: number;
            added: number;
            taskFull: number;
            other: number;
            persistedCount: number;
            overSubscribedBy: number;
        }

        const rounds: RoundResult[] = [];

        for (let round = 1; round <= ITERATIONS; round += 1) {
            vi.clearAllMocks();
            await resetData(stack.pool);
            world = await seedWorld(stack);

            vi.mocked(requireDugnadMember).mockImplementation(async (req: Request) => {
                const auth = req.headers.get("x-test-auth-user-id");
                const member = world.contenders.find((c) => c.authUserId === auth);
                if (!member) {
                    return {
                        ok: false,
                        response: NextResponse.json({ error: "not_found" }, { status: 404 }),
                    };
                }
                return {
                    ok: true,
                    currentMember: {
                        memberId: member.memberId,
                        memberName: member.memberId,
                        clubId: world.clubId,
                        isAdmin: false,
                    },
                    routeClient: {
                        authUserId: member.authUserId,
                        supabase: member.supabase as never,
                        applyCookies: mockApplyCookies,
                    },
                };
            });

            const start = performance.now();
            const responses = await Promise.all(
                world.contenders.map(async (user) => {
                    const req = new Request(makeReq(world.taskId), {
                        method: "POST",
                        headers: { "x-test-auth-user-id": user.authUserId },
                    });
                    const res = await POST(req, ctx(world.taskId));
                    return { status: res.status, body: await res.json() };
                }),
            );
            const elapsedMs = performance.now() - start;

            const added = responses.filter((r) => r.body?.status === "added").length;
            const taskFull = responses.filter((r) => r.body?.error === "task_full").length;
            const other = responses.length - added - taskFull;

            const persisted = await stack.pool.query<{ count: string }>(
                `select count(*)::text from public.member_volunteer_task
                 where volunteer_task_id = $1`,
                [world.taskId],
            );
            const persistedCount = Number(persisted.rows[0].count);
            const overSubscribedBy = Math.max(0, persistedCount - MAX_PARTICIPANTS);

            rounds.push({
                round,
                elapsedMs,
                added,
                taskFull,
                other,
                persistedCount,
                overSubscribedBy,
            });
        }

        const racesFired = rounds.filter((r) => r.overSubscribedBy > 0);
        const worstOverSub = rounds.reduce((max, r) => Math.max(max, r.overSubscribedBy), 0);
        const avgElapsed = rounds.reduce((sum, r) => sum + r.elapsedMs, 0) / rounds.length;

        const header = "round   elapsedMs  added  full  other  persisted  over";
        const lines = rounds.map((r) =>
            [
                String(r.round).padStart(5),
                r.elapsedMs.toFixed(0).padStart(11),
                String(r.added).padStart(6),
                String(r.taskFull).padStart(5),
                String(r.other).padStart(6),
                String(r.persistedCount).padStart(10),
                String(r.overSubscribedBy).padStart(5),
            ].join("  "),
        );

        const report = [
            "",
            "=== toggle race test (loop) ===",
            `max_participants:   ${MAX_PARTICIPANTS}`,
            `pre-filled:         ${PRE_FILLED}`,
            `remaining slots:    ${remainingSlots}`,
            `concurrent toggles: ${TOTAL_USERS}`,
            `iterations:         ${ITERATIONS}`,
            `avg elapsed:        ${avgElapsed.toFixed(0)} ms`,
            "",
            header,
            ...lines,
            "",
            `races fired:        ${racesFired.length} / ${ITERATIONS}`,
            `worst over-sub:     ${worstOverSub}`,
            racesFired.length > 0
                ? `RACE IS REAL: over-subscription seen on ${racesFired.length} run(s)`
                : "no race observed across all runs",
            "",
        ].join("\n");

        process.stdout.write(`${report}\n`);

        expect(rounds.every((r) => r.persistedCount <= MAX_PARTICIPANTS)).toBe(true);
    }, 600_000);
});

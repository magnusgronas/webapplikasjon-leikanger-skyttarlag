import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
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

const CONTENDERS = 100;
const MAX_PARTICIPANTS = 5;
const RACE_ROUNDS = 5;

type ToggleStatus = "added" | "removed" | "task_completed" | "task_full" | "task_not_found";
interface ToggleBody {
    status?: ToggleStatus;
    error?: string;
}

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

const seedWorld = async (
    stack: TestStack,
    contenderCount: number,
    preFilledCount: number,
): Promise<SeededWorld> => {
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

    const totalSeeded = contenderCount + preFilledCount;
    const authIds: string[] = [];
    const authParams: string[] = [];
    const memberRows: string[] = [];
    const memberParams: (string | number | boolean)[] = [];
    const identityRows: string[] = [];
    const identityParams: string[] = [];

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

    await stack.pool.query(`insert into auth.users (id) values ${authParams.join(", ")}`, authIds);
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

    if (preFilledCount > 0) {
        const preFillRows: string[] = [];
        const preFillParams: (string | number)[] = [];
        for (let i = 0; i < preFilledCount; i += 1) {
            const baseIdx = preFillParams.length;
            preFillRows.push(`($${baseIdx + 1}, $${baseIdx + 2})`);
            preFillParams.push(`m-${contenderCount + i + 1}`, taskId);
        }
        await stack.pool.query(
            `insert into public.member_volunteer_task (member_id, volunteer_task_id)
             values ${preFillRows.join(", ")}`,
            preFillParams,
        );
    }

    const contenders: SeededUser[] = [];
    for (let i = 0; i < contenderCount; i += 1) {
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

const wireAuthMock = (world: SeededWorld) => {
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
};

const toggleAsUser = async (taskId: number, authUserId: string): Promise<ToggleBody> => {
    const req = new Request(`http://localhost/api/dugnad/tasks/${taskId}/toggle`, {
        method: "POST",
        headers: { "x-test-auth-user-id": authUserId },
    });
    const res = await POST(req, { params: Promise.resolve({ taskId: String(taskId) }) });
    return (await res.json()) as ToggleBody;
};

const countRegistrations = async (stack: TestStack, taskId: number): Promise<number> => {
    const result = await stack.pool.query<{ count: string }>(
        `select count(*)::text from public.member_volunteer_task where volunteer_task_id = $1`,
        [taskId],
    );
    return Number(result.rows[0].count);
};

skipIfNoDocker("POST /api/dugnad/tasks/[taskId]/toggle under contention", () => {
    let stack: TestStack;
    let world: SeededWorld;

    beforeAll(async () => {
        stack = await startTestStack();
    }, 180_000);

    afterAll(async () => {
        if (stack) await stack.stop();
    });

    describe(`signup race: ${CONTENDERS} members compete for 1 remaining slot`, () => {
        beforeEach(async () => {
            vi.clearAllMocks();
            await resetData(stack.pool);
            world = await seedWorld(stack, CONTENDERS, MAX_PARTICIPANTS - 1);
            wireAuthMock(world);
        });

        it.each(Array.from({ length: RACE_ROUNDS }, (_, i) => i + 1))(
            "does not over-subscribe past max_participants (round %i)",
            async () => {
                const responses = await Promise.all(
                    world.contenders.map((user) => toggleAsUser(world.taskId, user.authUserId)),
                );

                const persisted = await countRegistrations(stack, world.taskId);
                const added = responses.filter((r) => r.status === "added").length;

                expect(persisted).toBe(MAX_PARTICIPANTS);
                expect(added).toBe(1);
            },
        );
    });

    describe("unregister race: members already signed up all toggle off at once", () => {
        beforeEach(async () => {
            vi.clearAllMocks();
            await resetData(stack.pool);
            world = await seedWorld(stack, MAX_PARTICIPANTS, 0);
            wireAuthMock(world);

            const rows: string[] = [];
            const params: (string | number)[] = [];
            for (const user of world.contenders) {
                const baseIdx = params.length;
                rows.push(`($${baseIdx + 1}, $${baseIdx + 2})`);
                params.push(user.memberId, world.taskId);
            }
            await stack.pool.query(
                `insert into public.member_volunteer_task (member_id, volunteer_task_id)
                 values ${rows.join(", ")}`,
                params,
            );
        });

        it("removes every registration exactly once with no leftover rows", async () => {
            const responses = await Promise.all(
                world.contenders.map((user) => toggleAsUser(world.taskId, user.authUserId)),
            );

            const persisted = await countRegistrations(stack, world.taskId);
            const removed = responses.filter((r) => r.status === "removed").length;

            expect(persisted).toBe(0);
            expect(removed).toBe(MAX_PARTICIPANTS);
        });
    });

    describe("mixed race: half register, half unregister at the same time", () => {
        const REGISTERED_HALF = MAX_PARTICIPANTS;
        const FRESH_HALF = MAX_PARTICIPANTS;

        beforeEach(async () => {
            vi.clearAllMocks();
            await resetData(stack.pool);
            world = await seedWorld(stack, REGISTERED_HALF + FRESH_HALF, 0);
            wireAuthMock(world);

            const rows: string[] = [];
            const params: (string | number)[] = [];
            for (let i = 0; i < REGISTERED_HALF; i += 1) {
                const baseIdx = params.length;
                rows.push(`($${baseIdx + 1}, $${baseIdx + 2})`);
                params.push(world.contenders[i].memberId, world.taskId);
            }
            await stack.pool.query(
                `insert into public.member_volunteer_task (member_id, volunteer_task_id)
                 values ${rows.join(", ")}`,
                params,
            );
        });

        it("never persists more than max_participants regardless of operation order", async () => {
            const responses = await Promise.all(
                world.contenders.map((user) => toggleAsUser(world.taskId, user.authUserId)),
            );

            const persisted = await countRegistrations(stack, world.taskId);
            const removed = responses.filter((r) => r.status === "removed").length;
            const added = responses.filter((r) => r.status === "added").length;
            const rejected = responses.filter((r) => r.error === "task_full").length;

            expect(persisted).toBeLessThanOrEqual(MAX_PARTICIPANTS);
            expect(removed).toBe(REGISTERED_HALF);
            expect(added + rejected).toBe(FRESH_HALF);
        });
    });

    describe("completed-task race: contention on a task that flips to completed mid-race", () => {
        beforeEach(async () => {
            vi.clearAllMocks();
            await resetData(stack.pool);
            world = await seedWorld(stack, CONTENDERS, 0);
            wireAuthMock(world);

            await stack.pool.query(
                `update public.volunteer_task set is_completed = true where id = $1`,
                [world.taskId],
            );
        });

        it("rejects every registration attempt with task_completed", async () => {
            const responses = await Promise.all(
                world.contenders.map((user) => toggleAsUser(world.taskId, user.authUserId)),
            );

            const persisted = await countRegistrations(stack, world.taskId);
            const rejected = responses.filter((r) => r.error === "task_completed").length;

            expect(persisted).toBe(0);
            expect(rejected).toBe(CONTENDERS);
        });
    });
});

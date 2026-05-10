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
        resolveDugnadAdminTask: vi.fn(),
        buildDugnadJson: vi.fn(
            (_req: Request, apply: typeof mockApplyCookies, body: unknown, init?: ResponseInit) =>
                apply(NextResponse.json(body, init)),
        ),
    };
});

const { resolveDugnadAdminTask } = await import("@/lib/dugnad/route-auth");
const { POST } = await import("@/app/api/dugnad/tasks/[taskId]/completion/route");

const ADMIN_AUTH_USER_ID = "00000000-0000-0000-0000-000000000001";
const MEMBER_AUTH_USER_ID = "00000000-0000-0000-0000-000000000002";

interface SeededWorld {
    clubId: number;
    adminMemberId: string;
    plainMemberId: string;
    taskId: number;
}

const seedWorld = async (stack: TestStack): Promise<SeededWorld> => {
    const club = await stack.pool.query<{ id: number }>(
        `insert into public.shooting_club (name) values ('Testlaget') returning id`,
    );
    const clubId = Number(club.rows[0].id);

    await stack.pool.query(`insert into auth.users (id) values ($1), ($2)`, [
        ADMIN_AUTH_USER_ID,
        MEMBER_AUTH_USER_ID,
    ]);

    await stack.pool.query(
        `insert into public.member (id, shooting_club_id, name, is_admin)
         values ('admin-1', $1, 'Admin', true), ('plain-1', $1, 'Plain', false)`,
        [clubId],
    );

    await stack.pool.query(
        `insert into public.member_auth_identity (auth_user_id, email, member_id)
         values ($1, 'admin@example.com', 'admin-1'), ($2, 'plain@example.com', 'plain-1')`,
        [ADMIN_AUTH_USER_ID, MEMBER_AUTH_USER_ID],
    );

    const list = await stack.pool.query<{ id: number }>(
        `insert into public.volunteer_list (shooting_club_id, title) values ($1, 'Dugnad') returning id`,
        [clubId],
    );

    const task = await stack.pool.query<{ id: number }>(
        `insert into public.volunteer_task
            (volunteer_list_id, title, description, deadline, workload, max_participants)
         values ($1, 'Banevedlikehold', 'Slå gress', date '2026-12-01', 6, 3)
         returning id`,
        [list.rows[0].id],
    );

    return {
        clubId,
        adminMemberId: "admin-1",
        plainMemberId: "plain-1",
        taskId: Number(task.rows[0].id),
    };
};

const buildSupabaseClient = (postgrestUrl: string, authUserId: string) => {
    const jwt = signTestJwt(getJwtSecret(), authUserId, "authenticated");
    const rest = new PostgrestClient(postgrestUrl, {
        headers: { Authorization: `Bearer ${jwt}` },
    });
    return { from: rest.from.bind(rest), rpc: rest.rpc.bind(rest) };
};

const mockAdminGuard = (
    stack: TestStack,
    world: SeededWorld,
    actor: { memberId: string; authUserId: string; isAdmin: boolean },
    overrideTaskId?: number,
) => {
    const supabase = buildSupabaseClient(stack.postgrestUrl, actor.authUserId);
    vi.mocked(resolveDugnadAdminTask).mockResolvedValue({
        ok: true,
        currentMember: {
            memberId: actor.memberId,
            memberName: actor.memberId,
            clubId: world.clubId,
            isAdmin: actor.isAdmin,
        },
        routeClient: {
            authUserId: actor.authUserId,
            supabase: supabase as never,
            applyCookies: mockApplyCookies,
        },
        taskId: overrideTaskId ?? world.taskId,
    });
};

const makeReq = (taskId: number, body: unknown) =>
    new Request(`http://localhost/api/dugnad/tasks/${taskId}/completion`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });

const ctx = (taskId: number) => ({ params: Promise.resolve({ taskId: String(taskId) }) });

skipIfNoDocker("POST /api/dugnad/tasks/[taskId]/completion (real container)", () => {
    let stack: TestStack;
    let world: SeededWorld;

    beforeAll(async () => {
        stack = await startTestStack();
    }, 120_000);

    afterAll(async () => {
        if (stack) await stack.stop();
    });

    beforeEach(async () => {
        vi.clearAllMocks();
        await resetData(stack.pool);
        world = await seedWorld(stack);
    });

    it("forwards the auth response when the admin guard fails", async () => {
        const forbidden = NextResponse.json({ error: "admin_required" }, { status: 403 });
        vi.mocked(resolveDugnadAdminTask).mockResolvedValue({ ok: false, response: forbidden });

        const res = await POST(makeReq(world.taskId, { completed: true }), ctx(world.taskId));

        expect(res.status).toBe(403);
        const body = await res.json();
        expect(body.error).toBe("admin_required");
    });

    it("returns 400 when the body is missing the boolean completed flag", async () => {
        mockAdminGuard(stack, world, {
            memberId: world.adminMemberId,
            authUserId: ADMIN_AUTH_USER_ID,
            isAdmin: true,
        });

        const res = await POST(makeReq(world.taskId, { completed: "yes" }), ctx(world.taskId));

        expect(res.status).toBe(400);
        const body = await res.json();
        expect(body.error).toBe("invalid_completion_state");

        const taskRow = await stack.pool.query<{ is_completed: boolean }>(
            `select is_completed from public.volunteer_task where id = $1`,
            [world.taskId],
        );
        expect(taskRow.rows[0].is_completed).toBe(false);
    });

    it("marks the task complete and stamps completed_at on every registration", async () => {
        await stack.pool.query(
            `insert into public.member_volunteer_task (member_id, volunteer_task_id) values ($1, $2), ($3, $2)`,
            [world.plainMemberId, world.taskId, world.adminMemberId],
        );

        mockAdminGuard(stack, world, {
            memberId: world.adminMemberId,
            authUserId: ADMIN_AUTH_USER_ID,
            isAdmin: true,
        });

        const res = await POST(makeReq(world.taskId, { completed: true }), ctx(world.taskId));

        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body.status).toBe("completed");

        const taskRow = await stack.pool.query<{ is_completed: boolean }>(
            `select is_completed from public.volunteer_task where id = $1`,
            [world.taskId],
        );
        expect(taskRow.rows[0].is_completed).toBe(true);

        const stamps = await stack.pool.query<{ count: string }>(
            `select count(*)::text from public.member_volunteer_task
             where volunteer_task_id = $1 and completed_at is not null`,
            [world.taskId],
        );
        expect(stamps.rows[0].count).toBe("2");
    });

    it("reopens a completed task and clears completed_at", async () => {
        await stack.pool.query(
            `update public.volunteer_task set is_completed = true where id = $1`,
            [world.taskId],
        );
        await stack.pool.query(
            `insert into public.member_volunteer_task (member_id, volunteer_task_id, completed_at)
             values ($1, $2, now())`,
            [world.plainMemberId, world.taskId],
        );

        mockAdminGuard(stack, world, {
            memberId: world.adminMemberId,
            authUserId: ADMIN_AUTH_USER_ID,
            isAdmin: true,
        });

        const res = await POST(makeReq(world.taskId, { completed: false }), ctx(world.taskId));

        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body.status).toBe("reopened");

        const taskRow = await stack.pool.query<{ is_completed: boolean }>(
            `select is_completed from public.volunteer_task where id = $1`,
            [world.taskId],
        );
        expect(taskRow.rows[0].is_completed).toBe(false);

        const stamps = await stack.pool.query<{ count: string }>(
            `select count(*)::text from public.member_volunteer_task
             where volunteer_task_id = $1 and completed_at is not null`,
            [world.taskId],
        );
        expect(stamps.rows[0].count).toBe("0");
    });

    it("returns 500 with task_complete_failed when the RPC raises (non-admin caller)", async () => {
        mockAdminGuard(stack, world, {
            memberId: world.plainMemberId,
            authUserId: MEMBER_AUTH_USER_ID,
            isAdmin: false,
        });

        const res = await POST(makeReq(world.taskId, { completed: true }), ctx(world.taskId));

        expect(res.status).toBe(500);
        const body = await res.json();
        expect(body.error).toBe("task_complete_failed");

        const taskRow = await stack.pool.query<{ is_completed: boolean }>(
            `select is_completed from public.volunteer_task where id = $1`,
            [world.taskId],
        );
        expect(taskRow.rows[0].is_completed).toBe(false);
    });
});

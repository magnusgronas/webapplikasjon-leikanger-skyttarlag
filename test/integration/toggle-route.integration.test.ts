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
            (volunteer_list_id, title, description, deadline, workload, max_participants, estimated_hours, difficulty)
         values ($1, 'Banevedlikehold', 'Slå gress', date '2026-12-01', 6, 3, 3, 2)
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

const mockAuthAs = (
    stack: TestStack,
    world: SeededWorld,
    actor: { memberId: string; authUserId: string; isAdmin: boolean },
) => {
    const supabase = buildSupabaseClient(stack.postgrestUrl, actor.authUserId);
    vi.mocked(requireDugnadMember).mockResolvedValue({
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
    });
};

const asPlainMember = (stack: TestStack, world: SeededWorld) =>
    mockAuthAs(stack, world, {
        memberId: world.plainMemberId,
        authUserId: MEMBER_AUTH_USER_ID,
        isAdmin: false,
    });

const makeReq = (taskId: number | string) =>
    new Request(`http://localhost/api/dugnad/tasks/${taskId}/toggle`, { method: "POST" });

const ctx = (taskId: number | string) => ({ params: Promise.resolve({ taskId: String(taskId) }) });

skipIfNoDocker("POST /api/dugnad/tasks/[taskId]/toggle (real container)", () => {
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

    it("returns 401 when the auth guard rejects the request", async () => {
        const unauthorized = NextResponse.json({ error: "not_authenticated" }, { status: 401 });
        vi.mocked(requireDugnadMember).mockResolvedValue({ ok: false, response: unauthorized });

        const res = await POST(makeReq(world.taskId), ctx(world.taskId));

        expect(res.status).toBe(401);
        const body = await res.json();
        expect(body.error).toBe("not_authenticated");
    });

    it("returns 400 for a non-numeric task id", async () => {
        asPlainMember(stack, world);

        const res = await POST(makeReq("abc"), ctx("abc"));

        expect(res.status).toBe(400);
        const body = await res.json();
        expect(body.error).toBe("invalid_task_id");
    });

    it("registers a member when there is room and persists the row", async () => {
        asPlainMember(stack, world);

        const res = await POST(makeReq(world.taskId), ctx(world.taskId));

        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body.status).toBe("added");

        const persisted = await stack.pool.query<{ count: string }>(
            `select count(*)::text from public.member_volunteer_task
             where member_id = $1 and volunteer_task_id = $2`,
            [world.plainMemberId, world.taskId],
        );
        expect(persisted.rows[0].count).toBe("1");
    });

    it("removes an existing registration when the member is already signed up", async () => {
        await stack.pool.query(
            `insert into public.member_volunteer_task (member_id, volunteer_task_id) values ($1, $2)`,
            [world.plainMemberId, world.taskId],
        );

        asPlainMember(stack, world);

        const res = await POST(makeReq(world.taskId), ctx(world.taskId));

        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body.status).toBe("removed");

        const remaining = await stack.pool.query<{ count: string }>(
            `select count(*)::text from public.member_volunteer_task
             where member_id = $1 and volunteer_task_id = $2`,
            [world.plainMemberId, world.taskId],
        );
        expect(remaining.rows[0].count).toBe("0");
    });

    it("returns 409 when the task is already completed", async () => {
        await stack.pool.query(
            `update public.volunteer_task set is_completed = true where id = $1`,
            [world.taskId],
        );

        asPlainMember(stack, world);

        const res = await POST(makeReq(world.taskId), ctx(world.taskId));

        expect(res.status).toBe(409);
        const body = await res.json();
        expect(body.error).toBe("task_completed");
    });

    it("returns 409 when the task is at max participants", async () => {
        await stack.pool.query(
            `update public.volunteer_task set max_participants = 1 where id = $1`,
            [world.taskId],
        );
        await stack.pool.query(
            `insert into public.member_volunteer_task (member_id, volunteer_task_id) values ($1, $2)`,
            [world.adminMemberId, world.taskId],
        );

        asPlainMember(stack, world);

        const res = await POST(makeReq(world.taskId), ctx(world.taskId));

        expect(res.status).toBe(409);
        const body = await res.json();
        expect(body.error).toBe("task_full");
    });

    it("returns 404 when the task belongs to another club (RLS isolation)", async () => {
        const otherClub = await stack.pool.query<{ id: number }>(
            `insert into public.shooting_club (name) values ('Otherlaget') returning id`,
        );
        const otherList = await stack.pool.query<{ id: number }>(
            `insert into public.volunteer_list (shooting_club_id, title) values ($1, 'Other') returning id`,
            [otherClub.rows[0].id],
        );
        const otherTask = await stack.pool.query<{ id: number }>(
            `insert into public.volunteer_task
                (volunteer_list_id, title, description, deadline, workload, max_participants)
             values ($1, 'Other', 'desc', date '2026-12-01', 1, 5)
             returning id`,
            [otherList.rows[0].id],
        );

        asPlainMember(stack, world);

        const res = await POST(makeReq(otherTask.rows[0].id), ctx(otherTask.rows[0].id));

        expect(res.status).toBe(404);
        const body = await res.json();
        expect(body.error).toBe("task_not_found");
    });
});

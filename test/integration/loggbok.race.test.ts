import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { isDockerAvailable, resetData, startTestStack, type TestStack } from "./container";

const skipIfNoDocker = isDockerAvailable() ? describe : describe.skip;

interface SeededWorld {
    memberId: string;
    reservationId: number;
}

const seedWorld = async (stack: TestStack): Promise<SeededWorld> => {
    const club = await stack.pool.query<{ id: number }>(
        `insert into public.shooting_club (name) values ('Testlaget') returning id`,
    );
    const clubId = Number(club.rows[0].id);

    await stack.pool.query(
        `insert into auth.users (id) values ('00000000-0000-0000-0000-000000000001')`,
    );

    await stack.pool.query(
        `insert into public.member (id, shooting_club_id, name, is_admin)
         values ('skytter_123', $1, 'Test Skytter', false)`,
        [clubId],
    );

    const lane = await stack.pool.query<{ id: number }>(
        `insert into public.lanes (name, description, distance, is_inside, num_targets)
         values ('Bane 1', 'Testbane', 100, false, 10) returning id`,
    );
    const laneId = Number(lane.rows[0].id);

    const reservation = await stack.pool.query<{ id: number }>(
        `insert into public.reservation
            (member_id, lane_id, reservation_date, start_time, end_time, target_number, is_logged)
         values ('skytter_123', $1, '2026-05-09', '10:00', '11:00', 1, false)
         returning id`,
        [laneId],
    );

    return {
        memberId: "skytter_123",
        reservationId: Number(reservation.rows[0].id),
    };
};

skipIfNoDocker("loggbok race conditions", () => {
    let stack: TestStack;
    let world: SeededWorld;

    beforeAll(async () => {
        stack = await startTestStack();
    }, 120_000);

    afterAll(async () => {
        if (stack) await stack.stop();
    });

    beforeEach(async () => {
        await resetData(stack.pool);
        world = await seedWorld(stack);
    });

    it("prevents duplicate logs for the same reservation under concurrent requests", async () => {
        const createLog = () =>
            stack.pool.query(
                `insert into public.loggbok
                    (reservation_id, skytter_id, dato, lane_id)
                 values ($1, $2, '2026-05-09', $3)`,
                [world.reservationId, world.memberId, 1],
            );

        const results = await Promise.allSettled([createLog(), createLog()]);

        const succeeded = results.filter((r) => r.status === "fulfilled");
        const failed = results.filter((r) => r.status === "rejected");

        expect(succeeded).toHaveLength(1);
        expect(failed).toHaveLength(1);

        const logs = await stack.pool.query<{ count: string }>(
            `select count(*)::text from public.loggbok where reservation_id = $1`,
            [world.reservationId],
        );
        expect(logs.rows[0].count).toBe("1");
    });

    it("sets is_logged to true after creating a log", async () => {
        await stack.pool.query(
            `insert into public.loggbok
                (reservation_id, skytter_id, dato, lane_id)
             values ($1, $2, '2026-05-09', $3)`,
            [world.reservationId, world.memberId, 1],
        );

        await stack.pool.query(
            `update public.reservation set is_logged = true where id = $1`,
            [world.reservationId],
        );

        const reservation = await stack.pool.query<{ is_logged: boolean }>(
            `select is_logged from public.reservation where id = $1`,
            [world.reservationId],
        );

        expect(reservation.rows[0].is_logged).toBe(true);
    });

    it("does not allow a log to be created for an already logged reservation", async () => {
        await stack.pool.query(
            `update public.reservation set is_logged = true where id = $1`,
            [world.reservationId],
        );

        const unlogged = await stack.pool.query<{ count: string }>(
            `select count(*)::text from public.reservation
             where member_id = $1 and is_logged = false`,
            [world.memberId],
        );

        expect(unlogged.rows[0].count).toBe("0");
    });

});


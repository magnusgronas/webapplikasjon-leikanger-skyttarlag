import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
    GenericContainer,
    Network,
    type StartedNetwork,
    type StartedTestContainer,
    Wait,
} from "testcontainers";
import { Pool } from "pg";

export interface TestStack {
    pool: Pool;
    postgrestUrl: string;
    network: StartedNetwork;
    postgres: StartedTestContainer;
    postgrest: StartedTestContainer;
    stop: () => Promise<void>;
}

const POSTGRES_IMAGE = "postgres:17-alpine";
const POSTGREST_IMAGE = "postgrest/postgrest:v12.2.3";
const SCHEMA_PATH = join(__dirname, "schema.sql");

const PG_DB = "test";
const PG_USER = "postgres";

const buildPgUri = (user: string, password: string, host: string, port: number, db: string) => {
    const scheme = "postgres";
    const creds = `${encodeURIComponent(user)}:${encodeURIComponent(password)}`;
    const target = `${host}:${port}/${db}`;
    return `${scheme}://${creds}@${target}`;
};

const TEST_PG_PASSWORD = process.env.TEST_PG_PASSWORD ?? "test";
const TEST_AUTHENTICATOR_PASSWORD = process.env.TEST_AUTHENTICATOR_PASSWORD ?? "authenticator";
const TEST_JWT_SECRET =
    process.env.TEST_JWT_SECRET ?? "test-jwt-secret-at-least-32-characters-long-aaaaaa";

/**
 * Returns true when a Docker daemon is reachable on this machine.
 *
 * @returns Whether `docker info` succeeds.
 */
export const isDockerAvailable = (): boolean => {
    try {
        execSync("docker info", { stdio: "ignore" });
        return true;
    } catch {
        return false;
    }
};

/**
 * Boots a fresh Postgres + PostgREST stack, applies schema.sql, and returns
 * connection handles. Caller is responsible for invoking `stop()` on teardown.
 *
 * @returns Started stack, including a pg pool and the PostgREST URL.
 */
export const startTestStack = async (): Promise<TestStack> => {
    const network = await new Network().start();

    const postgres = await new GenericContainer(POSTGRES_IMAGE)
        .withEnvironment({
            POSTGRES_PASSWORD: TEST_PG_PASSWORD,
            POSTGRES_DB: PG_DB,
            POSTGRES_USER: PG_USER,
        })
        .withNetwork(network)
        .withNetworkAliases("postgres")
        .withExposedPorts(5432)
        .withWaitStrategy(Wait.forLogMessage(/database system is ready to accept connections/, 2))
        .start();

    const pgHost = postgres.getHost();
    const pgPort = postgres.getMappedPort(5432);

    const pool = new Pool({
        host: pgHost,
        port: pgPort,
        user: PG_USER,
        password: TEST_PG_PASSWORD,
        database: PG_DB,
        max: 5,
    });

    const schema = readFileSync(SCHEMA_PATH, "utf8");
    await pool.query(schema);
    await pool.query(`alter user authenticator with password '${TEST_AUTHENTICATOR_PASSWORD}'`);
    await pool.query(`notify pgrst, 'reload schema'`);

    const postgrest = await new GenericContainer(POSTGREST_IMAGE)
        .withEnvironment({
            PGRST_DB_URI: buildPgUri(
                "authenticator",
                TEST_AUTHENTICATOR_PASSWORD,
                "postgres",
                5432,
                PG_DB,
            ),
            PGRST_DB_SCHEMAS: "public",
            PGRST_DB_ANON_ROLE: "anon",
            PGRST_JWT_SECRET: TEST_JWT_SECRET,
        })
        .withNetwork(network)
        .withExposedPorts(3000)
        .withWaitStrategy(Wait.forHttp("/", 3000).forStatusCode(200))
        .start();

    const postgrestUrl = `http://${postgrest.getHost()}:${postgrest.getMappedPort(3000)}`;

    return {
        pool,
        postgrestUrl,
        network,
        postgres,
        postgrest,
        async stop() {
            await pool.end();
            await postgrest.stop();
            await postgres.stop();
            await network.stop();
        },
    };
};

/**
 * Returns the JWT secret used by the PostgREST container.
 *
 * @returns Test JWT secret string.
 */
export const getJwtSecret = (): string => TEST_JWT_SECRET;

/**
 * Removes all rows from app tables while preserving schema, RLS, and policies.
 * Sequences are restarted so identity columns produce predictable IDs per test.
 *
 * @param pool Postgres pool.
 */
export const resetData = async (pool: Pool): Promise<void> => {
    await pool.query(`
        truncate table
            public.member_volunteer_task,
            public.volunteer_task,
            public.volunteer_list,
            public.member_auth_identity,
            public.member_dfs_session,
            public.member,
            public.shooting_club,
            public.document,
            public.loggbok_image,
            public.loggbok,
            public.reservation,
            public.fixed_time_lane,
            public.fixed_time,
            public.training_group_schedule,
            public.training_group_member,
            public.training_group,
            public.lanes
        restart identity cascade;
        delete from auth.users;
    `);
};

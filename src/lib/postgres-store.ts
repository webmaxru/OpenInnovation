import { createHash } from "node:crypto";
import { Pool, type PoolClient, type PoolConfig } from "pg";
import { DomainError, ensure } from "./domain";
import type { State } from "./model";
import { decodeState, encodeState } from "./state-codec";
import type { StateStore } from "./store";

export function postgresConfig(
  env: Partial<NodeJS.ProcessEnv> = process.env,
): PoolConfig {
  ensure(
    env.POSTGRES_URL,
    "Configure POSTGRES_URL for PostgreSQL storage.",
    503,
  );
  let url: URL;
  try {
    url = new URL(env.POSTGRES_URL);
  } catch {
    throw new Error("POSTGRES_URL must be a PostgreSQL connection URL.");
  }
  ensure(
    ["postgres:", "postgresql:"].includes(url.protocol) &&
      url.hostname &&
      url.pathname.length > 1 &&
      !url.search &&
      !url.hash,
    "POSTGRES_URL must specify a database without query or fragment options.",
    503,
  );
  const local =
    env.NODE_ENV !== "production" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  return {
    host: url.hostname.replace(/^\[|\]$/g, ""),
    port: url.port ? Number(url.port) : 5432,
    database: decodeURIComponent(url.pathname.slice(1)),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    ssl: local
      ? false
      : { rejectUnauthorized: true, ca: env.POSTGRES_CA_CERT || undefined },
    max: 5,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 30000,
    options:
      "-c statement_timeout=15000 -c lock_timeout=5000 -c idle_in_transaction_session_timeout=15000",
    application_name: "openinnovation",
  };
}

export function createPostgresPool(
  env: Partial<NodeJS.ProcessEnv> = process.env,
) {
  const pool = new Pool(postgresConfig(env));
  pool.on("error", () => {
    console.error(
      JSON.stringify({ level: "error", type: "PostgresIdleConnectionFailure" }),
    );
  });
  return pool;
}

async function transaction<T>(
  pool: Pool,
  operation: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  let discard = false;
  try {
    await client.query("BEGIN");
    const result = await operation(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {
      discard = true;
      console.error(
        JSON.stringify({ level: "error", type: "PostgresRollbackFailure" }),
      );
    }
    throw error;
  } finally {
    client.release(discard);
  }
}

async function load(client: Pool | PoolClient, lock = false): Promise<State> {
  const result = await client
    .query<{ data: string }>(
      `SELECT data FROM public.oi_state WHERE id = 1${lock ? " FOR UPDATE" : ""}`,
    )
    .catch((error: unknown) => {
      if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        error.code === "42P01"
      ) {
        throw new DomainError(
          503,
          "PostgreSQL state is not initialized. Run the explicit storage migration.",
        );
      }
      throw error;
    });
  ensure(
    result.rows.length === 1,
    "PostgreSQL state is not initialized. Run the explicit storage migration.",
    503,
  );
  return decodeState(result.rows[0].data);
}

export class PostgresStore implements StateStore {
  constructor(private pool: Pool) {}

  read() {
    return load(this.pool);
  }

  transact<T>(operation: (state: State) => T): Promise<T> {
    return transaction(this.pool, async (client) => {
      const state = await load(client, true);
      const result = operation(state);
      state.revision++;
      await client.query("UPDATE public.oi_state SET data = $1 WHERE id = 1", [
        encodeState(state),
      ]);
      return result;
    });
  }
}

export async function importPostgresSnapshot(
  pool: Pool,
  text: string,
  expectedSha256: string,
) {
  const sha256 = createHash("sha256").update(text).digest("hex");
  ensure(
    /^[a-f0-9]{64}$/.test(expectedSha256) && sha256 === expectedSha256,
    "Snapshot checksum mismatch. No data was imported.",
  );
  const state = decodeState(text);
  await transaction(pool, async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(187541, 1)");
    // Text preserves the exact serialization used by existing evidence hashes.
    await client.query(
      "CREATE TABLE IF NOT EXISTS public.oi_state (id smallint PRIMARY KEY CHECK (id = 1), data text NOT NULL)",
    );
    const existing = await client.query("SELECT id FROM public.oi_state");
    ensure(
      existing.rows.length === 0,
      "Destination already contains state. Import never overwrites it.",
      409,
    );
    await client.query(
      "INSERT INTO public.oi_state (id, data) VALUES (1, $1)",
      [text],
    );
  });
  return { sha256, revision: state.revision, bytes: Buffer.byteLength(text) };
}

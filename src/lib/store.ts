import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { setTimeout as sleep } from "node:timers/promises";
import {
  DefaultAzureCredential,
  ManagedIdentityCredential,
} from "@azure/identity";
import { BlobServiceClient, type BlockBlobClient } from "@azure/storage-blob";
import { DomainError, ensure } from "./domain";
import { emptyState, type State } from "./model";
import { localSeed } from "./seed";

export interface StateStore {
  read(): Promise<State>;
  transact<T>(operation: (state: State) => T): Promise<T>;
}
function decode(text: string): State {
  const value: State = JSON.parse(text);
  ensure(
    value.schemaVersion === 1 &&
      Array.isArray(value.events) &&
      Array.isArray(value.operations),
    "Unsupported data format. Restore or migrate the store before starting.",
    503,
  );
  return value;
}
function encode(state: State): string {
  const text = JSON.stringify(state);
  ensure(
    Buffer.byteLength(text) <= 16 * 1024 * 1024,
    "The pilot data limit has been reached. Contact the operator to migrate storage; no changes were saved.",
    503,
  );
  return text;
}
export class SqliteStore implements StateStore {
  private db: DatabaseSync;
  constructor(path: string, initial: State = emptyState()) {
    if (path !== ":memory:")
      mkdirSync(dirname(resolve(path)), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec(
      "PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; CREATE TABLE IF NOT EXISTS platform (id INTEGER PRIMARY KEY CHECK(id = 1), data TEXT NOT NULL)",
    );
    this.db
      .prepare("INSERT OR IGNORE INTO platform(id, data) VALUES (1, ?)")
      .run(encode(initial));
  }
  async read() {
    const row = this.db.prepare("SELECT data FROM platform WHERE id = 1").get();
    ensure(
      row && typeof row.data === "string",
      "Data store is unavailable.",
      503,
    );
    return decode(row.data);
  }
  async transact<T>(operation: (state: State) => T): Promise<T> {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const row = this.db
        .prepare("SELECT data FROM platform WHERE id = 1")
        .get();
      ensure(
        row && typeof row.data === "string",
        "Data store is unavailable.",
        503,
      );
      const state = decode(row.data);
      const result = operation(state);
      state.revision++;
      this.db
        .prepare("UPDATE platform SET data = ? WHERE id = 1")
        .run(encode(state));
      this.db.exec("COMMIT");
      return result;
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }
  close() {
    this.db.close();
  }
}
function httpStatus(error: unknown): number | undefined {
  return typeof error === "object" &&
    error !== null &&
    "statusCode" in error &&
    typeof error.statusCode === "number"
    ? error.statusCode
    : undefined;
}
export class BlobStore implements StateStore {
  constructor(private blob: BlockBlobClient) {}
  private async load(): Promise<{ state: State; etag: string | undefined }> {
    try {
      const response = await this.blob.download();
      ensure(
        response.readableStreamBody,
        "Storage returned an empty response.",
        503,
      );
      const chunks: Buffer[] = [];
      let size = 0;
      for await (const chunk of response.readableStreamBody) {
        const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        size += buffer.length;
        ensure(
          size <= 16 * 1024 * 1024,
          "Stored state exceeds the pilot size limit.",
          503,
        );
        chunks.push(buffer);
      }
      ensure(response.etag, "Storage did not supply a concurrency token.", 503);
      return {
        state: decode(Buffer.concat(chunks).toString("utf8")),
        etag: response.etag,
      };
    } catch (error) {
      if (
        httpStatus(error) === 404 &&
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "BlobNotFound"
      ) {
        return { state: emptyState(), etag: undefined };
      }
      throw error;
    }
  }
  async read() {
    return (await this.load()).state;
  }
  async transact<T>(operation: (state: State) => T): Promise<T> {
    for (let attempt = 0; attempt < 12; attempt++) {
      const { state, etag } = await this.load();
      const result = operation(state);
      state.revision++;
      const data = encode(state);
      try {
        await this.blob.upload(data, Buffer.byteLength(data), {
          conditions: etag ? { ifMatch: etag } : { ifNoneMatch: "*" },
          blobHTTPHeaders: { blobContentType: "application/json" },
        });
        return result;
      } catch (error) {
        if (httpStatus(error) !== 412 && httpStatus(error) !== 409) throw error;
        await sleep(Math.min(20 * 2 ** attempt, 1000) + Math.random() * 40);
      }
    }
    throw new DomainError(
      503,
      "The event is busy. No change was acknowledged. Retry the same operation in a moment.",
    );
  }
}
let service: BlobServiceClient | undefined;
export function blobService(): BlobServiceClient {
  if (!service) {
    const endpoint = process.env.AZURE_STORAGE_BLOB_ENDPOINT;
    ensure(
      endpoint &&
        /^https:\/\/[a-z0-9]+\.blob\.core\.windows\.net\/?$/.test(endpoint),
      "Configure a valid Azure Blob Storage endpoint.",
      503,
    );
    service = new BlobServiceClient(
      endpoint,
      process.env.NODE_ENV === "production"
        ? new ManagedIdentityCredential({
            clientId: process.env.AZURE_CLIENT_ID,
          })
        : new DefaultAzureCredential(),
    );
  }
  return service;
}
let singleton: StateStore | undefined;
export function store(): StateStore {
  if (!singleton) {
    if (process.env.AZURE_STORAGE_BLOB_ENDPOINT)
      singleton = new BlobStore(
        blobService()
          .getContainerClient("platform")
          .getBlockBlobClient("state.json"),
      );
    else {
      ensure(
        process.env.NODE_ENV !== "production",
        "Durable Azure storage is not configured. Production cannot use local or demo storage.",
        503,
      );
      singleton = new SqliteStore(
        process.env.DATA_FILE ?? resolve(".data", "platform.sqlite"),
        process.env.DEV_AUTH === "1" ? localSeed() : emptyState(),
      );
    }
  }
  return singleton;
}

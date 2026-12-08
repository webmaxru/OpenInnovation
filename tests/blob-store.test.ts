import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import { BlockBlobClient } from "@azure/storage-blob";
import { BlobStore } from "../src/lib/store";

test("Blob adapter uses real SDK conditional requests to preserve concurrent writes and rollback", async () => {
  let data: Buffer | undefined;
  let revision = 0;
  let conflicts = 0;
  let readsFail = false;
  const server = createServer(async (request, response) => {
    const fail = (status: number, code: string) => {
      response.writeHead(status, {
        "x-ms-error-code": code,
        "Content-Type": "application/xml",
      });
      response.end(`<Error><Code>${code}</Code></Error>`);
    };
    if (request.method === "GET") {
      if (readsFail) return fail(404, "ContainerNotFound");
      if (!data) return fail(404, "BlobNotFound");
      response.writeHead(200, {
        ETag: `"${revision}"`,
        "Content-Length": data.length,
        "Content-Type": "application/json",
      });
      response.end(data);
      return;
    }
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(Buffer.from(chunk));
    if (
      (request.headers["if-none-match"] === "*" && data) ||
      (request.headers["if-match"] &&
        request.headers["if-match"] !== `"${revision}"`)
    ) {
      conflicts++;
      return fail(412, "ConditionNotMet");
    }
    data = Buffer.concat(chunks);
    revision++;
    response.writeHead(201, { ETag: `"${revision}"` });
    response.end();
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address() as AddressInfo;
  const connect = () =>
    new BlobStore(
      new BlockBlobClient(
        `http://127.0.0.1:${address.port}/testaccount/platform/state.json`,
        undefined,
        { retryOptions: { maxTries: 1 } },
      ),
    );
  try {
    assert.equal((await connect().read()).revision, 0);
    await Promise.all(
      Array.from({ length: 8 }, () => connect().transact(() => undefined)),
    );
    assert.equal((await connect().read()).revision, 8);
    assert.ok(conflicts > 0, "The test must exercise an actual ETag collision");
    await assert.rejects(
      connect().transact((state) => {
        state.revision = 999;
        throw new Error("rollback");
      }),
      /rollback/,
    );
    assert.equal((await connect().read()).revision, 8);
    readsFail = true;
    await assert.rejects(connect().read(), /ContainerNotFound/);
    await assert.rejects(
      connect().transact(() => undefined),
      /ContainerNotFound/,
    );
    assert.equal(revision, 8);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
});

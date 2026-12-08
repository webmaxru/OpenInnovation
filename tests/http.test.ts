import assert from "node:assert/strict";
import test from "node:test";
import { z } from "zod";
import { DomainError } from "../src/lib/domain";
import { failure, json } from "../src/lib/http";

test("API failures return a server-generated correlation ID in the body and header", async () => {
  const response = failure(new DomainError(409, "Conflict."));
  const body = await response.json();

  assert.equal(response.status, 409);
  assert.match(body.requestId, /^[0-9a-f-]{36}$/i);
  assert.equal(response.headers.get("X-Request-ID"), body.requestId);
  assert.equal(body.error, "Conflict.");
});

test("validation failures include the server-generated correlation ID", async () => {
  const error = z.string().safeParse(1).error;
  assert(error);

  const response = failure(error);
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.requestId, response.headers.get("X-Request-ID"));
  assert.match(body.error, /Invalid input/);
});

test("unexpected failures log a matching ID without exposing exception details", async () => {
  const originalError = console.error;
  const logs: string[] = [];
  console.error = (message?: unknown) => logs.push(String(message));

  try {
    const response = failure(new Error("private diagnostic detail"));
    const body = await response.json();
    assert.equal(logs.length, 1);
    const log = JSON.parse(logs[0]);

    assert.equal(response.status, 500);
    assert.equal(body.requestId, response.headers.get("X-Request-ID"));
    assert.equal(body.requestId, log.requestId);
    assert.equal(log.level, "error");
    assert.equal(log.type, "Error");
    assert.doesNotMatch(logs.join(" "), /private diagnostic detail/);
  } finally {
    console.error = originalError;
  }
});

test("successful JSON responses do not receive a failure correlation ID", () => {
  const response = json({ status: "ok" });

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("X-Request-ID"), null);
});

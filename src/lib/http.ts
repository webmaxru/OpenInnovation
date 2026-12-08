import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { DomainError, ensure } from "./domain";

export function json(data: unknown, status = 200, requestId?: string) {
  const headers = new Headers({
    "Cache-Control": "no-store, private",
    "X-Content-Type-Options": "nosniff",
  });
  if (requestId) headers.set("X-Request-ID", requestId);
  return NextResponse.json(data, {
    status,
    headers,
  });
}

export function logServerError(
  error: unknown,
  component?: string,
  requestId = randomUUID(),
) {
  console.error(
    JSON.stringify({
      level: "error",
      ...(component ? { component } : {}),
      requestId,
      type: error instanceof Error ? error.name : "UnknownError",
    }),
  );
  return requestId;
}

export function failure(error: unknown) {
  const requestId = randomUUID();
  if (error instanceof DomainError)
    return json({ error: error.message, requestId }, error.status, requestId);
  if (error instanceof ZodError)
    return json(
      {
        error: error.issues
          .map((i) => `${i.path.join(".")}: ${i.message}`)
          .join("; "),
        requestId,
      },
      400,
      requestId,
    );
  logServerError(error, undefined, requestId);
  return json(
    {
      error: `The request could not be completed. Retry or contact support with reference ${requestId}.`,
      requestId,
    },
    500,
    requestId,
  );
}
export async function limitedJson(request: Request) {
  ensure(
    request.headers.get("content-type")?.split(";")[0] === "application/json",
    "Send application/json.",
    415,
  );
  ensure(
    Number(request.headers.get("content-length") ?? 0) <= 128 * 1024,
    "Request is too large.",
    413,
  );
  ensure(request.body, "Request body is missing.");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 128 * 1024) {
      await reader.cancel();
      throw new DomainError(413, "Request is too large.");
    }
    chunks.push(value);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new DomainError(400, "Request must contain valid JSON.");
  }
}

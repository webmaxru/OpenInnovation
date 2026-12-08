import { ensure } from "./domain";
import { emptyState, type State } from "./model";

export const stateSizeLimit = 16 * 1024 * 1024;

export function decodeState(text: string): State {
  ensure(
    Buffer.byteLength(text) <= stateSizeLimit,
    "Stored state exceeds the pilot size limit.",
    503,
  );
  const value: State = JSON.parse(text);
  ensure(
    value &&
      value.schemaVersion === 1 &&
      Number.isSafeInteger(value.revision) &&
      value.revision >= 0 &&
      value.organizationId === "openinnovation" &&
      Object.entries(emptyState()).every(
        ([key, initial]) =>
          !Array.isArray(initial) || Array.isArray(value[key as keyof State]),
      ),
    "Unsupported data format. Restore or migrate the store before starting.",
    503,
  );
  return value;
}

export function encodeState(state: State): string {
  const text = JSON.stringify(state);
  ensure(
    Buffer.byteLength(text) <= stateSizeLimit,
    "The pilot data limit has been reached. Contact the operator to migrate storage; no changes were saved.",
    503,
  );
  return text;
}

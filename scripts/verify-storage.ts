import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { AzureCliCredential } from "@azure/identity";
import { BlobServiceClient } from "@azure/storage-blob";
import { BlobStore } from "../src/lib/store";

async function main() {
  const endpoint = process.argv[2];
  assert.ok(
    endpoint &&
      /^https:\/\/[a-z0-9]+\.blob\.core\.windows\.net\/?$/.test(endpoint),
  );
  const service = new BlobServiceClient(endpoint, new AzureCliCredential());
  const container = service.getContainerClient("platform");
  const name = `validation-${randomUUID()}.json`;
  const blob = container.getBlockBlobClient(name);
  let created = false;
  try {
    const storage = new BlobStore(blob);
    await storage.transact(() => undefined);
    created = true;
    const initial = await blob.getProperties();
    assert.ok(initial.versionId, "Azure versioning must be enabled");
    const original = await blob
      .withVersion(initial.versionId)
      .downloadToBuffer();
    await Promise.all(
      Array.from({ length: 8 }, () =>
        new BlobStore(container.getBlockBlobClient(name)).transact(
          () => undefined,
        ),
      ),
    );
    assert.equal((await new BlobStore(blob).read()).revision, 9);
    console.log(
      "PASS live Azure concurrent transactions and fresh-client persistence",
    );
    const current = await blob.getProperties();
    assert.ok(current.versionId);
    await blob.uploadData(original, { conditions: { ifMatch: current.etag } });
    assert.equal((await storage.read()).revision, 1);
    assert.equal(
      JSON.parse(
        (
          await blob.withVersion(current.versionId).downloadToBuffer()
        ).toString(),
      ).revision,
      9,
    );
    console.log(
      "PASS version restoration with ETag protection and retained prior state",
    );
  } finally {
    if (created) {
      await blob.deleteIfExists();
      console.log(
        "Test blob removed; its synthetic versions follow the configured retention policy.",
      );
    }
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});

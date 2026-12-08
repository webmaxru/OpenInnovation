import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { promisify } from "node:util";
import sharp from "sharp";
import { processMedia } from "../src/lib/media";

test("images are decoded and re-encoded; spoofed and active content is rejected", async () => {
  const input = await sharp({
    create: { width: 40, height: 40, channels: 3, background: "#136b4b" },
  })
    .png()
    .toBuffer();
  const result = await processMedia(input, "image/png");
  assert.equal(result.contentType, "image/webp");
  assert.equal((await sharp(result.bytes).metadata()).format, "webp");
  await assert.rejects(
    processMedia(Buffer.from("<script>alert(1)</script>"), "image/png"),
    /decoded safely/,
  );
  await assert.rejects(
    processMedia(
      Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
      ),
      "image/png",
    ),
    /decoded safely|not supported/,
  );
});
test("video is decoded, duration-checked and transcoded to a private MP4", async () => {
  const dir = await mkdtemp(join(tmpdir(), "oi-video-test-"));
  const path = join(dir, "fixture.mp4");
  try {
    await promisify(execFile)(process.env.FFMPEG_PATH ?? "ffmpeg", [
      "-nostdin",
      "-hide_banner",
      "-loglevel",
      "error",
      "-f",
      "lavfi",
      "-i",
      "color=c=green:s=64x64:d=1",
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      path,
    ]);
    const result = await processMedia(await readFile(path), "video/mp4");
    assert.equal(result.contentType, "video/mp4");
    assert.ok(result.duration > 0 && result.duration <= 1.1);
    assert.ok(result.bytes.length > 0);
    await assert.rejects(
      processMedia(Buffer.from("not a video"), "video/mp4"),
      /could not be decoded/,
    );
  } finally {
    await rm(path, { force: true });
    await rm(dir, { recursive: true });
  }
});

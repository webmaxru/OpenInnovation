import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import sharp from "sharp";

test("brand assets retain platform-specific dimensions and icon safe zones", async () => {
  for (const [file, width, height] of [
    ["src/app/opengraph-image.png", 1200, 630],
    ["src/app/twitter-image.png", 1200, 630],
    ["public/brand/github-social-preview.png", 1280, 640],
    ["public/brand/social-square.png", 1080, 1080],
    ["public/brand/social-story.png", 1080, 1920],
    ["src/app/apple-icon.png", 180, 180],
    ["public/icons/icon-192.png", 192, 192],
    ["public/icons/icon-512.png", 512, 512],
    ["public/icons/icon-maskable-512.png", 512, 512],
  ] as const) {
    const metadata = await sharp(file).metadata();
    assert.equal(metadata.width, width, file);
    assert.equal(metadata.height, height, file);
  }
  const { data, info } = await sharp("public/icons/icon-maskable-512.png")
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * 4;
      assert.equal(data[i + 3], 255, "Maskable icons must be opaque");
      if (Math.hypot(x - 256, y - 256) > 205) {
        assert.deepEqual(
          [...data.subarray(i, i + 3)],
          [39, 94, 80],
          "Logo must fit inside the maskable safe zone",
        );
      }
    }
  }
  const favicon = await readFile("src/app/favicon.ico");
  assert.equal(favicon.readUInt16LE(4), 3);
  assert.deepEqual([favicon[6], favicon[22], favicon[38]], [16, 32, 48]);
});

import { execFile } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { promisify } from "node:util";
import sharp from "sharp";
import { DomainError, ensure } from "./domain";
import type { Asset } from "./model";
import { blobService } from "./store";

const exec = promisify(execFile);
export const maxUpload = 25 * 1024 * 1024;
type Processed = {
  bytes: Buffer;
  contentType: Asset["contentType"];
  duration: number;
};
export async function processMedia(
  bytes: Buffer,
  contentType: string,
): Promise<Processed> {
  ensure(
    bytes.length > 0 && bytes.length <= maxUpload,
    "Media must be between 1 byte and 25 MB.",
    413,
  );
  if (["image/png", "image/jpeg", "image/webp"].includes(contentType)) {
    try {
      const image = sharp(bytes, {
        limitInputPixels: 24_000_000,
        failOn: "warning",
        animated: false,
      });
      const metadata = await image.metadata();
      ensure(
        ["jpeg", "png", "webp"].includes(metadata.format ?? ""),
        "The decoded image type is not supported.",
        415,
      );
      const output = await image
        .rotate()
        .resize({
          width: 2048,
          height: 2048,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 85 })
        .toBuffer();
      return { bytes: output, contentType: "image/webp", duration: 0 };
    } catch (error) {
      if (error instanceof DomainError) throw error;
      throw new DomainError(
        422,
        "The image could not be decoded safely. Upload a valid PNG, JPEG or WebP image.",
      );
    }
  }
  ensure(
    contentType === "video/mp4",
    "Upload a PNG, JPEG, WebP image or MP4 video.",
    415,
  );
  const temp = await mkdtemp(join(tmpdir(), "oi-media-"));
  const input = join(temp, "input.mp4");
  const output = join(temp, "output.mp4");
  try {
    await writeFile(input, bytes);
    const probe = await exec(
      process.env.FFPROBE_PATH ?? "ffprobe",
      [
        "-v",
        "error",
        "-protocol_whitelist",
        "file,pipe",
        "-show_entries",
        "format=duration:stream=codec_type,width,height",
        "-of",
        "json",
        input,
      ],
      { timeout: 15000, maxBuffer: 1024 * 1024, windowsHide: true },
    );
    const metadata: {
      format?: { duration?: string };
      streams?: { codec_type?: string; width?: number; height?: number }[];
    } = JSON.parse(probe.stdout);
    const duration = Number(metadata.format?.duration);
    ensure(
      Number.isFinite(duration) && duration > 0 && duration <= 120,
      "The decoded video must be at most 120 seconds long.",
      422,
    );
    ensure(
      metadata.streams?.some(
        (s) =>
          s.codec_type === "video" &&
          (s.width ?? 0) * (s.height ?? 0) <= 8_294_400,
      ),
      "Video must contain a decodable picture no larger than 4K.",
      422,
    );
    await exec(
      process.env.FFMPEG_PATH ?? "ffmpeg",
      [
        "-nostdin",
        "-hide_banner",
        "-loglevel",
        "error",
        "-protocol_whitelist",
        "file,pipe",
        "-threads",
        "1",
        "-i",
        input,
        "-map",
        "0:v:0",
        "-map",
        "0:a:0?",
        "-map_metadata",
        "-1",
        "-map_chapters",
        "-1",
        "-vf",
        "scale=1280:720:force_original_aspect_ratio=decrease:force_divisible_by=2",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "26",
        "-pix_fmt",
        "yuv420p",
        "-threads",
        "1",
        "-c:a",
        "aac",
        "-ac",
        "2",
        "-b:a",
        "128k",
        "-movflags",
        "+faststart",
        "-t",
        "120",
        output,
      ],
      { timeout: 180000, maxBuffer: 1024 * 1024, windowsHide: true },
    );
    const result = await readFile(output);
    ensure(
      result.length <= maxUpload,
      "The processed video exceeds 25 MB. Reduce its detail or duration.",
      422,
    );
    return { bytes: result, contentType: "video/mp4", duration };
  } catch (error) {
    if (error instanceof DomainError) throw error;
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "ENOENT"
    )
      throw new DomainError(
        503,
        "Video processing is unavailable. The operator must install FFmpeg and FFprobe.",
      );
    throw new DomainError(
      422,
      "The video could not be decoded and processed within the safety limits. Try a shorter, standard MP4.",
    );
  } finally {
    await rm(input, { force: true });
    await rm(output, { force: true });
    await rm(temp, { recursive: true, force: true });
  }
}
export async function persistMedia(
  projectId: string,
  name: string,
  processed: Processed,
): Promise<Asset> {
  const id = randomUUID();
  const asset: Asset = {
    id,
    projectId,
    name: name.replace(/[^\w .-]/g, "_").slice(0, 120),
    contentType: processed.contentType,
    size: processed.bytes.length,
    duration: processed.duration,
    sha256: createHash("sha256").update(processed.bytes).digest("hex"),
    createdAt: new Date().toISOString(),
  };
  if (process.env.AZURE_STORAGE_BLOB_ENDPOINT) {
    await blobService()
      .getContainerClient("media")
      .getBlockBlobClient(id)
      .uploadData(processed.bytes, {
        conditions: { ifNoneMatch: "*" },
        blobHTTPHeaders: { blobContentType: processed.contentType },
      });
  } else if (process.env.NODE_ENV !== "production") {
    const dir = resolve(process.env.MEDIA_DIR ?? ".data/media");
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, id), processed.bytes, { flag: "wx" });
  } else {
    throw new DomainError(503, "Private media storage is not configured.");
  }
  return asset;
}
export async function readMedia(asset: Asset): Promise<Buffer> {
  ensure(/^[0-9a-f-]{36}$/i.test(asset.id), "Invalid media identifier.", 404);
  let bytes: Buffer;
  if (process.env.AZURE_STORAGE_BLOB_ENDPOINT) {
    bytes = await blobService()
      .getContainerClient("media")
      .getBlockBlobClient(asset.id)
      .downloadToBuffer();
  } else if (process.env.NODE_ENV !== "production") {
    bytes = await readFile(
      join(resolve(process.env.MEDIA_DIR ?? ".data/media"), asset.id),
    );
  } else {
    throw new DomainError(503, "Private media storage is not configured.");
  }
  ensure(
    createHash("sha256").update(bytes).digest("hex") === asset.sha256,
    "Media integrity check failed. Contact support.",
    503,
  );
  return bytes;
}
export async function readUpload(request: Request): Promise<FormData> {
  ensure(
    request.headers.get("content-type")?.startsWith("multipart/form-data;"),
    "Send a multipart upload.",
    415,
  );
  ensure(request.body, "Upload is empty.");
  const reader = request.body.getReader();
  const chunks: Buffer[] = [];
  let length = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > maxUpload + 64 * 1024) {
      await reader.cancel();
      throw new DomainError(413, "The upload exceeds 25 MB.");
    }
    chunks.push(Buffer.from(value));
  }
  return new Response(Buffer.concat(chunks), {
    headers: { "Content-Type": request.headers.get("content-type") ?? "" },
  }).formData();
}

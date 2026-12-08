import { sessionUser } from "@/lib/auth";
import { ensure, viewFor } from "@/lib/domain";
import { failure } from "@/lib/http";
import { readMedia } from "@/lib/media";
import { store } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  try {
    const [id, action] = (await context.params).path;
    const state = await store().read();
    const user = await sessionUser(state);
    ensure(user, "Sign in to view private media.", 401);
    const view = viewFor(state, user.id);
    const asset = view.assets.find((a) => a.id === id);
    ensure(asset, "Media not found.", 404);
    const headers = {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    };
    if (action === "captions") {
      const snapshotId = new URL(request.url).searchParams.get("snapshot");
      const snapshot = view.snapshots.find(
        (s) => s.id === snapshotId && s.assets.some((a) => a.id === id),
      );
      if (snapshotId) ensure(snapshot, "Snapshot not found.", 404);
      const transcript =
        snapshot?.content.transcript ??
        view.projects.find((p) => p.content.assetIds.includes(id))?.content
          .transcript ??
        "";
      // The transcript is a single accessible text cue, not automatically synchronized captions.
      const text = transcript
        .replace(/-->/g, "->")
        .replace(/[<>&]/g, "")
        .replace(/\r/g, "")
        .replace(/\n{2,}/g, "\n");
      const end = new Date(Math.ceil(asset.duration) * 1000)
        .toISOString()
        .slice(11, 23);
      return new Response(`WEBVTT\n\n00:00:00.000 --> ${end}\n${text}\n`, {
        headers: { ...headers, "Content-Type": "text/vtt; charset=utf-8" },
      });
    }
    ensure(!action, "Media route not found.", 404);
    const bytes = await readMedia(asset);
    const range = request.headers.get("range");
    if (range) {
      const match = /^bytes=(\d+)-(\d*)$/.exec(range);
      ensure(match, "Unsupported media range.", 416);
      const start = Number(match[1]);
      const end = match[2]
        ? Math.min(Number(match[2]), bytes.length - 1)
        : bytes.length - 1;
      ensure(
        start <= end && start < bytes.length,
        "Media range is unavailable.",
        416,
      );
      return new Response(new Uint8Array(bytes.subarray(start, end + 1)), {
        status: 206,
        headers: {
          ...headers,
          "Content-Type": asset.contentType,
          "Content-Range": `bytes ${start}-${end}/${bytes.length}`,
          "Content-Length": String(end - start + 1),
          "Accept-Ranges": "bytes",
        },
      });
    }
    return new Response(new Uint8Array(bytes), {
      headers: {
        ...headers,
        "Content-Type": asset.contentType,
        "Content-Length": String(bytes.length),
        "Accept-Ranges": "bytes",
      },
    });
  } catch (error) {
    return failure(error);
  }
}

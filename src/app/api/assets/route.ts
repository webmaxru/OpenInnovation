import { checkOrigin, sessionUser } from "@/lib/auth";
import { assertDemoIntact, isDemoAccount, tourMessage } from "@/lib/demo";
import { ensure, eventById, ownProject, requireWindow } from "@/lib/domain";
import { failure, json } from "@/lib/http";
import { persistMedia, processMedia, readUpload } from "@/lib/media";
import { store } from "@/lib/store";

export const runtime = "nodejs";
export const maxDuration = 240;
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const state = await store().read();
    const user = await sessionUser(state);
    ensure(user, "Sign in to upload media.", 401);
    ensure(!isDemoAccount(state, user.id), tourMessage, 403);
    const form = await readUpload(request);
    const projectId = String(form.get("projectId") ?? "");
    const project = ownProject(state, user, projectId);
    requireWindow(
      eventById(state, user, project.eventId),
      "building",
      new Date().toISOString(),
    );
    ensure(
      state.assets.filter((a) => a.projectId === projectId).length < 30,
      "This project's media limit is reached. Contact the organizer.",
      409,
    );
    const file = form.get("file");
    ensure(file instanceof File, "Choose a media file.");
    const processed = await processMedia(
      Buffer.from(await file.arrayBuffer()),
      file.type,
    );
    const asset = await persistMedia(projectId, file.name, processed);
    await store().transact((latest) => {
      const currentUser = latest.users.find(
        (u) => u.id === user.id && u.active,
      );
      ensure(currentUser, "Your account no longer has access.", 403);
      const current = ownProject(latest, currentUser, projectId);
      requireWindow(
        eventById(latest, currentUser, current.eventId),
        "building",
        new Date().toISOString(),
      );
      ensure(
        latest.assets.filter((a) => a.projectId === projectId).length < 30,
        "The media limit was reached while processing.",
        409,
      );
      latest.assets.push(asset);
      assertDemoIntact(latest);
    });
    return json(
      {
        id: asset.id,
        message: "Media processed. Save your workspace to include it.",
      },
      201,
    );
  } catch (error) {
    return failure(error);
  }
}

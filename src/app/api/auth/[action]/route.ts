import { NextResponse } from "next/server";
import { z } from "zod";
import {
  appOrigin,
  beginLogin,
  checkOrigin,
  completeLogin,
  devAuthEnabled,
  endSession,
  establishSession,
} from "@/lib/auth";
import { activeUser, ensure } from "@/lib/domain";
import { failure, json, limitedJson } from "@/lib/http";
import { localAccounts } from "@/lib/seed";
import { store } from "@/lib/store";

export const runtime = "nodejs";
type Context = { params: Promise<{ action: string }> };
export async function GET(request: Request, context: Context) {
  const { action } = await context.params;
  try {
    if (action === "login") return NextResponse.redirect(await beginLogin());
    if (action === "callback") {
      await completeLogin(request);
      return NextResponse.redirect(new URL("/dashboard", appOrigin()));
    }
    if (action === "config")
      return json({
        local: devAuthEnabled(),
        accounts: devAuthEnabled()
          ? localAccounts.map((a) => ({ id: a.id, name: a.name }))
          : [],
      });
    return json({ error: "Not found." }, 404);
  } catch (error) {
    if (action === "login" || action === "callback") {
      const failed = failure(error);
      let origin: string;
      try {
        origin = appOrigin();
      } catch {
        return failed;
      }
      const url = new URL("/login", origin);
      url.searchParams.set(
        "error",
        failed.status === 401 ? "expired" : "failed",
      );
      return NextResponse.redirect(url, {
        status: 303,
        headers: {
          "Cache-Control": "no-store, private",
          "Referrer-Policy": "no-referrer",
        },
      });
    }
    return failure(error);
  }
}
export async function POST(request: Request, context: Context) {
  try {
    checkOrigin(request);
    const { action } = await context.params;
    if (action === "logout") {
      await endSession();
      return json({ message: "Signed out." });
    }
    ensure(action === "local" && devAuthEnabled(), "Not found.", 404);
    ensure(
      ["localhost", "127.0.0.1"].includes(new URL(request.url).hostname),
      "Local sign-in is loopback-only.",
      403,
    );
    const { userId } = z
      .object({ userId: z.string() })
      .parse(await limitedJson(request));
    ensure(
      localAccounts.some((a) => a.id === userId),
      "Unknown synthetic account.",
      403,
    );
    await establishSession(activeUser(await store().read(), userId));
    return json({ message: "Signed in to the local synthetic environment." });
  } catch (error) {
    return failure(error);
  }
}

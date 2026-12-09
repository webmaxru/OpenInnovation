import { checkOrigin, sessionUser } from "@/lib/auth";
import { requestSchema } from "@/lib/commands";
import { executeSealed, rollDemo } from "@/lib/demo";
import { ensure, viewFor } from "@/lib/domain";
import { failure, json, limitedJson } from "@/lib/http";
import { store } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const state = await rollDemo(store(), await store().read());
    const user = await sessionUser(state);
    return json(viewFor(state, user?.id ?? null));
  } catch (error) {
    return failure(error);
  }
}
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const state = await store().read();
    const user = await sessionUser(state);
    ensure(user, "Sign in to continue.", 401);
    const { command, key } = requestSchema.parse(await limitedJson(request));
    const result = await store().transact((latest) =>
      executeSealed(latest, user.id, command, key),
    );
    return json(result);
  } catch (error) {
    return failure(error);
  }
}

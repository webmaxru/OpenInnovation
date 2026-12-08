import { json, logServerError } from "@/lib/http";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";
export async function GET() {
  try {
    await store().read();
    return json({ status: "ready" });
  } catch (error) {
    const requestId = logServerError(error, "readiness");
    return json({ status: "unavailable", requestId }, 503, requestId);
  }
}

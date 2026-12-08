import { json } from "@/lib/http";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";
export async function GET() {
  try {
    await store().read();
    return json({ status: "ready" });
  } catch (error) {
    console.error(
      JSON.stringify({
        level: "error",
        component: "readiness",
        type: error instanceof Error ? error.name : "UnknownError",
      }),
    );
    return json({ status: "unavailable" }, 503);
  }
}

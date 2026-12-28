import { proxy } from "@/lib/upstream";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return proxy("/stats", request, { ok: 900, missing: 60 });
}

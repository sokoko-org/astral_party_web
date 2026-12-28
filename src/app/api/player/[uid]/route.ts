import { proxy } from "@/lib/upstream";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ uid: string }> },
) {
  const { uid } = await params;
  if (!/^\d{1,19}$/.test(uid) || BigInt(uid) <= 0n) {
    return Response.json({ detail: "UID 必须是正整数" }, { status: 400 });
  }
  return proxy(`/player/${uid}`, request, { ok: 1800, missing: 60 });
}

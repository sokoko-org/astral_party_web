import { proxy } from "@/lib/upstream";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!/^\d{1,6}$/.test(id)) {
    return Response.json({ detail: "角色编号不正确" }, { status: 400 });
  }
  return proxy(`/hero/${id}`, request, { ok: 900, missing: 300 });
}

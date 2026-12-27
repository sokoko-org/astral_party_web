import { DAYS, SEATS } from '@/lib/format';
import { proxy } from '@/lib/upstream';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const seat = params.get('seat') ?? 'all';
  const days = params.get('days') ?? '0';
  if (!SEATS.some((s) => s.value === seat) || !DAYS.some((d) => d.value === days)) {
    return Response.json({ detail: '筛选条件不合法' }, { status: 400 });
  }
  return proxy(`/stats?seat=${seat}&days=${days}`, request, { ok: 3600, missing: 60 });
}

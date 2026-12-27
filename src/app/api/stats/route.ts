import { proxy } from '@/lib/upstream';

export const dynamic = 'force-dynamic';

// 首页概览，后端每小时算一次
export async function GET(request: Request) {
  return proxy('/stats', request, { ok: 3600, missing: 60 });
}

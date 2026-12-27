import { proxy } from '@/lib/upstream';

export const dynamic = 'force-dynamic';

// 首页概览，后端默认 15 分钟算一次，这里同样缓存 15 分钟
export async function GET(request: Request) {
  return proxy('/stats', request, { ok: 900, missing: 60 });
}

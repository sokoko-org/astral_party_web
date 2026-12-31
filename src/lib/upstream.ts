import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const BASE = process.env.ASTRAL_API_BASE?.replace(/\/+$/, "");
const KEY = process.env.ASTRAL_API_KEY ?? "";

export interface CachePolicy {
  ok: number;
  missing: number;
}

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return (
    request.headers.get("x-real-ip") ?? forwarded?.split(",")[0]?.trim() ?? ""
  );
}

function cacheHeader(status: number, policy: CachePolicy): string {
  if (status === 200)
    return `public, s-maxage=${policy.ok}, stale-while-revalidate=${policy.ok * 4}`;
  if (status === 404) return `public, s-maxage=${policy.missing}`;
  return "no-store";
}

async function fixture(path: string): Promise<Response> {
  const name = path.startsWith("/stats")
    ? "stats.json"
    : path.startsWith("/hero")
      ? "hero.json"
      : "player.json";
  try {
    const body = await readFile(
      join(process.cwd(), ".dev-fixtures", name),
      "utf-8",
    );
    return new Response(body, {
      headers: { "content-type": "application/json" },
    });
  } catch {
    return Response.json(
      { detail: "本地没有 .dev-fixtures 样本" },
      { status: 503 },
    );
  }
}

export async function proxy(
  path: string,
  request: Request,
  policy: CachePolicy,
): Promise<Response> {
  let upstream: Response;
  if (!BASE) {
    if (process.env.NODE_ENV !== "development") {
      return Response.json({ detail: "服务未配置" }, { status: 503 });
    }
    upstream = await fixture(path);
  } else {
    try {
      upstream = await fetch(`${BASE}/astral/api${path}`, {
        headers: { "X-Astral-Key": KEY, "X-Client-IP": clientIp(request) },
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
    } catch {
      return Response.json(
        { detail: "数据服务暂时连不上，请稍后再试" },
        { status: 502, headers: { "cache-control": "no-store" } },
      );
    }
  }
  const headers = new Headers({
    "content-type": "application/json; charset=utf-8",
    "cache-control": cacheHeader(upstream.status, policy),
  });
  const retry = upstream.headers.get("retry-after");
  if (retry) headers.set("retry-after", retry);
  if (upstream.status === 401) {
    return Response.json({ detail: "服务配置错误" }, { status: 502, headers });
  }
  return new Response(await upstream.text(), {
    status: upstream.status,
    headers,
  });
}

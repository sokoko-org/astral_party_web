export const DIFFICULTY = ["普通", "困难", "噩梦", "疯狂", "极限"];

export function difficultyName(level: number | null | undefined): string {
  if (level === null || level === undefined) return "未知难度";
  return DIFFICULTY[level] ?? `难度 ${level}`;
}

export function difficultyIcon(
  level: number | null | undefined,
): string | null {
  if (level === null || level === undefined || level < 0 || level > 4)
    return null;
  return `/diff/${level}.webp`;
}

export const MODE_NAME = { pve: "合作", pvp: "对战" } as const;

export function splitName(
  name: string | null | undefined,
  fallback: string,
): [string, string] {
  if (!name) return [fallback, ""];
  const m = name.match(/^(.*?)\s*[(（](.+)[)）]\s*$/);
  return m ? [m[1], m[2]] : [name, ""];
}

const intl = new Intl.NumberFormat("zh-CN");

export function num(value: number | null | undefined, digits = 0): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return digits ? value.toFixed(digits) : intl.format(Math.round(value));
}

export function pct(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined) return "—";
  return `${value.toFixed(digits)}%`;
}

export function compact(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  if (value >= 1e8) return `${(value / 1e8).toFixed(1)}亿`;
  if (value >= 1e4) return `${(value / 1e4).toFixed(1)}万`;
  return intl.format(value);
}

export function date(
  seconds: number | null | undefined,
  withTime = false,
): string {
  if (!seconds) return "—";
  const d = new Date(seconds * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  const day = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  return withTime ? `${day} ${pad(d.getHours())}:${pad(d.getMinutes())}` : day;
}

export function ago(seconds: number | null | undefined): string {
  if (!seconds) return "—";
  const diff = Date.now() / 1000 - seconds;
  if (diff < 3600) return `${Math.max(1, Math.round(diff / 60))} 分钟前`;
  if (diff < 86400) return `${Math.round(diff / 3600)} 小时前`;
  if (diff < 86400 * 30) return `${Math.round(diff / 86400)} 天前`;
  if (diff < 86400 * 365) return `${Math.round(diff / 86400 / 30)} 个月前`;
  return `${Math.round(diff / 86400 / 365)} 年前`;
}

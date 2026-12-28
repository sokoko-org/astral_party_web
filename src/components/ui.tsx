import type { ReactNode } from "react";
import type { ApiState } from "@/lib/useApi";

export function Tile({
  value,
  label,
  sub,
}: {
  value: ReactNode;
  label: string;
  sub?: ReactNode;
}) {
  return (
    <div className="tile">
      <div className="tile-value">{value}</div>
      <div className="tile-label">{label}</div>
      {sub && <div className="tile-sub">{sub}</div>}
    </div>
  );
}

export function Card({
  title,
  note,
  children,
  actions,
  hue,
}: {
  title: string;
  note?: ReactNode;
  children: ReactNode;
  actions?: ReactNode;
  hue?: number;
}) {
  return (
    <section
      className="section"
      style={
        hue == null
          ? undefined
          : { ["--player-dot" as string]: `hsl(${hue} 75% 55%)` }
      }
    >
      <header className="section-head">
        <div className="section-head-text">
          <h2>{title}</h2>
          {note && <p className="section-note">{note}</p>}
        </div>
        {actions}
      </header>
      {children}
    </section>
  );
}

export function Meter({
  value,
  max,
  label,
}: {
  value: number | null | undefined;
  max: number;
  label?: string;
}) {
  const width =
    value && max > 0 ? Math.max(2, Math.min(100, (value / max) * 100)) : 0;
  return (
    <span className="meter" role="img" aria-label={label}>
      <span className="meter-fill" style={{ width: `${width}%` }} />
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>;
}

export function Loading({ label = "正在读取…" }: { label?: string }) {
  return (
    <div className="loading" role="status">
      <span className="spinner" aria-hidden />
      {label}
    </div>
  );
}

export function ErrorBox({
  state,
}: {
  state: Extract<ApiState<unknown>, { status: "error" }>;
}) {
  return (
    <div className="error-box" role="alert">
      <strong>{state.code === 404 ? "没有找到" : "加载失败"}</strong>
      <p>
        {state.message}
        {state.retryAfter ? `（约 ${state.retryAfter} 秒后可重试）` : ""}
      </p>
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

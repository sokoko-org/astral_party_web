"use client";
import { useEffect, useRef, useState } from "react";
import { num, pct } from "@/lib/format";

export interface TrendPoint {
  label: string;
  value: number | null;
  games: number;
}

const H = 170;
const PAD = { top: 10, right: 12, bottom: 22, left: 40 };

function short(label: string): string {
  if (label.length === 10) return label.slice(5);
  if (label.length === 7) return `${Number(label.slice(5))} 月`;
  return label;
}

export function TrendChart({
  points,
  title,
  label = "通关率",
}: {
  points: TrendPoint[];
  title: string;
  label?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(720);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) =>
      setW(Math.max(280, Math.round(e.contentRect.width))),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, [points.length > 0]);
  if (!points.length) return <p className="empty">样本还不够</p>;
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const step = points.length > 1 ? plotW / (points.length - 1) : 0;
  const x = (i: number) =>
    PAD.left + (points.length > 1 ? i * step : plotW / 2);
  const y = (v: number) => PAD.top + plotH - v * plotH;
  const labelEvery = Math.ceil(
    points.length / Math.max(2, Math.floor(W / 110)),
  );
  const segments: string[] = [];
  let current = "";
  points.forEach((p, i) => {
    if (p.value == null) {
      if (current) segments.push(current);
      current = "";
      return;
    }
    current += `${current ? "L" : "M"}${x(i)},${y(p.value)}`;
  });
  if (current) segments.push(current);
  const shown = hover === null ? null : points[hover];
  const slot = points.length > 1 ? step : plotW;

  return (
    <div className="chart">
      <div className="chart-box" ref={box} onMouseLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title}>
          {[0, 0.5, 1].map((t) => (
            <g key={t} transform={`translate(0 ${y(t)})`}>
              <line
                className={t === 0 ? "axis" : "grid"}
                x1={PAD.left}
                x2={W - PAD.right}
              />
              <text
                className="tick"
                x={PAD.left - 6}
                dy="0.32em"
                textAnchor="end"
              >
                {t * 100}%
              </text>
            </g>
          ))}
          {points.map((p, i) =>
            i % labelEvery === 0 ? (
              <text
                key={p.label}
                className="tick"
                x={x(i)}
                y={H - 6}
                textAnchor="middle"
              >
                {short(p.label)}
              </text>
            ) : null,
          )}
          {segments.map((d) => (
            <path key={d} className="trend-line" d={d} />
          ))}
          {points.length === 1 && points[0].value != null && (
            <circle
              className="trend-dot"
              cx={x(0)}
              cy={y(points[0].value)}
              r={4}
            />
          )}
          {shown && hover !== null && (
            <>
              <line
                className="trend-cross"
                x1={x(hover)}
                x2={x(hover)}
                y1={PAD.top}
                y2={PAD.top + plotH}
              />
              {shown.value != null && (
                <circle
                  className="trend-dot"
                  cx={x(hover)}
                  cy={y(shown.value)}
                  r={4}
                />
              )}
            </>
          )}
          {points.map((p, i) => (
            <rect
              key={p.label}
              className="hit"
              x={x(i) - slot / 2}
              y={PAD.top}
              width={slot}
              height={plotH}
              onMouseEnter={() => setHover(i)}
            />
          ))}
        </svg>
        {shown && hover !== null && (
          <div
            className="tooltip"
            style={{
              left: `${(x(hover) / W) * 100}%`,
              transform:
                hover / Math.max(1, points.length - 1) > 0.66
                  ? "translateX(-100%)"
                  : hover / Math.max(1, points.length - 1) < 0.33
                    ? "translateX(0)"
                    : "translateX(-50%)",
            }}
          >
            <strong>{shown.label}</strong>
            <span>
              {label} {shown.value == null ? "—" : pct(shown.value * 100)}
            </span>
            <span>{num(shown.games)} 局</span>
          </div>
        )}
      </div>
      <details className="table-view">
        <summary>查看数据表</summary>
        <table>
          <thead>
            <tr>
              <th>时间</th>
              <th>{label}</th>
              <th>局数</th>
            </tr>
          </thead>
          <tbody>
            {[...points].reverse().map((p) => (
              <tr key={p.label}>
                <td>{p.label}</td>
                <td>{p.value == null ? "—" : pct(p.value * 100)}</td>
                <td>{num(p.games)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

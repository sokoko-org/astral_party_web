"use client";
import { useMemo, useState } from "react";
import { num } from "@/lib/format";

export interface RadarAxis {
  label: string;
  value: number;
  display: string;
}

const SIZE = 260;
const CENTER = SIZE / 2;
const RADIUS = 96;
const RINGS = [0.33, 0.66, 1];

function point(index: number, total: number, ratio: number): [number, number] {
  const angle = (Math.PI * 2 * index) / total - Math.PI / 2;
  return [
    CENTER + Math.cos(angle) * RADIUS * ratio,
    CENTER + Math.sin(angle) * RADIUS * ratio,
  ];
}

function polygon(values: number[]): string {
  return values
    .map((v, i) => {
      const [x, y] = point(i, values.length, v);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

export function RadarChart({ axes }: { axes: RadarAxis[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const values = useMemo(
    () => axes.map((a) => Math.min(1, Math.max(0, a.value))),
    [axes],
  );
  if (axes.length < 3) return null;

  return (
    <div className="radar">
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="img"
        aria-label="战斗风格雷达图"
      >
        {RINGS.map((r) => (
          <polygon
            key={r}
            className="radar-ring"
            points={polygon(axes.map(() => r))}
          />
        ))}
        {axes.map((a, i) => {
          const [x, y] = point(i, axes.length, 1);
          const [lx, ly] = point(i, axes.length, 1.14);
          return (
            <g key={a.label}>
              <line
                className="radar-spoke"
                x1={CENTER}
                y1={CENTER}
                x2={x}
                y2={y}
              />
              <text
                className="radar-label"
                x={lx}
                y={ly}
                textAnchor="middle"
                dy="0.32em"
              >
                {a.label}
              </text>
            </g>
          );
        })}
        <polygon className="radar-area" points={polygon(values)} />
        {values.map((v, i) => {
          const [x, y] = point(i, values.length, v);
          const [tx, ty] = point(i, values.length, 0.6);
          return (
            <g key={i}>
              <circle
                className="radar-dot"
                cx={x}
                cy={y}
                r={hover === i ? 4.5 : 3}
              />
              <circle
                className="radar-hit"
                cx={tx}
                cy={ty}
                r={34}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
              />
            </g>
          );
        })}
      </svg>
      {hover !== null && (
        <div className="radar-tip">
          <strong>{axes[hover].label}</strong> {axes[hover].display}
        </div>
      )}
    </div>
  );
}

export function ratio(
  value: number | null | undefined,
  baseline: number,
): number {
  if (value == null || baseline <= 0) return 0;
  return Math.min(1, value / (baseline * 1.5));
}

export function ratioDisplay(
  value: number | null | undefined,
  baseline: number,
  digits = 1,
): string {
  if (value == null) return "—";
  const times = baseline > 0 ? value / baseline : 0;
  return `${num(value, digits)}（全服平均的 ${num(times, 2)} 倍）`;
}

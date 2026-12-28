"use client";
import { useMemo, useState } from "react";
import { compact, num } from "@/lib/format";
import type { StatsDay } from "@/lib/types";

const H = 180;
const PAD = { top: 8, right: 8, bottom: 22, left: 40 };

function topRounded(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): string {
  r = Math.min(r, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

function niceMax(value: number): number {
  if (value <= 0) return 1;
  const step = 10 ** Math.floor(Math.log10(value));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * step >= value) return m * step;
  return 10 * step;
}

export function DailyChart({ days }: { days: StatsDay[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const width = 720;
  const max = useMemo(
    () => niceMax(Math.max(0, ...days.map((d) => d.games))),
    [days],
  );
  if (!days.length) return null;

  const plotW = width - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const slot = plotW / days.length;
  const bar = Math.max(2, Math.min(18, slot - 2));
  const y = (v: number) => (v / max) * plotH;
  const ticks = [0, max / 2, max];
  const shown = hover === null ? null : days[hover];
  const labelEvery = Math.ceil(days.length / 6);

  return (
    <div className="chart">
      <div className="legend">
        <span>
          <i className="swatch s1" />
          合作
        </span>
        <span>
          <i className="swatch s2" />
          对战
        </span>
      </div>
      <div className="chart-box" onMouseLeave={() => setHover(null)}>
        <svg
          viewBox={`0 0 ${width} ${H}`}
          role="img"
          aria-label={`最近 ${days.length} 天每日对局数`}
        >
          {ticks.map((t) => (
            <g key={t} transform={`translate(0 ${PAD.top + plotH - y(t)})`}>
              <line
                className={t === 0 ? "axis" : "grid"}
                x1={PAD.left}
                x2={width - PAD.right}
              />
              <text
                className="tick"
                x={PAD.left - 6}
                dy="0.32em"
                textAnchor="end"
              >
                {compact(t)}
              </text>
            </g>
          ))}
          {days.map((d, i) => {
            const x = PAD.left + i * slot + (slot - bar) / 2;
            const base = PAD.top + plotH;
            const hPve = y(d.pve);
            const hPvp = y(d.pvp);
            const gap = hPve > 0 && hPvp > 0 ? 2 : 0;
            return (
              <g key={d.day} opacity={hover === null || hover === i ? 1 : 0.45}>
                {hPve > 0 && (
                  <path
                    className="s1"
                    d={topRounded(x, base - hPve, bar, hPve, hPvp > 0 ? 0 : 4)}
                  />
                )}
                {hPvp > 0 && (
                  <path
                    className="s2"
                    d={topRounded(x, base - hPve - gap - hPvp, bar, hPvp, 4)}
                  />
                )}
                {i % labelEvery === 0 && (
                  <text
                    className="tick"
                    x={x + bar / 2}
                    y={H - 6}
                    textAnchor="middle"
                  >
                    {d.day.slice(5)}
                  </text>
                )}
                <rect
                  className="hit"
                  x={PAD.left + i * slot}
                  y={PAD.top}
                  width={slot}
                  height={plotH}
                  onMouseEnter={() => setHover(i)}
                  onFocus={() => setHover(i)}
                />
              </g>
            );
          })}
        </svg>
        {shown && hover !== null && (
          <div
            className="tooltip"
            style={{
              left: `${((PAD.left + (hover + 0.5) * slot) / width) * 100}%`,
              transform:
                hover / (days.length - 1) > 0.66
                  ? "translateX(-100%)"
                  : hover / (days.length - 1) < 0.33
                    ? "translateX(0)"
                    : "translateX(-50%)",
            }}
          >
            <strong>{shown.day}</strong>
            <span>
              <i className="swatch s1" />
              合作 {num(shown.pve)}
            </span>
            <span>
              <i className="swatch s2" />
              对战 {num(shown.pvp)}
            </span>
            <span>合计 {num(shown.games)}</span>
          </div>
        )}
      </div>
      <details className="table-view">
        <summary>查看数据表</summary>
        <table>
          <thead>
            <tr>
              <th>日期</th>
              <th>合作</th>
              <th>对战</th>
              <th>合计</th>
            </tr>
          </thead>
          <tbody>
            {[...days].reverse().map((d) => (
              <tr key={d.day}>
                <td>{d.day}</td>
                <td>{num(d.pve)}</td>
                <td>{num(d.pvp)}</td>
                <td>{num(d.games)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

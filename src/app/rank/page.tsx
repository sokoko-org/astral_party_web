"use client";
import { useMemo, useState } from "react";
import { HeroAvatar } from "@/components/HeroAvatar";
import { Card, ErrorBox, Loading, Meter, Segmented } from "@/components/ui";
import { difficultyName, num, pct, splitName } from "@/lib/format";
import { RelicIcon } from "@/components/RelicIcon";
import type {
  HeroRate,
  MapRate,
  PairRate,
  RelicRate,
  Stats,
} from "@/lib/types";
import { useApi } from "@/lib/useApi";

const MIN_HERO_GAMES = 100;
const MIN_PAIR_GAMES = 50;
const TOP = 10;

export default function RankPage() {
  const state = useApi<Stats>("/api/stats");
  return (
    <>
      <header className="page-head">
        <h1>排行</h1>
      </header>
      {state.status === "loading" && <Loading />}
      {state.status === "error" && <ErrorBox state={state} />}
      {state.status === "ok" && (
        <>
          <HeroRates heroes={state.data.heroes} />
          <PairRates pairs={state.data.pairs} />
          <RelicRates relics={state.data.relics} />
          <MapRates maps={state.data.maps} />
        </>
      )}
    </>
  );
}

interface Row {
  id: number;
  name: string | null;
  games: number;
  firsts: number;
  rankSum: number;
  rankN: number;
}

function HeroRates({ heroes }: { heroes: HeroRate[] }) {
  const [mode, setMode] = useState<"pve" | "pvp">("pve");
  const [showAll, setShowAll] = useState(false);
  const diffs = useMemo(() => {
    const m = new Map<number, number>();
    for (const h of heroes)
      if (h.mode === "pve" && h.difficulty !== null)
        m.set(h.difficulty, (m.get(h.difficulty) ?? 0) + h.games);
    return [...m.entries()].sort((a, b) => a[0] - b[0]);
  }, [heroes]);
  const busiest = diffs.reduce<[number, number] | null>(
    (a, x) => (!a || x[1] > a[1] ? x : a),
    null,
  );
  const [diff, setDiff] = useState<string>(
    busiest ? String(busiest[0]) : "all",
  );

  const rows = useMemo(() => {
    const by = new Map<number, Row>();
    for (const h of heroes) {
      if (h.mode !== mode) continue;
      if (mode === "pve" && diff !== "all" && String(h.difficulty) !== diff)
        continue;
      const r = by.get(h.hero_id) ?? {
        id: h.hero_id,
        name: h.name,
        games: 0,
        firsts: 0,
        rankSum: 0,
        rankN: 0,
      };
      r.games += h.games;
      r.firsts += h.firsts;
      if (h.avg_rank != null) {
        r.rankSum += h.avg_rank * h.games;
        r.rankN += h.games;
      }
      by.set(h.hero_id, r);
    }
    const list = [...by.values()].filter((r) => r.games >= MIN_HERO_GAMES);
    return mode === "pve"
      ? list.sort((a, b) => b.firsts / b.games - a.firsts / a.games)
      : list.sort(
          (a, b) =>
            a.rankSum / Math.max(1, a.rankN) - b.rankSum / Math.max(1, b.rankN),
        );
  }, [heroes, mode, diff]);
  const shown = showAll ? rows : rows.slice(0, TOP);

  return (
    <Card
      title="角色胜率"
      note={`${
        mode === "pve"
          ? "合作：通关人次 / 人次，按难度分开"
          : "对战：按平均名次排序，第一率约为 1/人数"
      } · 少于 ${MIN_HERO_GAMES} 人次不列出`}
      actions={
        <Segmented
          label="模式"
          value={mode}
          onChange={setMode}
          options={[
            { value: "pve", label: "合作" },
            { value: "pvp", label: "对战" },
          ]}
        />
      }
    >
      {mode === "pve" && diffs.length > 1 && (
        <div className="toolbar rank-filter">
          <Segmented
            label="难度"
            value={diff}
            onChange={setDiff}
            options={[
              ...diffs.map(([d]) => ({
                value: String(d),
                label: difficultyName(d),
              })),
              { value: "all", label: "全部" },
            ]}
          />
        </div>
      )}
      {rows.length === 0 ? (
        <p className="empty">样本还不够</p>
      ) : (
        <>
          <div className="ranking-head">
            <span />
            <span>角色</span>
            <span />
            <span>{mode === "pve" ? "通关率" : "均名次"}</span>
            <span>{mode === "pve" ? "人次" : "第一率"}</span>
          </div>
          <ul className="ranking">
            {shown.map((r) => {
              const [name, sub] = splitName(r.name, `角色 ${r.id}`);
              const rate = (r.firsts / r.games) * 100;
              const rank = r.rankN ? r.rankSum / r.rankN : null;
              return (
                <li key={r.id}>
                  <div className="ranking-row static">
                    <HeroAvatar id={r.id} name={name} />
                    <span className="name">
                      <strong>{name}</strong>
                      <small className="muted">
                        {sub ? `${sub} · ` : ""}
                        {num(r.games)} 人次
                      </small>
                    </span>
                    <Meter
                      value={mode === "pve" ? rate : rank ? 5 - rank : 0}
                      max={mode === "pve" ? 100 : 4}
                    />
                    <span className="n">
                      {mode === "pve" ? pct(rate) : num(rank, 2)}
                    </span>
                    <span className="n dim">
                      {mode === "pve" ? num(r.games) : pct(rate)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
          {rows.length > TOP && (
            <button
              type="button"
              className="more"
              onClick={() => setShowAll(!showAll)}
            >
              {showAll ? "收起" : `显示全部 ${rows.length} 个角色`}
            </button>
          )}
        </>
      )}
    </Card>
  );
}

function MapRates({ maps }: { maps: MapRate[] }) {
  return (
    <Card title="地图通关率" note={`合作模式，按地图 × 难度`}>
      <div className="table-wrap">
        <table className="data compact">
          <thead>
            <tr>
              <th>地图</th>
              <th>难度</th>
              <th>场次</th>
              <th>通关率</th>
              <th>平均轮数</th>
            </tr>
          </thead>
          <tbody>
            {maps.map((m) => (
              <tr
                key={`${m.map_id}:${m.difficulty}`}
                className={m.games < MIN_HERO_GAMES ? "few" : undefined}
              >
                <th scope="row">{m.name ?? `地图 ${m.map_id}`}</th>
                <td>
                  <span className={`tag tag-diff tag-diff-${m.difficulty}`}>
                    {difficultyName(m.difficulty)}
                  </span>
                </td>
                <td>{num(m.games)}</td>
                <td>{m.clear_rate == null ? "—" : pct(m.clear_rate * 100)}</td>
                <td>{num(m.avg_rounds, 1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function useDifficulty(rows: { difficulty: number | null; games: number }[]) {
  const diffs = useMemo(() => {
    const m = new Map<number, number>();
    for (const r of rows)
      if (r.difficulty !== null)
        m.set(r.difficulty, (m.get(r.difficulty) ?? 0) + r.games);
    return [...m.entries()].sort((a, b) => a[0] - b[0]);
  }, [rows]);
  const busiest = diffs.reduce<[number, number] | null>(
    (a, x) => (!a || x[1] > a[1] ? x : a),
    null,
  );
  const [diff, setDiff] = useState<string>(
    busiest ? String(busiest[0]) : "all",
  );
  const options = [
    ...diffs.map(([d]) => ({ value: String(d), label: difficultyName(d) })),
    { value: "all", label: "全部" },
  ];
  return { diff, setDiff, options, many: diffs.length > 1 };
}

function PairRates({ pairs }: { pairs: PairRate[] }) {
  const { diff, setDiff, options, many } = useDifficulty(pairs);
  const [showAll, setShowAll] = useState(false);
  const rows = useMemo(() => {
    const by = new Map<string, PairRate>();
    for (const p of pairs) {
      if (diff !== "all" && String(p.difficulty) !== diff) continue;
      const key = `${p.hero_a}:${p.hero_b}`;
      const r = by.get(key);
      if (r) {
        r.games += p.games;
        r.firsts += p.firsts;
      } else by.set(key, { ...p });
    }
    return [...by.values()]
      .filter((r) => r.games >= MIN_PAIR_GAMES)
      .sort((a, b) => b.games - a.games);
  }, [pairs, diff]);
  if (!pairs.length) return null;
  const shown = showAll ? rows : rows.slice(0, TOP);
  const max = rows[0]?.games ?? 1;
  return (
    <Card
      title="双人组合"
      note={`合作模式同队的两个角色 · 少于 ${MIN_PAIR_GAMES} 局不列出`}
    >
      {many && (
        <div className="toolbar rank-filter">
          <Segmented
            label="难度"
            value={diff}
            onChange={setDiff}
            options={options}
          />
        </div>
      )}
      {rows.length === 0 ? (
        <p className="empty">样本还不够</p>
      ) : (
        <>
          <ul className="share-list pair-list">
            {shown.map((r) => {
              const [a] = splitName(r.name_a, `角色 ${r.hero_a}`);
              const [b] = splitName(r.name_b, `角色 ${r.hero_b}`);
              return (
                <li key={`${r.hero_a}:${r.hero_b}`}>
                  <span className="pair-heroes">
                    <HeroAvatar id={r.hero_a} name={a} size={28} />
                    <HeroAvatar id={r.hero_b} name={b} size={28} />
                    <span className="share-name">
                      {a} + {b}
                    </span>
                  </span>
                  <Meter value={r.games} max={max} label={`${r.games} 局`} />
                  <span className="share-value">
                    {num(r.games)} 局
                    <small> 通关 {pct((r.firsts / r.games) * 100)}</small>
                  </span>
                </li>
              );
            })}
          </ul>
          {rows.length > TOP && (
            <button
              type="button"
              className="more"
              onClick={() => setShowAll(!showAll)}
            >
              {showAll ? "收起" : `显示全部 ${rows.length} 对`}
            </button>
          )}
        </>
      )}
    </Card>
  );
}

function RelicRates({ relics }: { relics: Stats["relics"] }) {
  const [mode, setMode] = useState<"pve" | "pvp">("pve");
  const [showAll, setShowAll] = useState(false);
  const data = relics[mode];
  if (!relics.pve.items.length && !relics.pvp.items.length) return null;
  const rows: RelicRate[] = data.items;
  const shown = showAll ? rows : rows.slice(0, TOP);
  return (
    <Card
      title="常用筹码"
      note={`拿过的人次 / 有筹码记录的人次（共 ${num(data.games)}）`}
      actions={
        <Segmented
          label="模式"
          value={mode}
          onChange={setMode}
          options={[
            { value: "pve", label: "合作" },
            { value: "pvp", label: "对战" },
          ]}
        />
      }
    >
      {rows.length === 0 ? (
        <p className="empty">样本还不够</p>
      ) : (
        <>
          <ul className="share-list relic-list">
            {shown.map((r) => {
              const rate = data.games ? (r.games / data.games) * 100 : 0;
              return (
                <li key={r.relic_id}>
                  <span className="share-name">
                    <RelicIcon id={r.relic_id} size={28} />
                    {r.name ?? `筹码 ${r.relic_id}`}
                  </span>
                  <span className="relic-heroes">
                    {r.heroes.map((h) => (
                      <HeroAvatar
                        key={h.hero_id}
                        id={h.hero_id}
                        name={splitName(h.name, `角色 ${h.hero_id}`)[0]}
                        size={24}
                      />
                    ))}
                  </span>
                  <span className="share-value">
                    {pct(rate)}
                    {r.avg_order != null && (
                      <small> 第 {num(r.avg_order, 1)} 手</small>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
          {rows.length > TOP && (
            <button
              type="button"
              className="more"
              onClick={() => setShowAll(!showAll)}
            >
              {showAll ? "收起" : `显示全部 ${rows.length} 个筹码`}
            </button>
          )}
        </>
      )}
    </Card>
  );
}

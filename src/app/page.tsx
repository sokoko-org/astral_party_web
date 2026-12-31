"use client";
import { useMemo, useState } from "react";
import { DailyChart } from "@/components/DailyChart";
import { HeroAvatar } from "@/components/HeroAvatar";
import { Logo } from "@/components/Logo";
import { SearchBox } from "@/components/SearchBox";
import {
  Card,
  ErrorBox,
  Loading,
  Meter,
  Segmented,
  Tile,
} from "@/components/ui";
import {
  ago,
  compact,
  date,
  difficultyName,
  num,
  pct,
  splitName,
} from "@/lib/format";
import type { HeroRate, MapRate, Stats } from "@/lib/types";
import { useApi } from "@/lib/useApi";

const MIN_HERO_GAMES = 1000;
const TOP = 10;

export default function Home() {
  const state = useApi<Stats>("/api/stats");

  return (
    <>
      <section className="hero">
        <div className="hero-ring" aria-hidden>
          <Logo size={120} />
        </div>
        <p className="eyebrow">吉星派对 · 玩家数据</p>
        <h1 className="title">星盘</h1>
        <p className="lede">输入 UID，查看角色偏好、常玩地图、筹码与战斗数据</p>
        <SearchBox />
      </section>

      {state.status === "loading" && <Loading />}
      {state.status === "error" && <ErrorBox state={state} />}
      {state.status === "ok" && <Overview stats={state.data} />}
    </>
  );
}

function Overview({ stats }: { stats: Stats }) {
  const o = stats.overview;
  const week = stats.daily.slice(-7).reduce((a, d) => a + d.games, 0);
  return (
    <>
      <div className="tiles">
        <Tile
          value={compact(o.games)}
          label="收录对局"
          sub={`${date(o.first_at)} 起`}
        />
        <Tile value={compact(o.players)} label="玩家" />
        <Tile
          value={pct((o.pve / Math.max(1, o.games)) * 100, 0)}
          label="合作局占比"
          sub={`${num(o.pve)} 局`}
        />
        <Tile value={compact(week)} label="近 7 日对局" />
      </div>
      <Card
        title="每日对局"
        note={`最近 ${stats.daily.length} 天 · 统计更新于 ${ago(stats.generated_at)}`}
      >
        <DailyChart days={stats.daily} />
      </Card>
      {stats.heroes.length > 0 && (
        <HeroRates heroes={stats.heroes} season={stats.season} />
      )}
      {stats.maps.length > 0 && (
        <MapRates maps={stats.maps} season={stats.season} />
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

function HeroRates({ heroes, season }: { heroes: HeroRate[]; season: string }) {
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
      note={`${season} 赛季 · ${
        mode === "pve"
          ? "合作：通关人次 / 人次，按难度分开"
          : "对战：按平均名次排序，第一率约为 1/人数"
      } · 少于 ${MIN_HERO_GAMES} 人次不列出`}
      actions={
        <div className="toolbar">
          {mode === "pve" && diffs.length > 0 && (
            <select
              className="select"
              aria-label="难度"
              value={diff}
              onChange={(e) => setDiff(e.target.value)}
            >
              {diffs.map(([d]) => (
                <option key={d} value={String(d)}>
                  {difficultyName(d)}
                </option>
              ))}
              <option value="all">全部难度</option>
            </select>
          )}
          <Segmented
            label="模式"
            value={mode}
            onChange={setMode}
            options={[
              { value: "pve", label: "合作" },
              { value: "pvp", label: "对战" },
            ]}
          />
        </div>
      }
    >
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

function MapRates({ maps, season }: { maps: MapRate[]; season: string }) {
  return (
    <Card
      title="地图通关率"
      note={`${season} 赛季 · 合作模式，按地图 × 难度`}
    >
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
                <td>
                  {m.clear_rate == null ? "—" : pct(m.clear_rate * 100)}
                </td>
                <td>{num(m.avg_rounds, 1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

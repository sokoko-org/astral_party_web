"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { HeroArt } from "@/components/HeroArt";
import { HeroAvatar } from "@/components/HeroAvatar";
import { RadarChart, ratio, ratioDisplay } from "@/components/RadarChart";
import { RelicIcon } from "@/components/RelicIcon";
import { SearchBox } from "@/components/SearchBox";
import { Card, ErrorBox, Loading, Meter, Segmented } from "@/components/ui";
import {
  MODE_NAME,
  ago,
  date,
  difficultyIcon,
  difficultyName,
  num,
  pct,
  splitName,
} from "@/lib/format";
import type {
  Insights,
  Mode,
  ModeSummary,
  NamedShare,
  PlayerResponse,
  Stats,
  TitleStat,
  UsedItem,
} from "@/lib/types";
import { useApi } from "@/lib/useApi";

export default function PlayerPage() {
  const { uid } = useParams<{ uid: string }>();
  const state = useApi<PlayerResponse>(`/api/player/${uid}`);

  return (
    <>
      <div className="player-search">
        <SearchBox key={uid} initial={uid} />
      </div>
      {state.status === "loading" && <Loading label="正在读取战绩…" />}
      {state.status === "error" && (
        <ErrorBox
          state={
            state.code === 404
              ? { ...state, message: "还没有收录这个玩家的对局" }
              : state
          }
        />
      )}
      {state.status === "ok" && <Player d={state.data.insights} />}
    </>
  );
}

function nickHue(nick: string): number {
  let h = 0;
  for (let i = 0; i < nick.length; i++) h = (h * 31 + nick.charCodeAt(i)) >>> 0;
  return h % 360;
}

function Player({ d }: { d: Insights }) {
  const stats = useApi<Stats>("/api/stats");
  const live = stats.status === "ok" ? stats.data.baseline : undefined;
  const pve = d.pve.games ? d.pve : null;
  const pvp = d.pvp.games ? d.pvp : null;
  const mainMode: Mode = (pvp?.games ?? 0) > (pve?.games ?? 0) ? "pvp" : "pve";
  const [mode, setMode] = useState<"all" | Mode>(mainMode);
  const switchMode = (next: "all" | Mode) => {
    const active = document.activeElement as HTMLElement | null;
    const tab = active?.closest(".segmented") as HTMLElement | null;
    const beforeTop = tab?.getBoundingClientRect().top ?? null;
    setMode(next);
    if (tab && beforeTop !== null) {
      requestAnimationFrame(() => {
        const afterTop = tab.getBoundingClientRect().top;
        const delta = afterTop - beforeTop;
        if (delta !== 0)
          window.scrollBy({
            top: delta,
            behavior: "instant" as ScrollBehavior,
          });
      });
    }
  };
  const h = nickHue(d.nick);
  const top = [...d.heroes].sort((a, b) => b.games - a.games)[0];
  const former = d.names.filter((n) => n.nick !== d.nick);
  return (
    <div
      style={{ ["--player-dot" as string]: `hsl(${nickHue(d.nick)} 75% 55%)` }}
      className="player-scope"
    >
      <header className="player-card">
        <div className="player-card-info">
          <h1>
            {d.nick}
            {d.is_bot && <span className="badge">人机</span>}
            {d.level != null && d.level > 0 && (
              <span className="badge">Lv.{d.level}</span>
            )}
          </h1>
          <p>
            UID {d.uid} · 最近对局 {date(d.last_seen, true)}（{ago(d.last_seen)}
            ）
          </p>
          {former.length > 0 && (
            <p className="player-card-names">
              曾用名
              {former.map((n) => (
                <span key={n.nick}>
                  {n.nick}
                  <small>
                    {date(n.first_at)} ~ {date(n.last_at)} · {num(n.games)} 局
                  </small>
                </span>
              ))}
            </p>
          )}
          <div className="player-card-main">
            <div>
              <strong>{num(d.total)}</strong>
              <span>对局</span>
            </div>
            {pve && (
              <div>
                <strong>{pct(pve.clear_rate)}</strong>
                <span>合作通关 · {num(pve.games)} 局</span>
              </div>
            )}
            {pvp && (
              <div>
                <strong>{num(pvp.avg_rank, 2)}</strong>
                <span>对战名次 · 第一 {pct(pvp.first_rate)}</span>
              </div>
            )}
            <div>
              <strong>{pct(d.disconnect_rate)}</strong>
              <span>跑路率</span>
            </div>
          </div>
        </div>
        {top && (
          <>
            <HeroArt id={top.hero_id} className="player-card-art" />
            <span className="player-card-hero">
              最常用 · {splitName(top.name, `角色 ${top.hero_id}`)[0]}{" "}
              {num(top.games)} 局
            </span>
          </>
        )}
      </header>

      <div className="grid-2">
        <HeroesCard d={d} mode={mode} onMode={switchMode} hue={h} />
        <MapsCard d={d} mode={mode} onMode={switchMode} hue={(h + 40) % 360} />
      </div>
      {d.combat.length > 0 && (
        <CombatCard
          combat={d.combat}
          mode={mode}
          onMode={switchMode}
          hue={(h + 80) % 360}
          live={live}
        />
      )}
      <TitlesCard d={d} mode={mode} onMode={switchMode} hue={(h + 100) % 360} />
      {mode !== "pvp" && d.relics.length > 0 && (
        <RelicsCard d={d} hue={(h + 120) % 360} />
      )}
      <GoldCards d={d} mode={mode} onMode={switchMode} hue={(h + 160) % 360} />
      <ItemsCard d={d} mode={mode} onMode={switchMode} hue={(h + 200) % 360} />
      <PeopleCard d={d} mode={mode} onMode={switchMode} hue={(h + 240) % 360} />
    </div>
  );
}

function ModeTabs({
  pve,
  pvp,
  value,
  onChange,
}: {
  pve?: number;
  pvp?: number;
  value: "all" | Mode;
  onChange: (m: "all" | Mode) => void;
}) {
  const opts: { value: "all" | Mode; label: string }[] = [];
  const main: Mode = (pvp ?? 0) > (pve ?? 0) ? "pvp" : "pve";
  const other: Mode = main === "pve" ? "pvp" : "pve";
  if (main === "pve" ? pve : pvp)
    opts.push({ value: main, label: MODE_NAME[main] });
  if (other === "pve" ? pve : pvp)
    opts.push({ value: other, label: MODE_NAME[other] });
  if (opts.length > 1) opts.push({ value: "all", label: "全部" });
  if (opts.length <= 1) return null;
  return (
    <Segmented
      value={value}
      onChange={onChange}
      label="按模式筛选"
      options={opts}
    />
  );
}

function HeroesCard({
  d,
  mode,
  onMode,
  hue,
}: {
  d: Insights;
  mode: "all" | Mode;
  onMode: (m: "all" | Mode) => void;
  hue?: number;
}) {
  const heroes =
    mode === "all"
      ? d.heroes
      : d.heroes.filter((h) => h.mode_category === mode);
  if (!d.heroes.length) return null;
  const sorted = [...heroes].sort((a, b) => b.games - a.games);
  const max = sorted.length ? Math.max(...sorted.map((h) => h.games)) : 1;
  return (
    <Card
      hue={hue}
      title="常用角色"
      actions={
        <ModeTabs
          pve={d.pve.games}
          pvp={d.pvp.games}
          value={mode}
          onChange={onMode}
        />
      }
    >
      <ul className="rank-list">
        {sorted.map((h) => {
          const [name, title] = splitName(h.name, `角色 ${h.hero_id}`);
          return (
            <li key={`${h.hero_id}:${h.mode_category}`}>
              <HeroAvatar id={h.hero_id} name={name} size={56} />
              <div className="rank-main">
                <div className="rank-title">
                  <strong>{name}</strong>
                  {title && <small>{title}</small>}
                  <span className="tag">{MODE_NAME[h.mode_category]}</span>
                </div>
                <Meter value={h.games} max={max} label={`${h.games} 局`} />
                <div className="rank-meta">
                  {num(h.games)} 局 ·{" "}
                  {h.mode_category === "pve"
                    ? `通关 ${pct(h.win_rate)}`
                    : `名次 ${num(h.avg_rank, 2)} · 第一 ${pct(h.first_rate)}`}
                  {" · "}伤害 {num(h.avg_damage, 1)} · 击倒{" "}
                  {num(h.avg_kills, 2)} · 倒地 {num(h.avg_deaths, 2)}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function MapsCard({
  d,
  mode,
  onMode,
  hue,
}: {
  d: Insights;
  mode: "all" | Mode;
  onMode: (m: "all" | Mode) => void;
  hue?: number;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const maps =
    mode === "all" ? d.maps : d.maps.filter((m) => m.mode_category === mode);
  if (!d.maps.length) return null;
  const max = maps.length ? Math.max(...maps.map((m) => m.games)) : 1;
  return (
    <Card
      hue={hue}
      title="常玩地图"
      actions={
        <ModeTabs
          pve={d.pve.games}
          pvp={d.pvp.games}
          value={mode}
          onChange={onMode}
        />
      }
    >
      <ul className="rank-list">
        {maps.map((m) => {
          const key = `${m.map_id}:${m.mode_category}`;
          const diffs = (m.difficulties ?? []).filter(
            (x) => m.mode_category === "pve",
          );
          const expandable = diffs.length > 1;
          const expanded = open === key;
          const top = diffs.reduce((a, x) => (x.games > a.games ? x : a), {
            difficulty: 0,
            games: 0,
          });
          return (
            <li key={key}>
              <div
                className={expandable ? "rank-main expandable" : "rank-main"}
                onClick={
                  expandable ? () => setOpen(expanded ? null : key) : undefined
                }
                role={expandable ? "button" : undefined}
                aria-expanded={expandable ? expanded : undefined}
              >
                <div className="rank-title">
                  <strong>{m.name ?? `地图 ${m.map_id}`}</strong>
                  <span className="tag tag-mode">
                    {MODE_NAME[m.mode_category]}
                  </span>
                  {diffs.length > 0 && (
                    <span className={`tag tag-diff tag-diff-${top.difficulty}`}>
                      {difficultyIcon(top.difficulty) && (
                        <img
                          className="diff-icon"
                          src={difficultyIcon(top.difficulty)!}
                          alt=""
                        />
                      )}
                      {difficultyName(top.difficulty)}
                    </span>
                  )}
                  {expandable && (
                    <span className="rank-caret">
                      {expanded ? "收起" : "难度"}
                    </span>
                  )}
                </div>
                <Meter value={m.games} max={max} label={`${m.games} 局`} />
                <div className="rank-meta">
                  {num(m.games)} 局 ·{" "}
                  {m.mode_category === "pve"
                    ? `通关 ${pct(m.win_rate)}`
                    : `名次 ${num(m.avg_rank, 2)} · 第一 ${pct(m.first_rate)}`}
                </div>
                {expanded && expandable && (
                  <div className="diff-bars">
                    {diffs.map((x) => (
                      <div className="diff-bar" key={x.difficulty}>
                        <span className="diff-name">
                          {difficultyIcon(x.difficulty) && (
                            <img
                              className="diff-icon"
                              src={difficultyIcon(x.difficulty)!}
                              alt=""
                            />
                          )}
                          {difficultyName(x.difficulty)}
                        </span>
                        <Meter
                          value={x.games}
                          max={m.games}
                          label={`${x.games} 局`}
                        />
                        <span className="diff-n">{num(x.games)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

type Row = [label: string, show: (c: ModeSummary) => ReactNode];

const COMBAT_ROWS: Row[] = [
  ["对局", (c) => num(c.games)],
  ["场均倒地", (c) => `${num(c.avg_deaths, 2)}（最多 ${num(c.max_deaths)}）`],
  ["零倒地局", (c) => pct(c.no_death_rate)],
  ["场均击倒", (c) => `${num(c.avg_kills, 2)}（最多 ${num(c.max_kills)}）`],
  ["击倒 / 倒地", (c) => num(c.kd, 2)],
  ["场均伤害", (c) => `${num(c.avg_damage, 1)}（最高 ${num(c.max_damage)}）`],
  ["场均承伤", (c) => num(c.avg_injured, 1)],
  ["场均治疗", (c) => num(c.avg_healing, 1)],
  ["最高攻击", (c) => num(c.avg_max_attack, 1)],
  ["移动步数", (c) => num(c.avg_move, 1)],
  ["场均星币", (c) => num(c.avg_total_gold, 1)],
  ["场均转账", (c) => (c.mode === "pvp" ? "—" : num(c.avg_transfer, 1))],
  ["出牌 / 技能", (c) => `${num(c.avg_cards, 1)} / ${num(c.avg_skills, 1)}`],
  ["掷出 6 点", (c) => num(c.avg_dice_six, 2)],
  ["单次最高伤害", (c) => num(c.pk_damage_max)],
  [
    "BOSS 最后一击",
    (c) =>
      c.boss_last_hits
        ? `${num(c.boss_last_hits)}（${pct(c.boss_rate)}）`
        : "—",
  ],
];

function CombatCard({
  combat,
  mode: filter,
  onMode,
  hue,
  live,
}: {
  combat: ModeSummary[];
  mode: "all" | Mode;
  onMode: (m: "all" | Mode) => void;
  hue?: number;
  live?: Stats["baseline"];
}) {
  const shown =
    filter === "all" ? combat : combat.filter((c) => c.mode === filter);
  if (!shown.length) return null;
  const main =
    filter === "all"
      ? [...combat].sort((a, b) => b.games - a.games)[0]
      : shown[0];
  const mode = (main?.mode === "pve" ? "pve" : "pvp") as "pve" | "pvp";
  const b = live?.[mode];
  const base = (key: string) => b?.[key] ?? 0;
  const axes = main
    ? [
        {
          label: "输出",
          value: ratio(main.avg_damage, base("damage")),
          display: ratioDisplay(main.avg_damage, base("damage")),
        },
        {
          label: "击倒",
          value: ratio(main.avg_kills, base("kills")),
          display: ratioDisplay(main.avg_kills, base("kills"), 2),
        },
        {
          label: "承伤",
          value: ratio(main.avg_injured, base("injured")),
          display: ratioDisplay(main.avg_injured, base("injured")),
        },
        {
          label: "治疗",
          value: ratio(main.avg_healing, base("healing")),
          display: ratioDisplay(main.avg_healing, base("healing"), 2),
        },
        {
          label: "机动",
          value: ratio(main.avg_move, base("move")),
          display: ratioDisplay(main.avg_move, base("move")),
        },
        {
          label: "发育",
          value: ratio(main.avg_total_gold, base("gold")),
          display: ratioDisplay(main.avg_total_gold, base("gold")),
        },
        ...(mode === "pve"
          ? [
              {
                label: "转账",
                value: ratio(main.avg_transfer, base("transfer")),
                display: ratioDisplay(main.avg_transfer, base("transfer"), 2),
              },
            ]
          : []),
      ]
    : [];
  const gamesOf = (m: Mode) => combat.find((c) => c.mode === m)?.games;
  return (
    <Card
      hue={hue}
      title="战斗数据"
      note="场均值，括号内为单局最高"
      actions={
        <ModeTabs
          pve={gamesOf("pve")}
          pvp={gamesOf("pvp")}
          value={filter}
          onChange={onMode}
        />
      }
    >
      <div className="combat-body">
        {axes.length >= 3 && <RadarChart axes={axes} />}
        <div className="table-wrap">
          <table className="data compact">
            <thead>
              <tr>
                <th scope="col">项目</th>
                {shown.map((c) => (
                  <th scope="col" key={c.mode}>
                    {MODE_NAME[c.mode as "pve" | "pvp"] ?? c.mode}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {COMBAT_ROWS.map(([label, show]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {shown.map((c) => (
                    <td key={c.mode}>{show(c)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Card>
  );
}

function RelicsCard({ d, hue }: { d: Insights; hue?: number }) {
  const rerolls =
    d.pve.avg_rerolls ?? d.combat.find((c) => c.mode === "pve")?.avg_rerolls;
  const lastOrder = Math.max(
    2,
    ...d.relics.map((r) => Math.ceil(r.avg_order ?? 1)),
  );
  return (
    <Card
      hue={hue}
      title="筹码偏好"
      note={`${num(d.relic_games)} 局有筹码记录${rerolls != null ? ` · 场均重掷 ${num(rerolls, 2)}` : ""}${d.first_relics.length ? ` · 首选常拿 ${d.first_relics.map((r) => r.name ?? r.relic_id).join("、")}` : ""} · 细线刻度为平均拿取手序，越靠左拿得越早`}
    >
      <ul className="share-list cols relic-pref">
        {d.relics.map((r) => (
          <li key={r.relic_id}>
            <span className="share-name">
              <RelicIcon id={r.relic_id} />
              {r.name ?? `筹码 ${r.relic_id}`}
            </span>
            <span className="relic-bars">
              <Meter
                value={r.pick_rate}
                max={100}
                label={`选取率 ${pct(r.pick_rate)}`}
              />
              <OrderMark order={r.avg_order} last={lastOrder} />
            </span>
            <span className="share-value">
              {pct(r.pick_rate)}
              {r.avg_order != null && (
                <small> 第 {num(r.avg_order, 1)} 手</small>
              )}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function OrderMark({
  order,
  last,
}: {
  order: number | null | undefined;
  last: number;
}) {
  if (order == null) return <span className="order-track empty" />;
  const left = Math.min(100, Math.max(0, ((order - 1) / (last - 1)) * 100));
  return (
    <span
      className="order-track"
      role="img"
      aria-label={`平均第 ${num(order, 1)} 手拿取`}
    >
      <span className="order-tick" style={{ left: `${left}%` }} />
    </span>
  );
}

function GoldCards({
  d,
  mode,
  onMode,
  hue,
}: {
  d: Insights;
  mode: "all" | Mode;
  onMode: (m: "all" | Mode) => void;
  hue?: number;
}) {
  const merge = (a?: NamedShare[], b?: NamedShare[]): NamedShare[] => {
    const map = new Map<string, number>();
    for (const r of [...(a ?? []), ...(b ?? [])])
      map.set(r.name, (map.get(r.name) ?? 0) + r.value);
    const total = [...map.values()].reduce((s, v) => s + v, 0);
    return [...map.entries()]
      .map(([name, value]) => ({
        name,
        value,
        share: total ? Math.round((1000 * value) / total) / 10 : null,
      }))
      .sort((x, y) => y.value - x.value);
  };
  const income =
    mode === "all"
      ? merge(d.gold.pve.income, d.gold.pvp.income)
      : mode === "pve"
        ? d.gold.pve.income
        : d.gold.pvp.income;
  const spending =
    mode === "all"
      ? merge(d.gold.pve.spending, d.gold.pvp.spending)
      : mode === "pve"
        ? d.gold.pve.spending
        : d.gold.pvp.spending;
  if (!income.length && !spending.length) return null;
  const tabs = (
    <ModeTabs
      pve={d.pve.games}
      pvp={d.pvp.games}
      value={mode}
      onChange={onMode}
    />
  );
  return (
    <div className="grid-2">
      {income.length > 0 && (
        <SharesCard title="星币来源" rows={income} actions={tabs} hue={hue} />
      )}
      {spending.length > 0 && (
        <SharesCard
          title="星币花费"
          rows={spending}
          actions={tabs}
          hue={hue == null ? undefined : (hue + 20) % 360}
        />
      )}
    </div>
  );
}

function SharesCard({
  title,
  rows,
  actions,
  hue,
}: {
  title: string;
  rows: NamedShare[];
  actions?: ReactNode;
  hue?: number;
}) {
  return (
    <Card title={title} actions={actions} hue={hue}>
      <ul className="share-list">
        {rows.map((r) => (
          <li key={r.name}>
            <span className="share-name">{r.name}</span>
            <Meter value={r.share} max={100} label={`${pct(r.share)}`} />
            <span className="share-value">
              {pct(r.share)}
              <small> {num(r.value)}</small>
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function ItemsCard({
  d,
  mode,
  onMode,
  hue,
}: {
  d: Insights;
  mode: "all" | Mode;
  onMode: (m: "all" | Mode) => void;
  hue?: number;
}) {
  const groups: [string, UsedItem[]][] = [
    ["商店购买", d.bought],
    ["效果卡", d.effects],
    ["战斗卡", d.battle_cards],
    ["技能", d.skills],
  ];
  if (!groups.some(([, items]) => items.length)) return null;
  const perGame = (i: UsedItem) =>
    mode === "all"
      ? `${num(i.pve?.per_game, 2)} / ${num(i.pvp?.per_game, 2)}`
      : num(i[mode]?.per_game, 2);
  const total = (i: UsedItem) =>
    mode === "all"
      ? (i.pve?.total ?? 0) + (i.pvp?.total ?? 0)
      : (i[mode]?.total ?? 0);
  const note =
    mode === "all"
      ? "总次数（合作场均 / 对战场均）"
      : `${MODE_NAME[mode]}次数（场均）`;
  return (
    <Card
      hue={hue}
      title="卡牌与技能"
      note={note}
      actions={
        <ModeTabs
          pve={d.pve.games}
          pvp={d.pvp.games}
          value={mode}
          onChange={onMode}
        />
      }
    >
      <div className="item-groups">
        {groups
          .filter(([, items]) => items.length)
          .map(([label, items]) => (
            <div key={label}>
              <h3>{label}</h3>
              <ol>
                {items.map((i) => (
                  <li key={i.item_id}>
                    <span>{i.name ?? `#${i.item_id}`}</span>
                    <span className="muted">
                      {num(total(i))}（{perGame(i)}）
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
      </div>
      {(() => {
        const ch =
          mode === "all"
            ? d.challenges.pve || d.challenges.pvp
              ? {
                  asked:
                    (d.challenges.pve?.asked ?? 0) +
                    (d.challenges.pvp?.asked ?? 0),
                  fought:
                    (d.challenges.pve?.fought ?? 0) +
                    (d.challenges.pvp?.fought ?? 0),
                }
              : null
            : (d.challenges[mode] ?? null);
        return (
          ch &&
          ch.asked > 0 && (
            <p className="muted">
              发起挑战 {num(ch.asked)} 次，迎战 {num(ch.fought)} 次（
              {pct((ch.fought / ch.asked) * 100, 0)}）
            </p>
          )
        );
      })()}
    </Card>
  );
}

function mergeRivalRows<T extends { uid: number }>(
  a: T[],
  b: T[],
  combine: (x: T, y: T) => T,
): T[] {
  const map = new Map<number, T>();
  for (const r of a) map.set(r.uid, r);
  for (const r of b)
    map.set(r.uid, map.has(r.uid) ? combine(map.get(r.uid)!, r) : r);
  return [...map.values()];
}

function PlayerLink({ uid, nick }: { uid: number; nick: string | null }) {
  return <Link href={`/player/${uid}`}>{nick || uid}</Link>;
}

function TitlesCard({
  d,
  mode,
  onMode,
  hue,
}: {
  d: Insights;
  mode: "all" | Mode;
  onMode: (m: "all" | Mode) => void;
  hue?: number;
}) {
  const t = d.titles;
  if (!t.pve.length && !t.pvp.length) return null;
  let rows: TitleStat[];
  if (mode === "all") {
    const settled = (d.pve.settled ?? 0) + (d.pvp.settled ?? 0);
    const merged = new Map<number, TitleStat>();
    for (const x of [...t.pve, ...t.pvp]) {
      const prev = merged.get(x.type);
      merged.set(x.type, { ...x, times: (prev?.times ?? 0) + x.times });
    }
    rows = [...merged.values()]
      .map((x) => ({ ...x, rate: settled ? (x.times / settled) * 100 : null }))
      .sort((a, b) => b.times - a.times);
  } else {
    rows = t[mode];
  }
  return (
    <Card
      hue={hue}
      title="常获称号"
      actions={
        <ModeTabs
          pve={d.pve.games}
          pvp={d.pvp.games}
          value={mode}
          onChange={onMode}
        />
      }
    >
      {rows.length === 0 ? (
        <p className="muted">这个模式还没有获得过结算称号</p>
      ) : (
        <ul className="title-grid">
          {rows.map((x) => (
            <li key={x.type} title={x.desc}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/titles/${x.type}.webp`} alt="" loading="lazy" />
              <div>
                <strong>{x.title}</strong>
                <small>{x.desc}</small>
                <span>
                  {num(x.times)} 次{x.rate != null && ` · ${pct(x.rate)}`}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function PeopleCard({
  d,
  mode,
  onMode,
  hue,
}: {
  d: Insights;
  mode: "all" | Mode;
  onMode: (m: "all" | Mode) => void;
  hue?: number;
}) {
  const mates =
    mode === "all"
      ? mergeRivalRows(d.mates.pve, d.mates.pvp, (a, b) => ({
          ...a,
          games: a.games + b.games,
          wins: a.wins + b.wins,
          win_rate: ((a.wins + b.wins) / (a.games + b.games)) * 100,
        }))
      : d.mates[mode];
  const victims =
    mode === "all"
      ? mergeRivalRows(d.victims.pve, d.victims.pvp, (a, b) => ({
          ...a,
          times: a.times + b.times,
        }))
      : d.victims[mode];
  const killers =
    mode === "all"
      ? mergeRivalRows(d.killers.pve, d.killers.pvp, (a, b) => ({
          ...a,
          times: a.times + b.times,
        }))
      : d.killers[mode];
  const lists: [string, ReactNode[]][] = [
    [
      "常一起玩",
      mates.map((m) => (
        <li key={m.uid}>
          <PlayerLink {...m} />
          <span className="muted">
            {num(m.games)} 局
            {mode !== "pvp" ? ` · 胜 ${pct(m.win_rate, 0)}` : ""}
          </span>
        </li>
      )),
    ],
    ...(mode !== "pvp"
      ? ([
          [
            "星币转给",
            d.transfers.to.map((t) => (
              <li key={t.uid}>
                <PlayerLink {...t} />
                <span className="muted">
                  {num(t.amount)}（{t.times} 次）
                </span>
              </li>
            )),
          ],
          [
            "收到星币",
            d.transfers.from.map((t) => (
              <li key={t.uid}>
                <PlayerLink {...t} />
                <span className="muted">
                  {num(t.amount)}（{t.times} 次）
                </span>
              </li>
            )),
          ],
        ] as [string, ReactNode[]][])
      : []),
    [
      "最常击倒",
      victims.map((v) => (
        <li key={v.uid}>
          <PlayerLink {...v} />
          <span className="muted">{v.times} 次</span>
        </li>
      )),
    ],
    [
      "最常被击倒",
      killers.map((k) => (
        <li key={k.uid}>
          <PlayerLink {...k} />
          <span className="muted">{k.times} 次</span>
        </li>
      )),
    ],
  ];
  const shown = lists.filter(([, items]) => items.length);
  if (!shown.length) return null;
  return (
    <Card
      hue={hue}
      title="玩家关系"
      actions={
        <ModeTabs
          pve={d.pve.games}
          pvp={d.pvp.games}
          value={mode}
          onChange={onMode}
        />
      }
    >
      <div className="item-groups">
        {shown.map(([label, items]) => (
          <div key={label}>
            <h3>{label}</h3>
            <ol>{items}</ol>
          </div>
        ))}
      </div>
    </Card>
  );
}

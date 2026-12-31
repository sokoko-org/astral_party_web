"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { HeroArt } from "@/components/HeroArt";
import { HeroAvatar } from "@/components/HeroAvatar";
import { RelicIcon } from "@/components/RelicIcon";
import { TrendChart } from "@/components/TrendChart";
import { Card, ErrorBox, Loading, Meter, Segmented } from "@/components/ui";
import { MODE_NAME, difficultyName, num, pct, splitName } from "@/lib/format";
import type { HeroDetail, HeroStatKey } from "@/lib/types";
import { useApi } from "@/lib/useApi";

type Mode = "pve" | "pvp";

const STATS: { key: HeroStatKey; label: string; rate?: boolean }[] = [
  { key: "damage", label: "伤害" },
  { key: "injured", label: "承伤" },
  { key: "healing", label: "治疗" },
  { key: "kills", label: "击倒" },
  { key: "deaths", label: "倒地" },
  { key: "move", label: "移动" },
  { key: "gold", label: "金币" },
  { key: "transfer", label: "转账" },
  { key: "dc", label: "掉线率", rate: true },
];

function rate(v: number | null | undefined): string {
  return v == null ? "—" : pct(v * 100);
}

function place(rank: number | null | undefined, of: number): string {
  return rank == null ? "—" : `${rank} / ${of}`;
}

export default function HeroPage() {
  const { id } = useParams<{ id: string }>();
  const state = useApi<HeroDetail>(`/api/hero/${id}`);
  return (
    <>
      {state.status === "loading" && <Loading />}
      {state.status === "error" && (
        <ErrorBox
          state={
            state.code === 404
              ? { ...state, message: "这个角色还没有足够的对局" }
              : state
          }
        />
      )}
      {state.status === "ok" && <Hero d={state.data} />}
    </>
  );
}

function Hero({ d }: { d: HeroDetail }) {
  const [name, sub] = splitName(d.name, `角色 ${d.hero_id}`);
  const pve = d.modes.pve;
  const pvp = d.modes.pvp;
  const [mode, setMode] = useState<Mode>(
    pve && (!pvp || pve.games >= pvp.games) ? "pve" : "pvp",
  );
  const m = d.modes[mode];
  const modeSwitch = (
    <Segmented
      label="模式"
      value={mode}
      onChange={setMode}
      options={(["pve", "pvp"] as const)
        .filter((k) => d.modes[k])
        .map((k) => ({ value: k, label: MODE_NAME[k] }))}
    />
  );

  return (
    <div className="player-scope">
      <header className="player-card">
        <div className="player-card-info">
          <h1>{name}</h1>
          {sub && <p>{sub}</p>}
          <div className="player-card-main">
            {pve && (
              <div>
                <strong>{rate(pve.first_rate)}</strong>
                <span>
                  合作通关 · {num(pve.games)} 人次
                  {pve.first_rate_rank != null &&
                    ` · 第 ${pve.first_rate_rank} / ${pve.ranked}`}
                </span>
              </div>
            )}
            {pvp && (
              <div>
                <strong>{num(pvp.avg_rank, 2)}</strong>
                <span>
                  对战名次 · {num(pvp.games)} 人次
                  {pvp.avg_rank_rank != null &&
                    ` · 第 ${pvp.avg_rank_rank} / ${pvp.ranked}`}
                </span>
              </div>
            )}
          </div>
        </div>
        <HeroArt id={d.hero_id} className="player-card-art" />
      </header>

      {m && (
        <div className="grid-2">
          <Card
            title="各项数据"
            note={`每人每场均值；排名在本模式不少于 100 人次的 ${m.ranked} 个角色中，从高到低`}
            actions={modeSwitch}
          >
            <div className="table-wrap">
              <table className="data compact">
                <thead>
                  <tr>
                    <th>项目</th>
                    <th>均值</th>
                    <th>排名</th>
                  </tr>
                </thead>
                <tbody>
                  {STATS.map((s) => {
                    const v = m.stats[s.key];
                    return (
                      <tr key={s.key}>
                        <th scope="row">{s.label}</th>
                        <td>{s.rate ? rate(v.value) : num(v.value, 1)}</td>
                        <td>{place(v.rank, m.ranked)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
          <SlotsCard d={d} mode={mode} />
        </div>
      )}

      {pve && (
        <div className="grid-2">
          <DifficultyCard d={d} />
          <PartnersCard d={d} />
        </div>
      )}

      <div className="grid-2">
        <RelicsCard d={d} mode={mode} onMode={setMode} />
        <MonthsCard d={d} mode={mode} />
      </div>

      {pve && d.maps.length > 0 && <MapsCard d={d} />}
    </div>
  );
}

function SlotsCard({ d, mode }: { d: HeroDetail; mode: Mode }) {
  const rows = d.slots[mode];
  return (
    <Card
      title="号位"
      note={mode === "pve" ? "各号位的人次与通关率" : "各号位的人次与平均名次"}
    >
      {rows.length === 0 ? (
        <p className="empty">样本还不够</p>
      ) : (
        <ul className="share-list slot-list">
          {rows.map((r) => (
            <li key={r.slot}>
              <span className="share-name">{r.slot} 号位</span>
              <Meter
                value={
                  mode === "pve"
                    ? (r.first_rate ?? 0) * 100
                    : r.avg_rank
                      ? 5 - r.avg_rank
                      : 0
                }
                max={mode === "pve" ? 100 : 4}
              />
              <span className="share-value">
                {mode === "pve" ? rate(r.first_rate) : num(r.avg_rank, 2)}
                <small> {num(r.games)} 人次</small>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function DifficultyCard({ d }: { d: HeroDetail }) {
  return (
    <Card title="分难度" note="合作通关率；排名在该难度不少于 100 人次的角色中">
      <div className="table-wrap">
        <table className="data compact">
          <thead>
            <tr>
              <th>难度</th>
              <th>人次</th>
              <th>通关率</th>
              <th>排名</th>
            </tr>
          </thead>
          <tbody>
            {d.difficulties.map((r) => (
              <tr key={r.difficulty}>
                <th scope="row">
                  <span className={`tag tag-diff tag-diff-${r.difficulty}`}>
                    {difficultyName(r.difficulty)}
                  </span>
                </th>
                <td>{num(r.games)}</td>
                <td>{rate(r.clear_rate)}</td>
                <td>{place(r.rank, r.ranked)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function PartnersCard({ d }: { d: HeroDetail }) {
  const max = d.partners[0]?.games ?? 1;
  return (
    <Card title="常见搭档" note="合作同队的真人角色，按同局数">
      {d.partners.length === 0 ? (
        <p className="empty">样本还不够</p>
      ) : (
        <ul className="share-list">
          {d.partners.map((p) => {
            const [n] = splitName(p.name, `角色 ${p.hero_id}`);
            return (
              <li key={p.hero_id}>
                <Link
                  className="share-name hero-link"
                  href={`/hero/${p.hero_id}`}
                >
                  <HeroAvatar id={p.hero_id} name={n} size={24} />
                  {n}
                </Link>
                <Meter value={p.games} max={max} label={`${p.games} 局`} />
                <span className="share-value">
                  {num(p.games)} 局<small> 通关 {rate(p.clear_rate)}</small>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function RelicsCard({
  d,
  mode,
  onMode,
}: {
  d: HeroDetail;
  mode: Mode;
  onMode: (m: Mode) => void;
}) {
  const data = d.relics[mode];
  return (
    <Card
      title="常拿筹码"
      note={`拿过的人次 / 有筹码记录的人次（共 ${num(data.games)}）`}
      actions={
        <Segmented
          label="模式"
          value={mode}
          onChange={onMode}
          options={[
            { value: "pve", label: "合作" },
            { value: "pvp", label: "对战" },
          ]}
        />
      }
    >
      {data.items.length === 0 ? (
        <p className="empty">样本还不够</p>
      ) : (
        <ul className="share-list relic-pref">
          {data.items.map((r) => (
            <li key={r.relic_id}>
              <span className="share-name">
                <RelicIcon id={r.relic_id} />
                {r.name ?? `筹码 ${r.relic_id}`}
              </span>
              <Meter value={(r.pick_rate ?? 0) * 100} max={100} />
              <span className="share-value">
                {rate(r.pick_rate)}
                {r.avg_order != null && (
                  <small> 第 {num(r.avg_order, 1)} 手</small>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function MonthsCard({ d, mode }: { d: HeroDetail; mode: Mode }) {
  const points = d.months
    .filter((m) => m.mode === mode)
    .map((m) => ({ label: m.month, value: m.first_rate, games: m.games }));
  return (
    <Card
      title="按月走势"
      note={mode === "pve" ? "近几个月的合作通关率" : "近几个月的对战第一率"}
    >
      <TrendChart
        points={points}
        title={`${MODE_NAME[mode]}按月走势`}
        label={mode === "pve" ? "通关率" : "第一率"}
      />
    </Card>
  );
}

function MapsCard({ d }: { d: HeroDetail }) {
  return (
    <Card title="地图" note="合作各地图的人次与通关率">
      <div className="table-wrap">
        <table className="data compact">
          <thead>
            <tr>
              <th>地图</th>
              <th>人次</th>
              <th>通关率</th>
            </tr>
          </thead>
          <tbody>
            {d.maps.map((m) => (
              <tr key={m.map_id}>
                <th scope="row">{m.name ?? `地图 ${m.map_id}`}</th>
                <td>{num(m.games)}</td>
                <td>{rate(m.clear_rate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

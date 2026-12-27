'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useMemo, useState } from 'react';
import { HeroArt } from '@/components/HeroArt';
import { HeroAvatar } from '@/components/HeroAvatar';
import { Card, Empty, ErrorBox, Loading, Meter, Segmented } from '@/components/ui';
import { DAYS, MODE_NAME, SEATS, ago, date, difficultyName, num, pct, splitName } from '@/lib/format';
import type { Mode, Stats, StatsHero, StatsMap } from '@/lib/types';
import { useApi } from '@/lib/useApi';

type Tab = 'heroes' | 'maps' | 'seasons';
const TABS = [
  { value: 'heroes', label: '角色' },
  { value: 'maps', label: '地图' },
  { value: 'seasons', label: '赛季' },
] as const;
const MODES = [
  { value: 'pve', label: '合作' },
  { value: 'pvp', label: '对战' },
] as const;

/** 出场少于这个数的胜率只作参考 */
const FEW = 200;

export default function StatsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <StatsView />
    </Suspense>
  );
}

function StatsView() {
  const params = useSearchParams();
  const router = useRouter();
  const tab = (TABS.find((t) => t.value === params.get('tab'))?.value ?? 'heroes') as Tab;
  const mode = (params.get('mode') === 'pvp' ? 'pvp' : 'pve') as Mode;
  const seat = SEATS.find((s) => s.value === params.get('seat'))?.value ?? 'all';
  const days = DAYS.find((d) => d.value === params.get('days'))?.value ?? '0';
  // 地图不分号位，避免切号位时重复请求
  const state = useApi<Stats>(`/api/stats?seat=${tab === 'heroes' ? seat : 'all'}&days=${tab === 'seasons' ? '0' : days}`);
  const filterNote = [tab === 'heroes' && seat !== 'all' ? SEATS.find((s) => s.value === seat)!.label : '',
    days !== '0' ? DAYS.find((d) => d.value === days)!.label : ''].filter(Boolean).join(' · ');

  function set(change: Record<string, string>) {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(change)) next.set(k, v);
    router.replace(`/stats?${next}`, { scroll: false });
  }

  return (
    <>
      <div className="page-head">
        <h1>全服统计</h1>
        {state.status === 'ok' && (
          <p className="muted">
            {num(state.data.overview.games)} 局 · {date(state.data.overview.first_at)} 至 {date(state.data.overview.last_at)} · 更新于 {ago(state.data.generated_at)}
          </p>
        )}
      </div>
      <div className="toolbar">
        <Segmented label="统计类别" value={tab} options={TABS} onChange={(v) => set({ tab: v })} />
        {tab !== 'seasons' && <Segmented label="模式" value={mode} options={MODES} onChange={(v) => set({ mode: v })} />}
      </div>
      {tab !== 'seasons' && (
        <div className="toolbar">
          {tab === 'heroes' && <Segmented label="号位" value={seat} options={SEATS} onChange={(v) => set({ seat: v })} />}
          <Segmented label="时间" value={days} options={DAYS} onChange={(v) => set({ days: v })} />
        </div>
      )}
      {state.status === 'loading' && <Loading />}
      {state.status === 'error' && <ErrorBox state={state} />}
      {state.status === 'ok' && tab === 'heroes' && <Heroes heroes={state.data.heroes} mode={mode} filter={filterNote} />}
      {state.status === 'ok' && tab === 'maps' && <Maps maps={state.data.maps} mode={mode} filter={filterNote} />}
      {state.status === 'ok' && tab === 'seasons' && <Seasons stats={state.data} />}
    </>
  );
}

type HeroSort = 'games' | 'win_rate' | 'first_rate' | 'avg_rank' | 'avg_damage' | 'avg_kills' | 'avg_deaths' | 'dc_rate';

interface Metric {
  key: HeroSort;
  label: string;
  show: (v: number | null) => string;
  /** 越小越好 */
  low?: boolean;
  /** 和平均值比较时的单位 */
  unit?: string;
}

const showPct = (v: number | null) => pct(v);
const METRICS: Record<HeroSort, Metric> = {
  games: { key: 'games', label: '出场', show: (v) => num(v) },
  win_rate: { key: 'win_rate', label: '通关率', show: showPct, unit: '个百分点' },
  first_rate: { key: 'first_rate', label: '第一率', show: showPct, unit: '个百分点' },
  avg_rank: { key: 'avg_rank', label: '平均名次', show: (v) => num(v, 2), low: true },
  avg_damage: { key: 'avg_damage', label: '场均伤害', show: (v) => num(v, 1) },
  avg_kills: { key: 'avg_kills', label: '场均击倒', show: (v) => num(v, 2) },
  avg_deaths: { key: 'avg_deaths', label: '场均倒地', show: (v) => num(v, 2), low: true },
  dc_rate: { key: 'dc_rate', label: '跑路率', show: showPct, low: true, unit: '个百分点' },
};

function metricsFor(mode: Mode): HeroSort[] {
  return mode === 'pve'
    ? ['games', 'win_rate', 'avg_damage', 'avg_kills', 'avg_deaths', 'dc_rate']
    : ['games', 'first_rate', 'avg_rank', 'avg_damage', 'avg_kills', 'avg_deaths', 'dc_rate'];
}

/** 按出场加权的模式平均值 */
function averages(list: StatsHero[]): Partial<Record<HeroSort, number>> {
  const out: Partial<Record<HeroSort, number>> = {};
  const total = list.reduce((sum, h) => sum + h.games, 0);
  if (!total) return out;
  for (const key of Object.keys(METRICS) as HeroSort[]) {
    if (key === 'games') continue;
    let sum = 0;
    let weight = 0;
    for (const h of list) {
      const v = h[key];
      if (v !== null && v !== undefined) {
        sum += v * h.games;
        weight += h.games;
      }
    }
    if (weight) out[key] = sum / weight;
  }
  return out;
}

function Heroes({ heroes, mode, filter }: { heroes: StatsHero[]; mode: Mode; filter: string }) {
  const keys = metricsFor(mode);
  const [sortKey, setSort] = useState<HeroSort>('games');
  const sort = keys.includes(sortKey) ? sortKey : 'games';
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<number | null>(null);
  const main: HeroSort = mode === 'pve' ? 'win_rate' : 'first_rate';
  // 第二个数：按出场排时显示主指标，否则显示当前排序指标
  const second = sort === 'games' ? main : sort;

  const all = useMemo(() => heroes.filter((h) => h.mode === mode), [heroes, mode]);
  const avg = useMemo(() => averages(all), [all]);
  const rows = useMemo(() => {
    const low = METRICS[sort].low;
    const list = all.filter((h) => !query || (h.name ?? '').includes(query.trim()));
    return list.sort((a, b) => {
      // 样本少的放后面，避免几局的极端值排第一
      if (sort !== 'games' && (a.games < FEW) !== (b.games < FEW)) return a.games < FEW ? 1 : -1;
      const av = a[sort] ?? (low ? Infinity : -Infinity);
      const bv = b[sort] ?? (low ? Infinity : -Infinity);
      return low ? av - bv : bv - av;
    });
  }, [all, query, sort]);
  const values = rows.map((h) => h[sort] ?? 0);
  const max = Math.max(1e-9, ...values);
  const min = sort === 'games' ? 0 : Math.min(...values.filter((v, i) => rows[i].games >= FEW), max);
  const current = rows.find((h) => h.hero_id === picked) ?? rows[0];

  return (
    <div className="split">
      <Card
        title={`${MODE_NAME[mode]}角色`}
        note={`${filter ? `${filter} · ` : ''}共 ${num(all.reduce((s, h) => s + h.games, 0))} 人次 · 出场少于 ${FEW} 次的排在后面`}
        actions={
          <div className="toolbar">
            <select className="select" value={sort} onChange={(e) => setSort(e.target.value as HeroSort)} aria-label="排序">
              {keys.map((k) => <option key={k} value={k}>按{METRICS[k].label}排</option>)}
            </select>
            <input className="filter" placeholder="筛选角色" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="按名字筛选角色" />
          </div>
        }
      >
        {rows.length === 0 ? <Empty>没有匹配的角色</Empty> : (
          <>
            <div className="ranking-head" aria-hidden>
              <span /><span>角色</span><span>{sort === 'games' ? '' : METRICS[sort].label}</span><span>出场</span><span>{METRICS[second].label}</span>
            </div>
            <ul className="ranking">
              {rows.map((h) => {
                const [name, title] = splitName(h.name, `角色 ${h.hero_id}`);
                const v = h[sort] ?? 0;
                // 非出场指标从最小值起画，差异才看得出
                const fill = sort === 'games' ? v : v - min + (max - min) * 0.08;
                return (
                  <li key={h.hero_id}>
                    <button
                      type="button"
                      className={`ranking-row${h.games < FEW ? ' few' : ''}`}
                      aria-pressed={current?.hero_id === h.hero_id}
                      onClick={() => setPicked(h.hero_id)}
                    >
                      <HeroAvatar id={h.hero_id} name={name} size={40} />
                      <span className="name"><strong>{name}</strong>{title && <small>{title}</small>}</span>
                      <Meter value={Math.max(0, fill)} max={max - (sort === 'games' ? 0 : min) + (max - min) * 0.08} label={`${METRICS[sort].label} ${METRICS[sort].show(h[sort])}`} />
                      <span className="n dim">{num(h.games)}</span>
                      <span className="n">{METRICS[second].show(h[second])}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </Card>
      {current && <HeroDetail hero={current} mode={mode} keys={keys} avg={avg} />}
    </div>
  );
}

function HeroDetail({ hero, mode, keys, avg }: { hero: StatsHero; mode: Mode; keys: HeroSort[]; avg: Partial<Record<HeroSort, number>> }) {
  const [name, title] = splitName(hero.name, `角色 ${hero.hero_id}`);
  const main: HeroSort = mode === 'pve' ? 'win_rate' : 'first_rate';
  const diff = hero[main] !== null && avg[main] !== undefined ? hero[main]! - avg[main]! : null;
  const share = hero.pick_rate ? Math.round(hero.pick_rate) : null;

  return (
    <aside className="card detail hero-detail">
      <HeroArt id={hero.hero_id} className="hero-detail-art" />
      <div className="detail-head">
        <div>
          <h3>{name}</h3>
          {title && <small>{title}</small>}
        </div>
      </div>
      <p className="detail-say">
        {MODE_NAME[mode]}出场 {num(hero.games)} 次{share ? `，每 100 个席位约 ${share} 个` : ''}。
        {METRICS[main].label} {METRICS[main].show(hero[main])}
        {diff !== null && Math.abs(diff) >= 0.05 ? `，比平均${diff > 0 ? '高' : '低'} ${Math.abs(diff).toFixed(1)} 个百分点` : ''}
        {hero.games < FEW ? '（样本较少）' : ''}
      </p>
      <dl className="facts">
        {keys.filter((k) => k !== 'games').map((k) => {
          const m = METRICS[k];
          const v = hero[k];
          const a = avg[k];
          const d = v !== null && a !== undefined ? v - a : null;
          const better = d !== null && d !== 0 ? (m.low ? d < 0 : d > 0) : null;
          // 四舍五入后为 0 的差值不显示
          const shown = d === null ? '' : m.show(Math.abs(d)).replace('%', '');
          const visible = d !== null && !/^0(\.0+)?$/.test(shown);
          return (
            <div key={k}>
              <dt>{m.label}</dt>
              <dd>
                {m.show(v)}
                {visible && <small className={better ? 'delta-up' : 'delta-down'}>{better ? '▲' : '▼'} {shown}</small>}
              </dd>
            </div>
          );
        })}
      </dl>
      <p className="card-note">▲▼ 为与{MODE_NAME[mode]}全体平均的差（按出场加权）</p>
    </aside>
  );
}

function Maps({ maps, mode, filter }: { maps: StatsMap[]; mode: Mode; filter: string }) {
  const groups = useMemo(() => {
    const byMap = new Map<string, { name: string; modeName: string; games: number; rows: StatsMap[] }>();
    for (const m of maps) {
      if (m.mode !== mode) continue;
      const key = `${m.map_id}:${m.map_type}`;
      const g = byMap.get(key) ?? { name: m.name ?? `地图 ${m.map_id}`, modeName: m.mode_name ?? '', games: 0, rows: [] };
      g.games += m.games;
      g.rows.push(m);
      byMap.set(key, g);
    }
    const list = [...byMap.values()].sort((a, b) => b.games - a.games);
    for (const g of list) g.rows.sort((a, b) => (a.difficulty ?? 99) - (b.difficulty ?? 99));
    return list;
  }, [maps, mode]);
  const maxGames = Math.max(1, ...groups.map((g) => g.games));
  const pve = mode === 'pve';

  const note = [filter, pve ? '通关率按每局是否有真人玩家获胜计算' : ''].filter(Boolean).join(' · ') || undefined;
  if (!groups.length) return <Card title="地图" note={note}><Empty>暂无数据</Empty></Card>;
  return (
    <Card title={`${pve ? '合作' : '对战'}地图`} note={note}>
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th scope="col">地图</th>
              {pve && <th scope="col">难度</th>}
              <th scope="col">对局</th>
              {pve && <th scope="col">通关率</th>}
              <th scope="col">平均轮数</th>
            </tr>
          </thead>
          <tbody>
            {groups.flatMap((g) => g.rows.map((m, i) => (
              <tr key={`${m.map_id}:${m.map_type}:${m.difficulty}`} className={i === 0 ? 'group-start' : undefined}>
                {i === 0 && (
                  <th scope="rowgroup" rowSpan={g.rows.length}>
                    <strong>{g.name}</strong>
                    <small>{g.modeName} · {num(g.games)} 局</small>
                    <Meter value={g.games} max={maxGames} label={`${g.name} ${g.games} 局`} />
                  </th>
                )}
                {pve && <td>{difficultyName(m.difficulty)}</td>}
                <td className={m.games < FEW ? 'few' : undefined}>{num(m.games)}</td>
                {pve && <td className={m.games < FEW ? 'few' : undefined}>{pct(m.win_rate)}</td>}
                <td>{num(m.avg_rounds, 1)}</td>
              </tr>
            )))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Seasons({ stats }: { stats: Stats }) {
  const max = Math.max(1, ...stats.seasons.map((s) => s.games));
  return (
    <Card title="赛季" note="按游戏版本统计">
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr><th scope="col">版本</th><th scope="col">对局</th><th scope="col">合作</th><th scope="col">对战</th><th scope="col">时间</th></tr>
          </thead>
          <tbody>
            {stats.seasons.map((s) => (
              <tr key={s.season ?? 'none'}>
                <th scope="row"><strong>{s.season ?? '未知'}</strong></th>
                <td className="bar-cell"><span>{num(s.games)}</span><Meter value={s.games} max={max} label={`${s.games} 局`} /></td>
                <td>{num(s.pve)}</td>
                <td>{num(s.pvp)}</td>
                <td className="muted">{date(s.first_at)} ~ {date(s.last_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

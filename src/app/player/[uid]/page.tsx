'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { HeroArt } from '@/components/HeroArt';
import { HeroAvatar } from '@/components/HeroAvatar';
import { RadarChart, ratio, ratioDisplay } from '@/components/RadarChart';
import { SearchBox } from '@/components/SearchBox';
import { Card, ErrorBox, Loading, Meter } from '@/components/ui';
import { MODE_NAME, ago, date, difficultyName, num, pct, splitName } from '@/lib/format';
import type { Insights, ModeSummary, NamedShare, PlayerHero, PlayerResponse, UsedItem } from '@/lib/types';
import { useApi } from '@/lib/useApi';

export default function PlayerPage() {
  const { uid } = useParams<{ uid: string }>();
  const state = useApi<PlayerResponse>(`/api/player/${uid}`);

  return (
    <>
      <div className="player-search"><SearchBox key={uid} initial={uid} /></div>
      {state.status === 'loading' && <Loading label="正在读取战绩…" />}
      {state.status === 'error' && <ErrorBox state={state.code === 404 ? { ...state, message: '还没有收录这个玩家的对局' } : state} />}
      {state.status === 'ok' && <Player d={state.data.insights} />}
    </>
  );
}

function Player({ d }: { d: Insights }) {
  const pve = d.pve.games ? d.pve : null;
  const pvp = d.pvp.games ? d.pvp : null;
  // 名片用出场最多的角色
  const top = [...d.heroes].sort((a, b) => b.games - a.games)[0];
  const former = (d.names ?? []).filter(n => n.nick !== d.nick);
  return (
    <>
      <header className="player-card">
        <div className="player-card-info">
          <h1>{d.nick}{d.is_bot && <span className="badge">人机</span>}</h1>
          <p>UID {d.uid} · 最近对局 {ago(d.last_seen)}</p>
          {former.length > 0 && (
            <p className="player-card-names">曾用名
              {former.map(n => (
                <span key={n.nick}>{n.nick}<small>{date(n.first_at)} ~ {date(n.last_at)} · {num(n.games)} 局</small></span>
              ))}
            </p>
          )}
          <div className="player-card-main">
            <div><strong>{num(d.total)}</strong><span>对局</span></div>
            {pve && <div><strong>{pct(pve.clear_rate)}</strong><span>合作通关 · {num(pve.games)} 局</span></div>}
            {pvp && <div><strong>{num(pvp.avg_rank, 2)}</strong><span>对战名次 · 第一 {pct(pvp.first_rate)}</span></div>}
            <div><strong>{pct(d.disconnect_rate)}</strong><span>跑路率</span></div>
          </div>
        </div>
        {top && (
          <>
            <HeroArt id={top.hero_id} className="player-card-art" />
            <span className="player-card-hero">最常用 · {splitName(top.name, `角色 ${top.hero_id}`)[0]} {num(top.games)} 局</span>
          </>
        )}
      </header>

      <div className="grid-2">
        <HeroesCard d={d} />
        <MapsCard d={d} />
      </div>
      {d.combat.length > 0 && <CombatCard combat={d.combat} />}
      {d.relics.length > 0 && <RelicsCard d={d} />}
      {(d.income.length > 0 || d.spending.length > 0) && (
        <div className="grid-2">
          {d.income.length > 0 && <SharesCard title="星币来源" rows={d.income} />}
          {d.spending.length > 0 && <SharesCard title="星币花费" rows={d.spending} />}
        </div>
      )}
      <ItemsCard d={d} />
      <PeopleCard d={d} />
    </>
  );
}

function HeroesCard({ d }: { d: Insights }) {
  if (!d.heroes.length) return null;
  const sorted = [...d.heroes].sort((a, b) => b.games - a.games);
  const max = Math.max(...sorted.map((h) => h.games));
  return (
    <Card title="常用角色">
      <ul className="rank-list">
        {sorted.map((h) => {
          const [name, title] = splitName(h.name, `角色 ${h.hero_id}`);
          return (
            <li key={`${h.hero_id}:${h.mode_category}`}>
              <HeroAvatar id={h.hero_id} name={name} size={40} />
              <div className="rank-main">
                <div className="rank-title"><strong>{name}</strong>{title && <small>{title}</small>}<span className="tag">{MODE_NAME[h.mode_category]}</span></div>
                <Meter value={h.games} max={max} label={`${h.games} 局`} />
                <div className="rank-meta">
                  {num(h.games)} 局 · {h.mode_category === 'pve' ? `通关 ${pct(h.win_rate)}` : `名次 ${num(h.avg_rank, 2)} · 第一 ${pct(h.first_rate)}`}
                  {' · '}伤害 {num(h.avg_damage, 1)} · 击倒 {num(h.avg_kills, 2)} · 倒地 {num(h.avg_deaths, 2)}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function MapsCard({ d }: { d: Insights }) {
  const [open, setOpen] = useState<string | null>(null);
  if (!d.maps.length) return null;
  const max = Math.max(...d.maps.map((m) => m.games));
  return (
    <Card title="常玩地图">
      <ul className="rank-list">
        {d.maps.map((m) => {
          const key = `${m.map_id}:${m.mode_category}`;
          const diffs = (m.difficulties ?? []).filter((x) => m.mode_category === 'pve');
          const expandable = diffs.length > 1;
          const expanded = open === key;
          const top = diffs.reduce((a, x) => (x.games > a.games ? x : a), { difficulty: 0, games: 0 });
          return (
            <li key={key}>
              <div
                className={expandable ? 'rank-main expandable' : 'rank-main'}
                onClick={expandable ? () => setOpen(expanded ? null : key) : undefined}
                role={expandable ? 'button' : undefined}
                aria-expanded={expandable ? expanded : undefined}
              >
                <div className="rank-title">
                  <strong>{m.name ?? `地图 ${m.map_id}`}</strong>
                  <span className="tag tag-mode">{MODE_NAME[m.mode_category]}</span>
                  {diffs.length > 0 && <span className={`tag tag-diff tag-diff-${top.difficulty}`}>{difficultyName(top.difficulty)}</span>}
                  {expandable && <span className="rank-caret">{expanded ? '收起' : '难度'}</span>}
                </div>
                <Meter value={m.games} max={max} label={`${m.games} 局`} />
                <div className="rank-meta">
                  {num(m.games)} 局 · {m.mode_category === 'pve' ? `通关 ${pct(m.win_rate)}` : `名次 ${num(m.avg_rank, 2)} · 第一 ${pct(m.first_rate)}`}
                </div>
                {expanded && expandable && (
                  <div className="diff-bars">
                    {diffs.map((x) => (
                      <div className="diff-bar" key={x.difficulty}>
                        <span className="diff-name">{difficultyName(x.difficulty)}</span>
                        <Meter value={x.games} max={m.games} label={`${x.games} 局`} />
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
  ['对局', (c) => num(c.games)],
  ['场均倒地', (c) => `${num(c.avg_deaths, 2)}（最多 ${num(c.max_deaths)}）`],
  ['零倒地局', (c) => pct(c.no_death_rate)],
  ['场均击倒', (c) => `${num(c.avg_kills, 2)}（最多 ${num(c.max_kills)}）`],
  ['击倒 / 倒地', (c) => num(c.kd, 2)],
  ['场均伤害', (c) => `${num(c.avg_damage, 1)}（最高 ${num(c.max_damage)}）`],
  ['场均承伤', (c) => num(c.avg_injured, 1)],
  ['场均治疗', (c) => num(c.avg_healing, 1)],
  ['最高攻击', (c) => num(c.avg_max_attack, 1)],
  ['移动步数', (c) => num(c.avg_move, 1)],
  ['场均星币', (c) => num(c.avg_total_gold, 1)],
  ['场均转账', (c) => num(c.avg_transfer, 1)],
  ['出牌 / 技能', (c) => `${num(c.avg_cards, 1)} / ${num(c.avg_skills, 1)}`],
  ['掷出 6 点', (c) => num(c.avg_dice_six, 2)],
  ['单次最高伤害', (c) => num(c.pk_damage_max)],
  ['BOSS 最后一击', (c) => (c.boss_last_hits ? `${num(c.boss_last_hits)}（${pct(c.boss_rate)}）` : '—')],
];

// 雷达图基准：全服玩家场均值
const BASELINE = { damage: 125.87, injured: 21.46, healing: 12.65, kills: 4.42, move: 73.66, gold: 25.62 };

function CombatCard({ combat }: { combat: ModeSummary[] }) {
  const main = [...combat].sort((a, b) => b.games - a.games)[0];
  const axes = main ? [
    { label: '输出', value: ratio(main.avg_damage, BASELINE.damage), display: ratioDisplay(main.avg_damage, BASELINE.damage) },
    { label: '击倒', value: ratio(main.avg_kills, BASELINE.kills), display: ratioDisplay(main.avg_kills, BASELINE.kills, 2) },
    { label: '承伤', value: ratio(main.avg_injured, BASELINE.injured), display: ratioDisplay(main.avg_injured, BASELINE.injured) },
    { label: '治疗', value: ratio(main.avg_healing, BASELINE.healing), display: ratioDisplay(main.avg_healing, BASELINE.healing, 2) },
    { label: '机动', value: ratio(main.avg_move, BASELINE.move), display: ratioDisplay(main.avg_move, BASELINE.move) },
    { label: '发育', value: ratio(main.avg_total_gold, BASELINE.gold), display: ratioDisplay(main.avg_total_gold, BASELINE.gold) },
  ] : [];
  return (
    <Card title="战斗数据" note="场均值，括号内为单局最高">
      <div className="combat-body">
        {axes.length >= 3 && <RadarChart axes={axes} />}
        <div className="table-wrap">
        <table className="data compact">
          <thead>
            <tr><th scope="col">项目</th>{combat.map((c) => <th scope="col" key={c.mode}>{MODE_NAME[c.mode as 'pve' | 'pvp'] ?? c.mode}</th>)}</tr>
          </thead>
          <tbody>
            {COMBAT_ROWS.map(([label, show]) => (
              <tr key={label}><th scope="row">{label}</th>{combat.map((c) => <td key={c.mode}>{show(c)}</td>)}</tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>
    </Card>
  );
}

function RelicsCard({ d }: { d: Insights }) {
  const rerolls = d.pve.avg_rerolls ?? d.combat.find((c) => c.mode === 'pve')?.avg_rerolls;
  const orders = d.relics.map((r) => r.avg_order).filter((x): x is number => x != null);
  const minOrder = orders.length ? Math.min(...orders) : null;
  const maxOrder = orders.length ? Math.max(...orders) : null;
  return (
    <Card title="筹码偏好" note={`${num(d.relic_games)} 局有筹码记录${rerolls != null ? ` · 场均重掷 ${num(rerolls, 2)}` : ''}${d.first_relics.length ? ` · 首选常拿 ${d.first_relics.map((r) => r.name ?? r.relic_id).join('、')}` : ''}`}>
      <ul className="share-list cols">
        {d.relics.map((r) => {
          const orderTag = r.avg_order != null && minOrder != null && maxOrder != null && minOrder !== maxOrder
            ? r.avg_order === minOrder ? '早拿' : r.avg_order === maxOrder ? '晚拿' : null
            : null;
          return (
            <li key={r.relic_id}>
              <span className="share-name">{r.name ?? `筹码 ${r.relic_id}`}{orderTag && <small> · {orderTag}</small>}</span>
              <Meter value={r.pick_rate} max={100} label={`选取率 ${pct(r.pick_rate)}`} />
              <span className="share-value">{pct(r.pick_rate)}{r.avg_order != null && <small> 第 {num(r.avg_order, 1)} 手</small>}</span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function SharesCard({ title, rows }: { title: string; rows: NamedShare[] }) {
  return (
    <Card title={title}>
      <ul className="share-list">
        {rows.map((r) => (
          <li key={r.name}>
            <span className="share-name">{r.name}</span>
            <Meter value={r.share} max={100} label={`${pct(r.share)}`} />
            <span className="share-value">{pct(r.share)}<small> {num(r.value)}</small></span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function ItemsCard({ d }: { d: Insights }) {
  const groups: [string, UsedItem[]][] = [
    ['商店购买', d.bought],
    ['效果卡', d.effects],
    ['战斗卡', d.battle_cards],
    ['技能', d.skills],
  ];
  if (!groups.some(([, items]) => items.length)) return null;
  return (
    <Card title="卡牌与技能" note="括号内为场均次数">
      <div className="item-groups">
        {groups.filter(([, items]) => items.length).map(([label, items]) => (
          <div key={label}>
            <h3>{label}</h3>
            <ol>
              {items.map((i) => (
                <li key={i.item_id}><span>{i.name ?? `#${i.item_id}`}</span><span className="muted">{num(i.total)}（{num(i.per_game, 2)}）</span></li>
              ))}
            </ol>
          </div>
        ))}
      </div>
      {d.challenges.asked > 0 && (
        <p className="muted">发起挑战 {num(d.challenges.asked)} 次，迎战 {num(d.challenges.fought)} 次（{pct(d.challenges.fought / d.challenges.asked * 100, 0)}）</p>
      )}
    </Card>
  );
}

function PlayerLink({ uid, nick }: { uid: number; nick: string | null }) {
  return <Link href={`/player/${uid}`}>{nick || uid}</Link>;
}

function PeopleCard({ d }: { d: Insights }) {
  const lists: [string, ReactNode[]][] = [
    // 对战局不记胜负，只有打过合作才显示同队胜率
    ['常一起玩', d.mates.map((m) => <li key={m.uid}><PlayerLink {...m} /><span className="muted">{num(m.games)} 局{d.pve.games ? ` · 胜 ${pct(m.win_rate, 0)}` : ''}</span></li>)],
    ['星币转给', d.transfers.to.map((t) => <li key={t.uid}><PlayerLink {...t} /><span className="muted">{num(t.amount)}（{t.times} 次）</span></li>)],
    ['收到星币', d.transfers.from.map((t) => <li key={t.uid}><PlayerLink {...t} /><span className="muted">{num(t.amount)}（{t.times} 次）</span></li>)],
    ['最常击倒', d.victims.map((v) => <li key={v.uid}><PlayerLink {...v} /><span className="muted">{v.times} 次</span></li>)],
    ['最常被击倒', d.killers.map((k) => <li key={k.uid}><PlayerLink {...k} /><span className="muted">{k.times} 次</span></li>)],
  ];
  const shown = lists.filter(([, items]) => items.length);
  if (!shown.length) return null;
  return (
    <Card title="玩家关系">
      <div className="item-groups">
        {shown.map(([label, items]) => (
          <div key={label}><h3>{label}</h3><ol>{items}</ol></div>
        ))}
      </div>
    </Card>
  );
}

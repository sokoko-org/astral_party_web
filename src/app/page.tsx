"use client";
import { DailyChart } from "@/components/DailyChart";
import { Logo } from "@/components/Logo";
import { SearchBox } from "@/components/SearchBox";
import { Card, ErrorBox, Loading, Tile } from "@/components/ui";
import { ago, compact, date, num, pct } from "@/lib/format";
import type { Stats } from "@/lib/types";
import { useApi } from "@/lib/useApi";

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
    </>
  );
}

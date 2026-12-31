export type Mode = "pve" | "pvp";

export interface ModeSummary {
  mode_category?: Mode;
  mode?: Mode;
  games: number;
  wins: number | null;
  firsts: number | null;
  avg_rank: number | null;
  disconnects: number | null;
  avg_damage: number | null;
  avg_injured: number | null;
  avg_healing: number | null;
  avg_kills: number | null;
  avg_deaths: number | null;
  max_kills: number | null;
  max_deaths: number | null;
  max_damage: number | null;
  no_death_rate: number | null;
  kd: number | null;
  avg_move: number | null;
  avg_max_attack: number | null;
  avg_total_gold: number | null;
  avg_transfer: number | null;
  avg_rerolls: number | null;
  avg_cards: number | null;
  avg_skills: number | null;
  avg_dice_six: number | null;
  pk_damage_max: number | null;
  boss_last_hits: number | null;
  boss_rate: number | null;
  clear_rate?: number | null;
  first_rate?: number | null;
  settled?: number;
}

export interface TitleStat {
  type: number;
  title: string;
  desc: string;
  times: number;
  rate: number | null;
}

export interface PlayerHero {
  hero_id: number;
  name: string | null;
  mode_category: Mode;
  games: number;
  wins: number;
  firsts: number;
  avg_rank: number | null;
  avg_deaths: number | null;
  avg_kills: number | null;
  avg_damage: number | null;
  win_rate: number | null;
  first_rate: number | null;
}

export interface PlayerMap {
  map_id: number;
  name: string | null;
  mode_category: Mode;
  games: number;
  avg_rank: number | null;
  win_rate: number | null;
  first_rate: number | null;
  difficulties?: MapDifficulty[];
}

export interface MapDifficulty {
  difficulty: number;
  games: number;
}

export interface PlayerRelic {
  relic_id: number;
  name: string | null;
  games: number;
  pick_rate?: number | null;
  avg_order?: number | null;
}

export interface GoldFlow {
  income: NamedShare[];
  spending: NamedShare[];
}

export interface NamedShare {
  name: string;
  value: number;
  share: number | null;
}

export interface ItemModeStat {
  total: number;
  per_game: number | null;
}

export interface UsedItem {
  item_id: number;
  name: string | null;
  pve?: ItemModeStat | null;
  pvp?: ItemModeStat | null;
}

export interface Mate {
  uid: number;
  nick: string | null;
  games: number;
  wins: number;
  win_rate: number | null;
}

export interface Transfer {
  uid: number;
  nick: string | null;
  times: number;
  amount: number;
}

export interface Rival {
  uid: number;
  nick: string | null;
  times: number;
}

export interface NameRecord {
  nick: string;
  games: number;
  first_at: number | null;
  last_at: number | null;
}

export interface Insights {
  uid: number;
  nick: string;
  names: NameRecord[];
  is_bot: boolean;
  level: number | null;
  last_seen: number | null;
  total: number;
  pve: Partial<ModeSummary>;
  pvp: Partial<ModeSummary>;
  disconnect_rate: number | null;
  combat: ModeSummary[];
  heroes: PlayerHero[];
  maps: PlayerMap[];
  relic_games: number;
  relics: PlayerRelic[];
  first_relics: PlayerRelic[];
  transfers: { to: Transfer[]; from: Transfer[] };
  gold: { pve: GoldFlow; pvp: GoldFlow };
  bought: UsedItem[];
  effects: UsedItem[];
  battle_cards: UsedItem[];
  skills: UsedItem[];
  challenges: {
    pve: { asked: number; fought: number } | null;
    pvp: { asked: number; fought: number } | null;
  };
  mates: { pve: Mate[]; pvp: Mate[] };
  victims: { pve: Rival[]; pvp: Rival[] };
  killers: { pve: Rival[]; pvp: Rival[] };
  titles: { pve: TitleStat[]; pvp: TitleStat[] };
}

export interface PlayerResponse {
  uid: number;
  insights: Insights;
  cached: boolean;
}

export interface StatsDay {
  day: string;
  games: number;
  pve: number;
  pvp: number;
}

export interface Stats {
  generated_at: number;
  overview: {
    games: number;
    pve: number;
    pvp: number;
    first_at: number | null;
    last_at: number | null;
    players: number;
  };
  daily: StatsDay[];
  season: string;
  heroes: HeroRate[];
  maps: MapRate[];
  pairs: PairRate[];
  relics: Record<"pve" | "pvp", { games: number; items: RelicRate[] }>;
  baseline: Record<"pve" | "pvp", Record<string, number | null>>;
  difficulties: DifficultyRow[];
  difficulty_trend: {
    daily: DifficultyPoint[];
    monthly: DifficultyPoint[];
  };
  slots: SlotRate[];
  hero_months: (HeroRate & { month: string })[];
}

export interface DifficultyRow {
  mode: "pve" | "pvp";
  difficulty: number | null;
  games: number;
  player_games: number | null;
  clear_rate: number | null;
  avg_rounds: number | null;
  avg_damage: number | null;
  dc_rate: number | null;
}

export interface DifficultyPoint {
  day?: string;
  month?: string;
  difficulty: number;
  games: number;
  clear_rate: number | null;
}

export interface SlotRate {
  mode: "pve" | "pvp";
  difficulty: number | null;
  slot: number;
  games: number;
  firsts: number;
  avg_rank: number | null;
}

export type HeroStatKey =
  | "damage"
  | "injured"
  | "healing"
  | "kills"
  | "deaths"
  | "move"
  | "gold"
  | "transfer"
  | "dc";

export interface HeroModeDetail {
  games: number;
  first_rate: number | null;
  first_rate_rank: number | null;
  avg_rank: number | null;
  avg_rank_rank: number | null;
  ranked: number;
  stats: Record<HeroStatKey, { value: number | null; rank: number | null }>;
}

export interface HeroDetail {
  hero_id: number;
  name: string | null;
  season: string;
  generated_at: number;
  modes: Partial<Record<"pve" | "pvp", HeroModeDetail>>;
  difficulties: {
    difficulty: number;
    games: number;
    clear_rate: number | null;
    rank: number | null;
    ranked: number;
  }[];
  maps: {
    map_id: number;
    name: string | null;
    games: number;
    clear_rate: number | null;
  }[];
  slots: Record<
    "pve" | "pvp",
    {
      slot: number;
      games: number;
      first_rate: number | null;
      avg_rank: number | null;
    }[]
  >;
  partners: {
    hero_id: number;
    name: string | null;
    games: number;
    clear_rate: number | null;
  }[];
  relics: Record<
    "pve" | "pvp",
    {
      games: number;
      items: {
        relic_id: number;
        name: string | null;
        games: number;
        pick_rate: number | null;
        first_picks: number;
        first_rate: number | null;
        avg_order: number | null;
      }[];
    }
  >;
  months: {
    month: string;
    mode: "pve" | "pvp";
    games: number;
    first_rate: number | null;
    avg_rank: number | null;
  }[];
}

export interface PairRate {
  difficulty: number;
  hero_a: number;
  name_a: string | null;
  hero_b: number;
  name_b: string | null;
  games: number;
  firsts: number;
}

export interface RelicRate {
  relic_id: number;
  name: string | null;
  games: number;
  first_picks: number;
  firsts: number;
  avg_order: number | null;
  heroes: { hero_id: number; name: string | null; games: number }[];
}

export interface HeroRate {
  hero_id: number;
  name: string | null;
  mode: "pve" | "pvp";
  difficulty: number | null;
  games: number;
  firsts: number;
  avg_rank: number | null;
}

export interface MapRate {
  map_id: number;
  name: string | null;
  difficulty: number;
  games: number;
  clear_rate: number | null;
  avg_rounds: number | null;
}

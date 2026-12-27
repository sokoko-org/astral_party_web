// 数据 API 的返回结构，百分比都是 0~100

export type Mode = 'pve' | 'pvp';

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
  avg_transfer: number | null;
  avg_cards: number | null;
  avg_skills: number | null;
  avg_dice_six: number | null;
  pk_damage_max: number | null;
  boss_last_hits: number | null;
  boss_rate: number | null;
  clear_rate?: number | null;
  first_rate?: number | null;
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
}

export interface PlayerRelic {
  relic_id: number;
  name: string | null;
  games: number;
  pick_rate?: number | null;
  keep_rate?: number | null;
  avg_order?: number | null;
}

export interface NamedShare {
  name: string;
  value: number;
  share: number | null;
}

export interface UsedItem {
  item_id: number;
  name: string | null;
  total: number;
  games: number;
  per_game: number | null;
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
  names?: NameRecord[];
  is_bot: boolean;
  first_seen: number | null;
  last_seen: number | null;
  total: number;
  v2_games: number;
  pve: Partial<ModeSummary>;
  pvp: Partial<ModeSummary>;
  disconnect_rate: number | null;
  combat: ModeSummary[];
  heroes: PlayerHero[];
  maps: PlayerMap[];
  relic_games: number;
  relics: PlayerRelic[];
  first_relics: PlayerRelic[];
  transfers: { given: number; given_times: number; received: number; to: Transfer[]; from: Transfer[] };
  income: NamedShare[];
  spending: NamedShare[];
  bought: UsedItem[];
  effects: UsedItem[];
  battle_cards: UsedItem[];
  skills: UsedItem[];
  challenges: { asked: number; fought: number };
  mates: Mate[];
  victims: Rival[];
  killers: Rival[];
}

export interface PlayerResponse {
  uid: number;
  insights: Insights;
  cached: boolean;
}

export interface StatsHero {
  hero_id: number;
  name: string | null;
  mode: Mode;
  games: number;
  wins: number;
  firsts: number;
  avg_rank: number | null;
  avg_damage: number | null;
  avg_injured: number | null;
  avg_healing: number | null;
  avg_kills: number | null;
  avg_deaths: number | null;
  dc_rate: number | null;
  avg_transfer: number | null;
  avg_max_attack: number | null;
  win_rate: number | null;
  first_rate: number | null;
  pick_rate: number | null;
}

export interface StatsMap {
  map_id: number;
  name: string | null;
  map_type: number;
  mode_name: string | null;
  mode: Mode;
  difficulty: number | null;
  games: number;
  avg_rounds: number | null;
  win_rate: number | null;
}

export interface StatsSeason {
  season: string | null;
  games: number;
  pve: number;
  pvp: number;
  first_at: number | null;
  last_at: number | null;
}

export interface StatsDay {
  day: string;
  games: number;
  pve: number;
  pvp: number;
}

export type Seat = 'all' | 'front' | 'back' | '1' | '2' | '3' | '4';
export type Days = 0 | 7 | 30 | 90;

export interface Stats {
  generated_at: number;
  seat: Seat;
  days: Days;
  overview: {
    games: number;
    pve: number;
    pvp: number;
    first_at: number | null;
    last_at: number | null;
    avg_rounds: number | null;
    players: number;
  };
  heroes: StatsHero[];
  maps: StatsMap[];
  seasons: StatsSeason[];
  daily: StatsDay[];
}

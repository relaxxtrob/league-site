import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { LEAGUE_ID } from "./config";

// Thin client for Sleeper's free, read-only API (https://docs.sleeper.com).
// Set SLEEPER_MOCK=1 to read sample data from /fixtures instead (local testing only).

const BASE = "https://api.sleeper.app/v1";

export type SleeperLeague = {
  league_id: string;
  name: string;
  season: string;
  status: string;
  total_rosters: number;
  settings: { playoff_week_start: number; playoff_teams: number; leg?: number; last_scored_leg?: number };
};

export type SleeperUser = {
  user_id: string;
  display_name: string;
  avatar: string | null;
  metadata?: { team_name?: string | null; avatar?: string | null };
};

export type SleeperRoster = {
  roster_id: number;
  owner_id: string | null;
  settings: {
    wins: number;
    losses: number;
    ties: number;
    fpts: number;
    fpts_decimal?: number;
    fpts_against?: number;
    fpts_against_decimal?: number;
  };
  metadata?: { streak?: string; record?: string } | null;
};

export type BracketRef = { w?: number; l?: number };
export type BracketMatch = {
  m: number;
  r: number;
  t1: number | null;
  t2: number | null;
  w: number | null;
  l: number | null;
  p?: number;
  t1_from?: BracketRef;
  t2_from?: BracketRef;
  unofficial?: boolean; // set by us: winner worked out from the scores, Sleeper hasn't confirmed yet
};

export type SleeperMatchup = {
  roster_id: number;
  matchup_id: number | null;
  points: number;
  starters?: string[];
  players?: string[];
  players_points?: Record<string, number>;
};

async function get<T>(pathname: string, revalidate = 60): Promise<T> {
  if (process.env.SLEEPER_MOCK === "1") {
    const file = pathname.replace(/^\//, "").replace(/\//g, "_") + ".json";
    const raw = await readFile(path.join(process.cwd(), "fixtures", file), "utf8").catch(() => "null");
    return JSON.parse(raw) as T;
  }
  const res = await fetch(BASE + pathname, { next: { revalidate } });
  if (!res.ok) throw new Error(`Sleeper ${pathname} returned ${res.status}`);
  return (await res.json()) as T;
}

export const getLeague = () => get<SleeperLeague>(`/league/${LEAGUE_ID}`, 300);
export const getUsers = () => get<SleeperUser[]>(`/league/${LEAGUE_ID}/users`, 300);
export const getRosters = () => get<SleeperRoster[]>(`/league/${LEAGUE_ID}/rosters`, 60);
export const getWinnersBracket = async () =>
  (await get<BracketMatch[] | null>(`/league/${LEAGUE_ID}/winners_bracket`, 60)) ?? [];
export const getLosersBracket = async () =>
  (await get<BracketMatch[] | null>(`/league/${LEAGUE_ID}/losers_bracket`, 60)) ?? [];
export const getMatchups = async (week: number) =>
  (await get<SleeperMatchup[] | null>(`/league/${LEAGUE_ID}/matchups/${week}`, 60)) ?? [];
export const getNflState = () => get<{ week: number; season: string; season_type: string }>(`/state/nfl`, 300);

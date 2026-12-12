// Manager profiles and matchup write-ups for Fight Night.
// Written from the league chat and the season's results. Keyed by Sleeper user id.
// Keep it fun and in the spirit of league trash talk: nothing private, nothing cruel.

export type Profile = {
  nickname?: string; // ring name shown on the fight card
  tagline?: string; // one line under the name
  bio?: string; // a few sentences: how they play, how they talk in chat
  traits?: string[]; // short chips, e.g. "Trade addict"
  quote?: string; // something they said in chat (short)
};

export const PROFILES: Record<string, Profile> = {};

// Optional hand-written preview for a specific matchup, keyed by the two roster ids
// in ascending order, e.g. "3-7". Falls back to an auto-written preview from stats.
export const MATCHUP_STORIES: Record<string, { headline: string; body: string }> = {};

export const storyKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

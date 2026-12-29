// Everything you might want to tweak for the league lives in this file.

export const LEAGUE_ID = process.env.SLEEPER_LEAGUE_ID || "1387071076684533760";
export const SEASON = "2026";
export const SITE_NAME = "Clip Farmers League";

// Bracket picks open after seeds are final (Monday night football ends Dec 14).
// 6:00 AM ET Tuesday Dec 15. The admin page can also open picks early.
export const PICKS_OPEN_AT = new Date(process.env.PICKS_OPEN_AT || "2026-12-15T11:00:00Z");

// Picks lock at Week 15 kickoff: Thursday Dec 17, 8:15 PM ET.
export const PICKS_LOCK_AT = new Date(process.env.PICKS_LOCK_AT || "2026-12-18T01:15:00Z");

// Awards voting opens with bracket picks and closes, with results revealed, before the championship:
// Wednesday Dec 30, 9:00 PM ET (Week 17 starts Thursday Dec 31). The admin page can override.
export const AWARDS_REVEAL_AT = new Date(process.env.AWARDS_REVEAL_AT || "2026-12-31T02:00:00Z");

// The first playoff week (Week 15) begins Tuesday Dec 15, 6:00 AM ET, right after Monday night.
// Each week after that turns over on Tuesday at the same time.
export const PLAYOFFS_START_AT = new Date(process.env.PLAYOFFS_START_AT || "2026-12-15T11:00:00Z");

// Points for a correct pick, by playoff round (1 = first round).
export const ROUND_POINTS: Record<number, number> = { 1: 1, 2: 2, 3: 4 };

// One winner takes the whole prize.
export const BRACKET_PRIZES = [{ place: "Winner takes all", prize: "$25" }];

export type AwardCategory = { id: string; name: string; emoji: string; blurb: string };

// League-voted awards. No money, just bragging rights.
export const AWARD_CATEGORIES: AwardCategory[] = [
  { id: "fleece", name: "The Fleece Award", emoji: "🐑", blurb: "The manager who got fleeced in the most lopsided trade of the year." },
  { id: "waiver", name: "Waiver Wire Wizard", emoji: "🧙", blurb: "Best free-agent pickup of the season." },
  { id: "trash", name: "Trash Talker of the Year", emoji: "🗣️", blurb: "Loudest mouth in the league chat." },
  { id: "ghost", name: "Ghost of the Year", emoji: "👻", blurb: "Disappeared, set lineups late, or started someone on a bye." },
  { id: "draft", name: "Draft Day Disaster", emoji: "💥", blurb: "Made the worst draft pick in the league." },
  { id: "homer", name: "Biggest Homer", emoji: "🏠", blurb: "Drafts and starts their favorite team no matter what." },
  { id: "choke", name: "Choke Artist", emoji: "😵", blurb: "Suffered the most painful loss of the year." },
];

export const fmtET = (d: Date) =>
  d.toLocaleString("en-US", {
    timeZone: "America/New_York",
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }) + " ET";

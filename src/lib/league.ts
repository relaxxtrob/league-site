import "server-only";
import { getLeague, getRosters, getUsers, type SleeperRoster, type SleeperUser } from "./sleeper";

export type Team = {
  rosterId: number;
  userId: string | null;
  manager: string;
  teamName: string;
  avatarUrl: string | null;
  wins: number;
  losses: number;
  ties: number;
  pf: number;
  pa: number;
  streak: string;
  rank: number; // 1 = best record
};

const pts = (whole = 0, dec = 0) => whole + dec / 100;

function avatarFor(user?: SleeperUser): string | null {
  if (!user) return null;
  const custom = user.metadata?.avatar;
  if (custom && custom.startsWith("http")) return custom;
  return user.avatar ? `https://sleepercdn.com/avatars/thumbs/${user.avatar}` : null;
}

export function buildTeams(rosters: SleeperRoster[], users: SleeperUser[]): Team[] {
  const byId = new Map(users.map((u) => [u.user_id, u]));
  const teams = rosters.map((r) => {
    const u = r.owner_id ? byId.get(r.owner_id) : undefined;
    const s = r.settings;
    return {
      rosterId: r.roster_id,
      userId: r.owner_id,
      manager: u?.display_name ?? `Team ${r.roster_id}`,
      teamName: u?.metadata?.team_name || u?.display_name || `Team ${r.roster_id}`,
      avatarUrl: avatarFor(u),
      wins: s.wins ?? 0,
      losses: s.losses ?? 0,
      ties: s.ties ?? 0,
      pf: pts(s.fpts, s.fpts_decimal),
      pa: pts(s.fpts_against, s.fpts_against_decimal),
      streak: r.metadata?.streak ?? "",
      rank: 0,
    };
  });
  // Sleeper's default tiebreaker is points for.
  teams.sort((a, b) => b.wins + b.ties / 2 - (a.wins + a.ties / 2) || b.pf - a.pf);
  teams.forEach((t, i) => (t.rank = i + 1));
  return teams;
}

export async function getLeagueData() {
  const [league, rosters, users] = await Promise.all([getLeague(), getRosters(), getUsers()]);
  const teams = buildTeams(rosters ?? [], users ?? []);
  const teamByRoster = new Map(teams.map((t) => [t.rosterId, t]));
  return { league, teams, teamByRoster, users: users ?? [] };
}

/** The league's managers (people), for logins and award ballots. */
export function managersFrom(teams: Team[]) {
  return teams
    .filter((t): t is Team & { userId: string } => !!t.userId)
    .map((t) => ({ userId: t.userId, name: t.manager, teamName: t.teamName, avatarUrl: t.avatarUrl, rosterId: t.rosterId }))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
}

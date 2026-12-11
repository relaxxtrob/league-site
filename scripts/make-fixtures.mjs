// Writes SAMPLE data to /fixtures so the site can run without reaching Sleeper
// (run the site with SLEEPER_MOCK=1). League members are real; every score is made up.
// Usage: node scripts/make-fixtures.mjs [lastScoredWeek] [playoffState]
//   playoffState: none | r1 | r2 | done   (how far the fake playoffs have gone)
import { writeFileSync, mkdirSync } from "node:fs";

const LEAGUE = "1387071076684533760";
const lastScored = Number(process.argv[2] ?? 13);
const playoffState = process.argv[3] ?? "none";
const dir = new URL("../fixtures/", import.meta.url);
mkdirSync(dir, { recursive: true });
const out = (name, data) => writeFileSync(new URL(name + ".json", dir), JSON.stringify(data, null, 1));

const users = [
  ["661780967983226880", "Ryley12", null, "8eb8f8bf999945d523f2c4033f70473e"],
  ["748363738486435840", "maxwelljh9", "Let a Naber Know", "0aa9aa4493382ef51ab9766d1a8abbf1"],
  ["1012900645189402624", "markwalkerr", "ahhhh almost almost", "8eb8f8bf999945d523f2c4033f70473e"],
  ["1110062935742881792", "chasedoll5", null, "8759961c24bf5e1e31d24ebdf6eda59d"],
  ["1110066103268642816", "ybrayyy", null, "b319fdf8b7b5b0359d3c78622ba4d70c"],
  ["1110068276564017152", "Jayrobbb", "Comeback Kids", "4f4090e5e9c3941414db40a871e3e909"],
  ["1122019337172361216", "relaxxtrob", "Last Chance U", "a565ce63416d7ff5bba22aaaab5e3444"],
  ["1128844381647126528", "Donovanco1130", "I’m Sorry Ms. Jaxon", "f0edbf4278f53f9425db175073df6584"],
  ["1158122855423422464", "Nelson7765", "Unpaid slaves🔫", "5e8b2b38bdaa4bc02ae69d4d6e9e481d"],
  ["1249547793186430976", "Spangss", "$50 For Charity", "7572250c2fb084c434fed0e82229e183"],
].map(([user_id, display_name, team_name, avatar]) => ({ user_id, display_name, avatar, metadata: { team_name } }));
const owners = { 1: "1122019337172361216", 2: "748363738486435840", 3: "1128844381647126528", 4: "1110068276564017152", 5: "1110062935742881792", 6: "1249547793186430976", 7: "1110066103268642816", 8: "661780967983226880", 9: "1012900645189402624", 10: "1158122855423422464" };

let seed = 42;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const strength = { 1: 128, 2: 131, 3: 142, 4: 126, 5: 139, 6: 125, 7: 148, 8: 118, 9: 117, 10: 128 };

function weekMatchups(week, pairs) {
  const rows = [];
  pairs.forEach(([a, b], i) => {
    for (const rid of [a, b]) {
      const points = Math.round((strength[rid] + (rand() - 0.5) * 60) * 100) / 100;
      const players = Array.from({ length: 14 }, (_, k) => `p${rid}_${k}`);
      const starters = players.slice(0, 9);
      const players_points = Object.fromEntries(players.map((p, k) => [p, k < 9 ? Math.round((points / 9) * 100) / 100 : Math.round(rand() * 15 * 100) / 100]));
      rows.push({ roster_id: rid, matchup_id: i + 1, points, starters, players, players_points });
    }
  });
  return rows;
}

// Round-robin schedule for 10 teams.
const ids = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const schedule = [];
for (let w = 0; w < 14; w++) {
  const rot = [ids[0], ...ids.slice(1).map((_, i) => ids[1 + ((i + w) % 9)])];
  schedule.push([0, 1, 2, 3, 4].map((i) => [rot[i], rot[9 - i]]));
}

const rec = Object.fromEntries(ids.map((i) => [i, { wins: 0, losses: 0, ties: 0, pf: 0, pa: 0, streak: "" }]));
for (let w = 1; w <= 14; w++) {
  const rows = w <= lastScored + 1 ? weekMatchups(w, schedule[w - 1]) : [];
  if (w === lastScored + 1) rows.forEach((r) => (r.points = Math.round(r.points * 0.4 * 100) / 100)); // in-progress week
  out(`league_${LEAGUE}_matchups_${w}`, rows);
  if (w > lastScored) continue;
  for (const [a, b] of schedule[w - 1]) {
    const pa = rows.find((r) => r.roster_id === a).points;
    const pb = rows.find((r) => r.roster_id === b).points;
    rec[a].pf += pa; rec[a].pa += pb; rec[b].pf += pb; rec[b].pa += pa;
    const [win, lose] = pa > pb ? [a, b] : [b, a];
    rec[win].wins++; rec[lose].losses++;
    rec[win].streak = rec[win].streak.endsWith("W") ? `${parseInt(rec[win].streak) + 1}W` : "1W";
    rec[lose].streak = rec[lose].streak.endsWith("L") ? `${parseInt(rec[lose].streak) + 1}L` : "1L";
  }
}
const rosters = ids.map((rid) => ({
  roster_id: rid,
  owner_id: owners[rid],
  settings: {
    wins: rec[rid].wins, losses: rec[rid].losses, ties: 0,
    fpts: Math.floor(rec[rid].pf), fpts_decimal: Math.round((rec[rid].pf % 1) * 100),
    fpts_against: Math.floor(rec[rid].pa), fpts_against_decimal: Math.round((rec[rid].pa % 1) * 100),
  },
  metadata: { streak: rec[rid].streak },
}));
out(`league_${LEAGUE}_rosters`, rosters);
out(`league_${LEAGUE}_users`, users);

const order = [...ids].sort((a, b) => rec[b].wins - rec[a].wins || rec[b].pf - rec[a].pf);
const [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10] = order;
const playoffWeek = { none: 0, r1: 1, r2: 2, done: 3 }[playoffState];
const leg = 14 + (playoffState === "none" ? 0 : playoffWeek + (playoffState === "done" ? 0 : 1));

// Winners bracket in Sleeper's shape (6 teams, 2 byes).
const wb = [
  { m: 1, r: 1, t1: s3, t2: s6, w: null, l: null },
  { m: 2, r: 1, t1: s4, t2: s5, w: null, l: null },
  { m: 3, r: 2, t1: s1, t2: null, t2_from: { w: 2 }, w: null, l: null },
  { m: 4, r: 2, t1: s2, t2: null, t2_from: { w: 1 }, w: null, l: null },
  { p: 5, m: 5, r: 2, t1: null, t2: null, t1_from: { l: 1 }, t2_from: { l: 2 }, w: null, l: null },
  { p: 1, m: 6, r: 3, t1: null, t2: null, t1_from: { w: 3 }, t2_from: { w: 4 }, w: null, l: null },
  { p: 3, m: 7, r: 3, t1: null, t2: null, t1_from: { l: 3 }, t2_from: { l: 4 }, w: null, l: null },
];
const lb = [
  { m: 1, r: 1, t1: s10, t2: s7, w: null, l: null },
  { m: 2, r: 1, t1: s9, t2: s8, w: null, l: null },
  { p: 1, m: 3, r: 2, t1: null, t2: null, t1_from: { w: 1 }, t2_from: { w: 2 }, w: null, l: null },
];
const decide = (g, week) => {
  const rows = weekMatchups(week, [[g.t1, g.t2]]);
  out(`league_${LEAGUE}_matchups_${week}`, rows);
  const [a, b] = rows;
  g.w = a.points > b.points ? a.roster_id : b.roster_id;
  g.l = g.w === a.roster_id ? b.roster_id : a.roster_id;
};
if (playoffWeek >= 1) {
  const all = [];
  for (const g of wb.filter((g) => g.r === 1)) { const r = weekMatchups(15, [[g.t1, g.t2]]); all.push(...r); const [a, b] = r; g.w = a.points > b.points ? a.roster_id : b.roster_id; g.l = g.w === a.roster_id ? b.roster_id : a.roster_id; }
  out(`league_${LEAGUE}_matchups_15`, all);
  wb[2].t2 = wb[1].w; wb[3].t2 = wb[0].w; wb[4].t1 = wb[0].l; wb[4].t2 = wb[1].l;
}
if (playoffWeek >= 2) {
  const all = [];
  for (const g of [wb[2], wb[3]]) { const r = weekMatchups(16, [[g.t1, g.t2]]); all.push(...r); const [a, b] = r; g.w = a.points > b.points ? a.roster_id : b.roster_id; g.l = g.w === a.roster_id ? b.roster_id : a.roster_id; }
  out(`league_${LEAGUE}_matchups_16`, all);
  wb[5].t1 = wb[2].w; wb[5].t2 = wb[3].w;
}
if (playoffWeek >= 3) decide(wb[5], 17);

out(`league_${LEAGUE}_winners_bracket`, wb);
out(`league_${LEAGUE}_losers_bracket`, lb);
out(`league_${LEAGUE}`, {
  league_id: LEAGUE, name: "Clip Farmers League", season: "2026", status: "in_season", total_rosters: 10,
  settings: { playoff_week_start: 15, playoff_teams: 6, leg, last_scored_leg: Math.min(lastScored, 14) + playoffWeek },
});
out(`state_nfl`, { week: leg, season: "2026", season_type: "regular" });
console.log("fixtures written", { lastScored, playoffState, seeds: order.slice(0, 6) });

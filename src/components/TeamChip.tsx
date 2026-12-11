/* eslint-disable @next/next/no-img-element */
export type ChipTeam = { teamName: string; manager: string; avatarUrl: string | null };

export function Avatar({ team, size = 28 }: { team?: ChipTeam | null; size?: number }) {
  if (team?.avatarUrl)
    return <img src={team.avatarUrl} alt="" width={size} height={size} className="shrink-0 rounded-full bg-panel2" style={{ width: size, height: size }} />;
  return (
    <span className="grid shrink-0 place-items-center rounded-full bg-panel2 text-xs font-bold text-muted" style={{ width: size, height: size }}>
      {team?.manager?.[0]?.toUpperCase() ?? "?"}
    </span>
  );
}

export function TeamChip({ team, sub = true, size = 28 }: { team?: ChipTeam | null; sub?: boolean; size?: number }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <Avatar team={team} size={size} />
      <span className="min-w-0 leading-tight">
        <span className="block truncate font-semibold">{team?.teamName ?? "TBD"}</span>
        {sub && team && team.teamName !== team.manager && <span className="block truncate text-xs text-muted">{team.manager}</span>}
      </span>
    </span>
  );
}

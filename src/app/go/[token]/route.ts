import { NextResponse, type NextRequest } from "next/server";
import { checkPin, startSession } from "@/lib/auth";
import { getLeagueData, managersFrom } from "@/lib/league";

// Personal one-tap login link: /go/<sleeper user id>-<8 character code>.
// The commissioner DMs each manager their own link from the admin page.
export async function GET(req: NextRequest, ctx: RouteContext<"/go/[token]">) {
  const { token } = await ctx.params;
  const m = /^(\d{1,25})-([A-Za-z0-9]{8})$/.exec(token);
  const fail = NextResponse.redirect(new URL("/login?link=bad", req.url), 303);
  if (!m) return fail;
  const [, userId, code] = m;
  const { teams } = await getLeagueData();
  if (!managersFrom(teams).some((x) => x.userId === userId)) return fail;
  const res = await checkPin(userId, code);
  if (!res.ok) return fail;
  await startSession(userId, res.version);
  return NextResponse.redirect(new URL("/?welcome=1", req.url), 303);
}

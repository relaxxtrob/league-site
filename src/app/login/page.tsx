import { getLeagueData, managersFrom } from "@/lib/league";
import { LoginForm } from "@/components/LoginForm";

export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, link } = await searchParams;
  const { teams } = await getLeagueData();
  return (
    <div className="mx-auto max-w-sm">
      <div className="card">
        <h1 className="mb-1 text-2xl font-black">Log in</h1>
        {link === "bad" && (
          <p className="mb-4 rounded-xl bg-bad/15 p-3 text-sm text-bad">That login link didn&apos;t work. It may be old (the commissioner made you a new one), or part of it got cut off when you copied it.</p>
        )}
        <p className="mb-4 text-sm text-muted">The easy way: tap the personal link the commissioner DMed you. Or pick your name and type the code from that message. Lost it? Ask for a new one.</p>
        <LoginForm managers={managersFrom(teams)} next={typeof next === "string" ? next : "/"} />
      </div>
    </div>
  );
}

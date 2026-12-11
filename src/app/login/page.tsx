import { getLeagueData, managersFrom } from "@/lib/league";
import { LoginForm } from "@/components/LoginForm";

export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  const { teams } = await getLeagueData();
  return (
    <div className="mx-auto max-w-sm">
      <div className="card">
        <h1 className="mb-1 text-2xl font-black">Log in</h1>
        <p className="mb-4 text-sm text-muted">Pick your name and enter the PIN the commissioner sent you. Lost it? Ask for a new one.</p>
        <LoginForm managers={managersFrom(teams)} next={typeof next === "string" ? next : "/"} />
      </div>
    </div>
  );
}

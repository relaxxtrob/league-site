import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { SITE_NAME } from "@/lib/config";
import { Nav } from "@/components/Nav";
import { currentUserId } from "@/lib/auth";
import { getLeagueData } from "@/lib/league";
import { logout } from "./actions";

export const metadata: Metadata = {
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description: "Playoff bracket challenge, awards and season stats for the league.",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#0b1220", width: "device-width", initialScale: 1 };

async function WhoAmI() {
  const uid = await currentUserId();
  if (!uid) return <Link href="/login" className="btn-ghost">Log in</Link>;
  const { teams } = await getLeagueData().catch(() => ({ teams: [] as { userId: string | null; manager: string }[] }));
  const me = teams.find((t) => t.userId === uid);
  return (
    <form action={logout} className="flex items-center gap-2 text-sm">
      <span className="hidden text-muted sm:inline">Hi, <b className="text-ink">{me?.manager ?? "manager"}</b></span>
      <button className="btn-ghost">Log out</button>
    </form>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <header className="sticky top-0 z-20 border-b border-line bg-field/90 backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
            <Link href="/" className="flex items-center gap-2 font-black tracking-tight">
              <span className="text-2xl">🏈</span>
              <span>{SITE_NAME}</span>
            </Link>
            <WhoAmI />
          </div>
          <Nav />
        </header>
        <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
        <footer className="mx-auto max-w-5xl px-4 pb-10 pt-4 text-xs text-muted">
          Scores and standings come straight from Sleeper. <Link href="/rules" className="underline">Rules</Link>
        </footer>
      </body>
    </html>
  );
}

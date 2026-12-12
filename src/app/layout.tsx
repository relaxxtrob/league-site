import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Inter, Oswald } from "next/font/google";
import "./globals.css";
import { SITE_NAME } from "@/lib/config";
import { Nav } from "@/components/Nav";
import { currentUserId } from "@/lib/auth";
import { getLeagueData } from "@/lib/league";
import { logout } from "./actions";

const oswald = Oswald({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-oswald" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description: "Playoff bracket challenge, awards and season stats for the league.",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#07090f", width: "device-width", initialScale: 1 };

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
    <html lang="en" className={`${oswald.variable} ${inter.variable}`}>
      <body className="min-h-screen antialiased">
        <header className="sticky top-0 z-20 border-b border-line bg-field/85 backdrop-blur-md">
          <div className="h-1 w-full bg-[linear-gradient(90deg,#e11d48,#f59e0b,#16a34a,#0891b2,#2563eb,#9333ea,#db2777)]" />
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
            <Link href="/" className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-accent text-xl shadow-[0_0_20px_-4px_rgb(255_196_0/0.8)]">🏈</span>
              <span className="display text-xl sm:text-2xl">{SITE_NAME}</span>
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

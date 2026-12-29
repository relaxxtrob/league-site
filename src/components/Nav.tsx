"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "🏆 Playoffs" },
  { href: "/tale-of-the-tape", label: "🏈 Tale of the Tape" },
  { href: "/managers", label: "Managers" },
  { href: "/standings", label: "Standings" },
  { href: "/best-games", label: "Best Games" },
  { href: "/stats", label: "Season stats" },
  { href: "/matchups", label: "Matchups" },
  { href: "/awards", label: "Awards" },
  { href: "/rules", label: "Rules" },
];

export function Nav() {
  const path = usePathname();
  return (
    <nav className="mx-auto max-w-5xl overflow-x-auto px-2">
      <ul className="flex gap-1 whitespace-nowrap pb-2">
        {TABS.map((t) => {
          const active = t.href === "/" ? path === "/" : path.startsWith(t.href);
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                className={`display block -skew-x-12 rounded-md px-3.5 py-1.5 text-[15px] transition ${
                  active ? "bg-accent text-black shadow-[0_4px_16px_-6px_rgb(255_196_0/0.8)]" : "text-muted hover:bg-panel2 hover:text-ink"
                }`}
              >
                <span className="inline-block skew-x-12">{t.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

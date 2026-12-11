"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "🏆 Playoffs" },
  { href: "/standings", label: "Standings" },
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
                className={`block rounded-full px-3 py-1.5 text-sm font-medium transition ${
                  active ? "bg-accent text-black" : "text-muted hover:bg-panel2 hover:text-ink"
                }`}
              >
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

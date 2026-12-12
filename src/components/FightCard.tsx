"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import { announce, bigHit, duck, whoosh } from "@/lib/sfx";

export type Fighter = {
  teamName: string;
  manager: string;
  avatarUrl: string | null;
  color: string;
  seed?: number;
  record: string;
  nickname?: string;
  tagline?: string;
  bio?: string;
  traits?: string[];
  quote?: string;
  tape: { label: string; value: string; edge?: boolean }[];
};

/** What the announcer calls each fighter: nickname if they have one, else the manager name without digits. */
const callName = (f: Fighter) => (f.nickname ?? f.manager).replace(/[0-9_]+/g, " ").trim() || f.teamName;

function Portrait({ f, side }: { f: Fighter; side: "l" | "r" }) {
  const shape = side === "l" ? "polygon(0 0,100% 0,86% 100%,0 100%)" : "polygon(14% 0,100% 0,100% 100%,0 100%)";
  return (
    <div className="relative h-full w-full" style={{ clipPath: shape }}>
      {f.avatarUrl ? (
        <img src={f.avatarUrl} alt="" className="h-full w-full object-cover" />
      ) : (
        <div className="display grid h-full w-full place-items-center text-[7rem] text-white/90" style={{ background: f.color }}>{f.manager[0]?.toUpperCase()}</div>
      )}
      <div className="absolute inset-0" style={{ background: `linear-gradient(${side === "l" ? "200deg" : "160deg"}, transparent 40%, ${f.color}cc)` }} />
    </div>
  );
}

function Plate({ f, side }: { f: Fighter; side: "l" | "r" }) {
  return (
    <div className={`flex flex-col ${side === "l" ? "items-start" : "items-end text-right"}`}>
      <div className="display -skew-x-12 bg-white px-2 text-[11px] tracking-[0.25em] text-black">{f.seed ? `SEED ${f.seed}` : f.record}</div>
      <div className={`display mt-1 max-w-full -skew-x-12 truncate leading-none text-white ${f.manager.length > 9 ? "text-2xl sm:text-5xl" : "text-4xl sm:text-6xl"}`} style={{ textShadow: `3px 3px 0 #000, 0 0 24px ${f.color}` }}>{f.manager}</div>
      <div className="display mt-1 max-w-full -skew-x-12 truncate text-sm text-white/80 sm:max-w-xs sm:text-base">{f.nickname ? `“${f.nickname}”` : f.teamName}</div>
    </div>
  );
}

/**
 * Plays once when the card scrolls into view, in the style of a fighting-game versus screen:
 * the two sides slam in on a diagonal split, portraits and name plates fly in, VS crashes down,
 * then the halves split apart to reveal the card.
 */
function Intro({ a, b, run }: { a: Fighter; b: Fighter; run: boolean }) {
  const speed = (c: string) => `repeating-linear-gradient(100deg, transparent 0 22px, ${c}22 22px 24px), linear-gradient(135deg, ${c} 0%, #05060a 85%)`;
  return (
    <div className={`vs absolute inset-0 z-20 overflow-hidden ${run ? "vs-run" : ""}`} aria-hidden>
      <div className="vs-bg absolute inset-0 bg-[#05060a]" />
      <div className="absolute inset-x-0 top-0 h-[24rem] sm:h-[26rem]">
        <div className="vs-left absolute inset-0">
          <div className="absolute inset-y-0 left-0 w-[60%]" style={{ clipPath: "polygon(0 0,100% 0,78% 100%,0 100%)" }}>
            <div className="vs-lines absolute inset-0" style={{ background: speed(a.color) }} />
            <div className="vs-portrait-l absolute left-[4%] top-[7%] h-[56%] w-[70%] sm:w-[56%]"><Portrait f={a} side="l" /></div>
          </div>
          <div className="vs-plate-l absolute bottom-[22%] left-[4%] max-w-[52%] sm:bottom-[8%]"><Plate f={a} side="l" /></div>
        </div>
        <div className="vs-right absolute inset-0">
          <div className="absolute inset-y-0 right-0 w-[60%]" style={{ clipPath: "polygon(22% 0,100% 0,100% 100%,0 100%)" }}>
            <div className="vs-lines absolute inset-0" style={{ background: speed(b.color).replace("135deg", "225deg") }} />
            <div className="vs-portrait-r absolute right-[4%] top-[7%] h-[56%] w-[70%] sm:w-[56%]"><Portrait f={b} side="r" /></div>
          </div>
          <div className="vs-plate-r absolute bottom-[6%] right-[4%] max-w-[52%] sm:bottom-[8%]"><Plate f={b} side="r" /></div>
        </div>
        <div className="vs-seam absolute left-1/2 top-[-10%] h-[120%] w-2 -translate-x-1/2 rotate-[12deg] bg-white" style={{ boxShadow: "0 0 30px 8px #fff, 0 0 60px 20px rgb(255 196 0 / .6)" }} />
        <div className="vs-flash absolute inset-0 bg-white" />
        <div className="vs-shock absolute left-1/2 top-[44%] h-32 w-32 rounded-full border-[6px] border-white" />
        <div className="vs-letters display absolute left-1/2 top-[44%] text-[7rem] leading-none sm:text-[10rem]">
          <span className="vs-text">VS</span>
        </div>
      </div>
    </div>
  );
}

function Corner({ f, side, show }: { f: Fighter; side: "left" | "right"; show: boolean }) {
  return (
    <div
      className={`relative flex flex-col items-center text-center transition-all duration-700 ease-out ${
        show ? "translate-x-0 opacity-100" : side === "left" ? "-translate-x-24 opacity-0" : "translate-x-24 opacity-0"
      }`}>
      <div className="relative">
        <div className="absolute inset-0 rounded-full blur-xl" style={{ background: f.color, opacity: 0.55 }} />
        {f.avatarUrl ? (
          <img src={f.avatarUrl} alt="" className="relative h-20 w-20 rounded-full object-cover sm:h-28 sm:w-28" style={{ boxShadow: `0 0 0 4px ${f.color}` }} />
        ) : (
          <div className="display relative grid h-20 w-20 place-items-center rounded-full text-4xl text-white sm:h-28 sm:w-28" style={{ background: f.color, boxShadow: `0 0 0 4px ${f.color}` }}>
            {f.manager[0]?.toUpperCase()}
          </div>
        )}
        {f.seed && <span className="display absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full bg-field text-lg ring-2" style={{ ["--tw-ring-color" as string]: f.color }}>{f.seed}</span>}
      </div>
      {f.nickname && <div className="display mt-3 text-xs tracking-[0.2em]" style={{ color: f.color }}>&ldquo;{f.nickname}&rdquo;</div>}
      <div className="display mt-1 text-xl leading-tight sm:text-2xl">{f.teamName}</div>
      <div className="text-xs text-muted">{f.manager} · {f.record}</div>
    </div>
  );
}

export function FightCard({ a, b, label, headline, story, live, quiet }: { a: Fighter; b: Fighter; label: string; headline: string; story: string; live?: string; quiet?: boolean }) {
  const stage = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(false); // intro playing
  const [show, setShow] = useState(false); // card content revealed
  const [introDone, setIntroDone] = useState(!!quiet);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShow(true);
      setIntroDone(true);
      return;
    }
    const timers: number[] = [];
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        if (quiet) {
          setShow(true);
          setIntroDone(true);
          return;
        }
        setRun(true);
        duck(3);
        whoosh(0, 0.22);
        whoosh(0.42, 0.14);
        bigHit(0.72);
        whoosh(1.95, 0.18);
        announce(`${callName(a)}... versus... ${callName(b)}!`, 0.15);
        timers.push(window.setTimeout(() => setShow(true), 2000));
        timers.push(window.setTimeout(() => setIntroDone(true), 2450));
      },
      { threshold: 0.85 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      timers.forEach(clearTimeout);
    };
  }, [quiet]);

  return (
    <article className="relative overflow-hidden rounded-3xl border border-line bg-panel">
      <div ref={stage} className="pointer-events-none absolute inset-x-0 top-0 h-[24rem] sm:h-[26rem]" />
      {!introDone && <Intro a={a} b={b} run={run} />}
      {/* Each fighter's color floods in from their corner. */}
      <div className="pointer-events-none absolute inset-0" style={{ background: `linear-gradient(100deg, ${a.color}33 0%, transparent 45%, transparent 55%, ${b.color}33 100%)` }} />
      <div className="stripes pointer-events-none absolute inset-0 opacity-60" />

      <div className="relative flex items-center justify-between px-4 pt-4 text-[11px] uppercase tracking-widest text-muted sm:px-6">
        <span className="display text-sm text-accent">{label}</span>
      </div>

      <div className="relative grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-6 sm:px-6">
        <Corner f={a} side="left" show={show} />
        <div className={`display text-5xl text-accent transition-all delay-500 duration-300 sm:text-7xl ${show ? "scale-100 opacity-100" : "scale-[2.5] opacity-0"}`} style={{ textShadow: "0 0 24px rgb(255 196 0 / 0.6)" }}>
          VS
        </div>
        <Corner f={b} side="right" show={show} />
      </div>
      {live && <div className="relative -mt-2 mb-3 text-center"><span className="display rounded-full bg-accent2/15 px-3 py-1 text-sm text-accent2">{live}</span></div>}

      {/* Tale of the tape */}
      <div className={`relative mx-3 rounded-2xl border border-line bg-field/70 p-3 transition-opacity delay-700 duration-500 sm:mx-6 ${show ? "opacity-100" : "opacity-0"}`}>
        <div className="display mb-2 text-center text-sm tracking-[0.25em] text-muted">Tale of the tape</div>
        <div className="space-y-1">
          {a.tape.map((row, i) => {
            const r2 = b.tape[i];
            return (
              <div key={row.label} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-sm">
                <span className={`num text-right ${row.edge ? "font-bold text-ink" : "text-muted"}`}>{row.edge && <span style={{ color: a.color }}>◀ </span>}{row.value}</span>
                <span className="w-28 text-center text-[11px] uppercase tracking-wide text-muted sm:w-36">{row.label}</span>
                <span className={`num ${r2?.edge ? "font-bold text-ink" : "text-muted"}`}>{r2?.value}{r2?.edge && <span style={{ color: b.color }}> ▶</span>}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="relative space-y-4 p-4 sm:p-6">
        <div>
          <h3 className="display text-2xl sm:text-3xl">{headline}</h3>
          <p className="mt-2 leading-relaxed text-ink/85">{story}</p>
        </div>
        {(a.bio || b.bio) && (
          <div className="grid gap-3 sm:grid-cols-2">
            {[a, b].map((f) => (
              <div key={f.manager} className="rounded-xl border-l-4 bg-panel2/60 p-3" style={{ borderColor: f.color }}>
                <div className="display text-lg">{f.manager}{f.tagline && <span className="ml-2 text-xs normal-case tracking-normal text-muted">{f.tagline}</span>}</div>
                {f.bio && <p className="mt-1 text-sm text-ink/80">{f.bio}</p>}
                {f.quote && <p className="mt-2 text-sm italic text-muted">&ldquo;{f.quote}&rdquo;</p>}
                {!!f.traits?.length && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {f.traits.map((t) => <span key={t} className="rounded-full bg-field px-2 py-0.5 text-xs text-muted">{t}</span>)}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

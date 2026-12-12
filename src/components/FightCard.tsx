"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";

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

/** A boxer silhouette in the team's color. Faces right; mirrored for the right corner. */
function Boxer({ color, flip }: { color: string; flip?: boolean }) {
  return (
    <svg viewBox="0 0 200 200" className="h-full w-full" style={{ transform: flip ? "scaleX(-1)" : undefined, filter: `drop-shadow(0 0 18px ${color})` }} aria-hidden>
      <g stroke={color} strokeWidth="20" strokeLinecap="round" fill="none">
        <line x1="62" y1="148" x2="40" y2="196" />
        <line x1="86" y1="148" x2="112" y2="196" />
        <line x1="92" y1="86" x2="150" y2="80" />
        <line x1="60" y1="88" x2="84" y2="62" />
      </g>
      <path d="M48 72 Q75 62 102 72 L96 150 L54 150 Z" fill={color} />
      <circle cx="72" cy="42" r="22" fill={color} />
      <circle cx="166" cy="78" r="22" fill="#fff" stroke={color} strokeWidth="6" />
      <circle cx="92" cy="54" r="16" fill="#fff" stroke={color} strokeWidth="6" />
    </svg>
  );
}

/** Plays once when the card scrolls into view: boxers charge in, collide, VS stamps, then the card is revealed. */
function Intro({ a, b, run }: { a: Fighter; b: Fighter; run: boolean }) {
  return (
    <div className={`intro absolute inset-0 z-20 overflow-hidden bg-[#05060a] ${run ? "intro-run" : ""}`} aria-hidden>
      <div className="absolute inset-y-0 left-0 w-1/2" style={{ background: `linear-gradient(90deg, ${a.color}55, transparent)` }} />
      <div className="absolute inset-y-0 right-0 w-1/2" style={{ background: `linear-gradient(270deg, ${b.color}55, transparent)` }} />
      <div className="stripes absolute inset-0" />
      <div className="absolute inset-x-0 top-0 h-[24rem] sm:h-[26rem]">
      <div className="intro-boxer-l absolute bottom-[14%] left-[2%] h-[64%] max-h-72 w-[48%] sm:left-[6%] sm:w-[42%]"><Boxer color={a.color} /></div>
      <div className="intro-boxer-r absolute bottom-[14%] right-[2%] h-[64%] max-h-72 w-[48%] sm:right-[6%] sm:w-[42%]"><Boxer color={b.color} flip /></div>
      <div className="intro-flash absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" />
      <div className="intro-ring absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-accent" />
      <div className="intro-vs display absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-8xl text-accent sm:text-9xl" style={{ textShadow: "0 0 30px rgb(255 196 0 / 0.9)" }}>VS</div>
      <div className="intro-names display absolute inset-x-0 bottom-4 flex justify-between px-6 text-lg sm:text-2xl">
        <span style={{ color: a.color }}>{a.manager}</span>
        <span style={{ color: b.color }}>{b.manager}</span>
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

export function FightCard({ a, b, label, headline, story, live }: { a: Fighter; b: Fighter; label: string; headline: string; story: string; live?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(false); // intro playing
  const [show, setShow] = useState(false); // card content revealed
  const [introDone, setIntroDone] = useState(false);
  useEffect(() => {
    const el = ref.current;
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
        setRun(true);
        timers.push(window.setTimeout(() => setShow(true), 1700));
        timers.push(window.setTimeout(() => setIntroDone(true), 2200));
      },
      { rootMargin: "0px 0px -40% 0px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      timers.forEach(clearTimeout);
    };
  }, []);

  return (
    <article ref={ref} className="relative overflow-hidden rounded-3xl border border-line bg-panel">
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

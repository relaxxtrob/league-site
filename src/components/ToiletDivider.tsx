"use client";
import { useEffect, useRef, useState } from "react";
import { flush } from "@/lib/sfx";

/** The scene change from the main event to the Toilet Bowl: the bowl drops in and flushes. */
export function ToiletDivider({ weeks }: { weeks: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setRun(true);
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        setRun(true);
        flush(0.55);
      },
      { rootMargin: "0px 0px -30% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <section ref={ref} className={`flush relative mt-14 overflow-hidden rounded-3xl border border-[#3a5a4a] bg-[linear-gradient(180deg,#0c1512,#0a0f0d)] px-5 py-10 text-center sm:py-14 ${run ? "flush-run" : ""}`}>
      <div className="flush-swirl pointer-events-none absolute left-1/2 top-[38%] h-64 w-64 rounded-full" style={{ background: "conic-gradient(from 0deg, #4fc3f700, #4fc3f799, #4fc3f700 30%, #81d4fa88, #4fc3f700 60%, #4fc3f799, #4fc3f700)" }} />
      <div className="flush-bowl relative inline-block text-8xl sm:text-9xl">🚽</div>
      <div className="flush-text relative">
        <p className="display mt-4 text-sm tracking-[0.3em] text-[#8fd3b6]">Meanwhile, at the bottom of the league · {weeks}</p>
        <h2 className="display mt-1 text-4xl sm:text-6xl">The Toilet Bowl</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted">No belts, no prize money, no dignity. Just the four teams that missed the playoffs, fighting to not be the worst.</p>
      </div>
    </section>
  );
}

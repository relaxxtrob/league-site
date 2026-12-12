"use client";
import { useEffect, useState } from "react";
import { impact, setSound, soundOn, unlockAudio } from "@/lib/sfx";

export function SoundToggle() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    setOn(soundOn());
    unlockAudio();
  }, []);
  return (
    <button
      type="button"
      onClick={() => {
        const next = !on;
        setSound(next);
        setOn(next);
        if (next) setTimeout(() => impact(0, 0.5), 60);
      }}
      className={`display rounded-full border px-3 py-1.5 text-sm transition ${on ? "border-accent bg-accent/15 text-accent" : "border-line text-muted hover:text-ink"}`}
      aria-pressed={on}>
      {on ? "🔊 Sound on" : "🔇 Sound off"}
    </button>
  );
}

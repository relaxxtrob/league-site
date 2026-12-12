"use client";
import { useEffect, useState } from "react";
import { impact, setSound, soundOn, unlockAudio } from "@/lib/sfx";

/** Sound effects on/off for the Tale of the Tape intros. */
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
      {on ? "🔊 Hit sounds on" : "🔇 Hit sounds off"}
    </button>
  );
}

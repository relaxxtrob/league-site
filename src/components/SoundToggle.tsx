"use client";
import { useEffect, useState } from "react";
import { enableMusic, impact, setSound, soundOn, stopMusic, unlockAudio } from "@/lib/sfx";

/** Sound on/off for Tale of the Tape. On = background battle music, intro hits and the announcer. */
export function SoundToggle() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    setOn(soundOn());
    unlockAudio();
    enableMusic(true);
    const vis = () => (document.hidden ? stopMusic() : enableMusic(true));
    document.addEventListener("visibilitychange", vis);
    return () => {
      document.removeEventListener("visibilitychange", vis);
      enableMusic(false);
    };
  }, []);
  return (
    <button
      type="button"
      onClick={() => {
        const next = !on;
        setSound(next);
        setOn(next);
        if (next) {
          setTimeout(() => impact(0, 0.5), 60);
          enableMusic(true);
        } else {
          stopMusic();
          if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
        }
      }}
      className={`display rounded-full border px-3 py-1.5 text-sm transition ${on ? "border-accent bg-accent/15 text-accent" : "border-line text-muted hover:text-ink"}`}
      aria-pressed={on}>
      {on ? "🔊 Sound on · music playing" : "🔇 Sound off · tap for music + announcer"}
    </button>
  );
}

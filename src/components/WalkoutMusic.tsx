"use client";
import { useEffect, useRef, useState } from "react";

const VOLUME = 18; // out of 100: quiet background level

/**
 * Background walkout music: the YouTube track Trajan picked, in a small player pinned to the corner.
 * It starts muted on load (browsers allow that), then unmutes at a low volume on the visitor's first tap or key press.
 * The player stays visible, as YouTube requires for embeds.
 */
export function WalkoutMusic({ videoId }: { videoId: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [muted, setMuted] = useState(false);
  const [started, setStarted] = useState(false);

  const cmd = (func: string, args: unknown[] = []) =>
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args }), "https://www.youtube-nocookie.com");

  useEffect(() => {
    if (localStorage.getItem("tott-music") === "off") setMuted(true);
  }, []);

  useEffect(() => {
    if (muted) return;
    const go = () => {
      cmd("playVideo");
      cmd("setVolume", [VOLUME]);
      cmd("unMute");
      setStarted(true);
    };
    const evs = ["pointerdown", "keydown", "touchstart"] as const;
    evs.forEach((e) => window.addEventListener(e, go, { once: true, passive: true }));
    return () => evs.forEach((e) => window.removeEventListener(e, go));
  }, [muted]);

  const toggle = () => {
    const next = !muted;
    setMuted(next);
    localStorage.setItem("tott-music", next ? "off" : "on");
    if (next) cmd("mute");
    else {
      cmd("playVideo");
      cmd("setVolume", [VOLUME]);
      cmd("unMute");
    }
  };

  return (
    <div className="fixed bottom-3 right-3 z-40 w-[200px] overflow-hidden rounded-xl border border-accent/50 bg-field/95 shadow-2xl shadow-black/60">
      <div className="flex items-center justify-between px-2 py-1">
        <span className="display text-[11px] tracking-widest text-accent">🎵 {started && !muted ? "Now playing" : "Walkout music"}</span>
        <button type="button" onClick={toggle} className="display rounded px-1.5 text-xs text-muted hover:text-ink" aria-label={muted ? "Turn music on" : "Turn music off"}>
          {muted ? "🔇 Off" : "🔊 On"}
        </button>
      </div>
      <iframe
        ref={frame}
        className="aspect-video w-full"
        src={`https://www.youtube-nocookie.com/embed/${videoId}?enablejsapi=1&autoplay=1&mute=1&loop=1&playlist=${videoId}&controls=1&rel=0&playsinline=1`}
        title="Walkout music"
        allow="autoplay; encrypted-media"
        referrerPolicy="strict-origin-when-cross-origin"
        onLoad={() => {
          cmd("setVolume", [VOLUME]);
          // Arrived by clicking a tab on this site? Then the browser already counts a tap, so start right away.
          const ua = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
          if (ua?.hasBeenActive && localStorage.getItem("tott-music") !== "off") {
            for (const ms of [300, 1000, 2000]) setTimeout(() => { cmd("playVideo"); cmd("setVolume", [VOLUME]); cmd("unMute"); setStarted(true); }, ms);
          }
        }}
      />
      {!started && !muted && <div className="px-2 py-1 text-[10px] text-muted">Starts on your first tap or click</div>}
    </div>
  );
}

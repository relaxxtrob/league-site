/** The walkout track: the YouTube video Trajan picked, in YouTube's own embedded player. Tap play; it keeps going while you scroll. */
export function WalkoutMusic({ videoId }: { videoId: string }) {
  return (
    <div className="w-full max-w-sm rounded-2xl border border-accent/40 bg-field/80 p-2">
      <div className="display mb-1.5 px-1 text-sm tracking-widest text-accent">🎵 Walkout music · tap play, then scroll</div>
      <div className="aspect-video overflow-hidden rounded-xl">
        <iframe
          className="h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${videoId}?rel=0&loop=1&playlist=${videoId}`}
          title="Walkout music"
          allow="autoplay; encrypted-media; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
    </div>
  );
}

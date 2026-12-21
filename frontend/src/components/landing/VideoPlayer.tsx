import { useEffect, useRef, useState } from 'react';
import { WarningCircle } from '@phosphor-icons/react';

interface VideoPlayerProps {
  src: string;
  poster?: string;
  title: string;
  durationLabel?: string;
}

export function VideoPlayer({ src, poster, title }: VideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [inViewOnce, setInViewOnce] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInViewOnce(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;

        if (entry.isIntersecting) {
          setInViewOnce(true);
          const vid = videoRef.current;
          if (vid && !hasError) {
            vid.muted = true;
            void vid.play().catch(() => undefined);
          }
        } else {
          const vid = videoRef.current;
          if (vid && !vid.paused) {
            vid.pause();
          }
        }
      },
      { threshold: 0.35, rootMargin: '80px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasError]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!inViewOnce || !vid || hasError) return;
    vid.muted = true;
    void vid.play().catch(() => undefined);
  }, [inViewOnce, hasError]);

  return (
    <div
      ref={containerRef}
      data-cursor="card"
      className="relative overflow-hidden rounded-2xl border border-[var(--line-strong)] bg-[var(--surface)] shadow-[var(--shadow-elevated)]"
    >
      <div className="relative aspect-video w-full bg-[#0D131B]">
        <video
          ref={videoRef}
          src={inViewOnce ? src : undefined}
          poster={poster}
          preload="none"
          muted
          loop
          autoPlay
          playsInline
          aria-label={title}
          onWaiting={() => setIsBuffering(true)}
          onCanPlay={() => setIsBuffering(false)}
          onPlaying={() => setIsBuffering(false)}
          onError={() => {
            if (!inViewOnce) return;
            setHasError(true);
            setIsBuffering(false);
          }}
          className="h-full w-full object-cover pointer-events-none"
        />

        {isBuffering && !hasError && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#0D131B]/35 backdrop-blur-xs">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/25 border-t-[#62C9C2]" />
          </div>
        )}

        {hasError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#0D131B]/92 p-6 text-center">
            <WarningCircle size={28} className="text-amber-400" />
            <div className="text-sm font-semibold text-white">
              Video stream unavailable
            </div>
            <p className="max-w-xs text-xs text-slate-300">
              Configure the tutorial CDN URL or run the media sync script to stream this walkthrough.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

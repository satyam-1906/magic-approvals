import { useEffect, useRef, useState } from 'react';
import {
  ArrowsOut,
  Pause,
  Play,
  SpeakerHigh,
  SpeakerSlash,
  WarningCircle,
} from '@phosphor-icons/react';

interface VideoPlayerProps {
  src: string;
  poster?: string;
  title: string;
  durationLabel: string;
}

const SPEEDS = [1, 1.25, 1.5, 2] as const;

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function VideoPlayer({ src, poster, title, durationLabel }: VideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [hasStarted, setHasStarted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [speedIdx, setSpeedIdx] = useState(0);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.volume = volume;
    vid.muted = muted;
  }, [volume, muted]);

  const togglePlay = async () => {
    const vid = videoRef.current;
    if (!vid || hasError) return;

    if (!hasStarted) {
      setHasStarted(true);
      setIsBuffering(true);
    }

    if (vid.paused) {
      try {
        await vid.play();
        setIsPlaying(true);
      } catch {
        setHasError(true);
        setIsBuffering(false);
      }
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vid = videoRef.current;
    if (!vid || !duration) return;
    const next = Number(e.target.value);
    vid.currentTime = next;
    setCurrentTime(next);
  };

  const cycleSpeed = () => {
    const nextIdx = (speedIdx + 1) % SPEEDS.length;
    setSpeedIdx(nextIdx);
    if (videoRef.current) {
      videoRef.current.playbackRate = SPEEDS[nextIdx];
    }
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => undefined);
    } else {
      await el.requestFullscreen?.().catch(() => undefined);
    }
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      ref={containerRef}
      data-cursor="video"
      className="group relative overflow-hidden rounded-2xl border border-white/15 bg-[#0B0920] shadow-[0_24px_70px_rgba(8,7,25,0.65),inset_0_1px_0_rgba(255,255,255,0.12)]"
    >
      <div className="relative aspect-video w-full bg-[#080719]">
        <video
          ref={videoRef}
          src={hasStarted ? src : undefined}
          poster={poster}
          preload="none"
          playsInline
          aria-label={title}
          onClick={() => void togglePlay()}
          onLoadedMetadata={(e) => {
            setDuration(e.currentTarget.duration || 0);
            setIsBuffering(false);
          }}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onWaiting={() => setIsBuffering(true)}
          onCanPlay={() => setIsBuffering(false)}
          onEnded={() => setIsPlaying(false)}
          onError={() => {
            setHasError(true);
            setIsBuffering(false);
            setIsPlaying(false);
          }}
          className="h-full w-full object-cover cursor-pointer"
        />

        {/* Idle / Poster Overlay */}
        {!hasStarted && !hasError && (
          <button
            type="button"
            onClick={() => void togglePlay()}
            aria-label={`Play ${title}`}
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-t from-[#080719]/90 via-[#080719]/35 to-[#160B35]/40 p-6 text-center transition hover:bg-[#080719]/50"
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full border border-white/25 bg-[#8247FF]/90 text-white shadow-[0_0_36px_rgba(130,71,255,0.65)] transition-transform duration-200 group-hover:scale-105">
              <Play size={26} weight="fill" className="ml-0.5" />
            </span>
            <div className="space-y-1">
              <div className="text-sm font-semibold text-white">{title}</div>
              <div className="text-xs text-slate-300">
                Click to stream · {durationLabel}
              </div>
            </div>
          </button>
        )}

        {/* Buffering Spinner */}
        {isBuffering && !hasError && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#080719]/45 backdrop-blur-xs">
            <div className="h-9 w-9 animate-spin rounded-full border-2 border-white/20 border-t-[#28C5E8]" />
          </div>
        )}

        {/* Error Fallback */}
        {hasError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#080719]/95 p-6 text-center">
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

      {/* Accessible Controls Bar */}
      <div className="border-t border-white/10 bg-[#0E0B29]/90 px-3.5 py-2.5 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void togglePlay()}
            aria-label={isPlaying ? 'Pause video' : 'Play video'}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white transition hover:bg-[#8247FF]"
          >
            {isPlaying ? <Pause size={15} weight="fill" /> : <Play size={15} weight="fill" />}
          </button>

          <span className="w-10 shrink-0 text-[11px] font-medium tabular-nums text-slate-300">
            {formatSeconds(currentTime)}
          </span>

          <div className="relative flex flex-1 items-center">
            <input
              type="range"
              aria-label="Seek video progress"
              min={0}
              max={duration || 100}
              step={0.1}
              value={currentTime}
              onChange={handleSeek}
              disabled={!duration}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-[#28C5E8] disabled:cursor-default"
              style={{
                background: `linear-gradient(to right, #8247FF ${progressPct}%, rgba(255,255,255,0.16) ${progressPct}%)`,
              }}
            />
          </div>

          <span className="w-10 shrink-0 text-right text-[11px] font-medium tabular-nums text-slate-400">
            {duration > 0 ? formatSeconds(duration) : durationLabel}
          </span>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute video' : 'Mute video'}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            {muted || volume === 0 ? <SpeakerSlash size={15} /> : <SpeakerHigh size={15} />}
          </button>

          <input
            type="range"
            aria-label="Video volume"
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : volume}
            onChange={(e) => {
              const v = Number(e.target.value);
              setVolume(v);
              setMuted(v === 0);
            }}
            className="hidden sm:block h-1 w-14 cursor-pointer appearance-none rounded-full bg-white/20 accent-[#28C5E8]"
          />

          <button
            type="button"
            onClick={cycleSpeed}
            aria-label={`Playback speed ${SPEEDS[speedIdx]}x`}
            className="inline-flex h-7 items-center rounded-md border border-white/15 bg-white/5 px-2 text-[11px] font-semibold tabular-nums text-slate-200 transition hover:bg-white/10"
          >
            {SPEEDS[speedIdx]}x
          </button>

          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            aria-label="Toggle fullscreen"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <ArrowsOut size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import type { NeatConfig, NeatGradient } from '@firecms/neat';

type MirrorEntry = {
  target: HTMLCanvasElement;
  source: HTMLCanvasElement;
  cx: number;
  cy: number;
  zoom: number;
  fps: number;
  lastDraw: number;
  isMobile: boolean;
};

const mirrorRegistry = new Set<MirrorEntry>();
let sharedTickerRaf = 0;

function runSharedMirrorTicker(now: number) {
  if (mirrorRegistry.size === 0) {
    sharedTickerRaf = 0;
    return;
  }

  for (const entry of mirrorRegistry) {
    const interval = 1000 / entry.fps;
    if (now - entry.lastDraw < interval) continue;
    entry.lastDraw = now;

    const { target, source, cx, cy, zoom, isMobile } = entry;
    if (!source.width || !source.height) continue;

    const dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.round(target.clientWidth * dpr);
    const h = Math.round(target.clientHeight * dpr);
    if (!w || !h) continue;

    if (target.width !== w || target.height !== h) {
      target.width = w;
      target.height = h;
    }

    const ctx = target.getContext('2d');
    if (!ctx) continue;

    const aspect = w / h;
    let cropW = source.width;
    let cropH = source.width / aspect;
    if (cropH > source.height) {
      cropH = source.height;
      cropW = source.height * aspect;
    }
    cropW /= zoom;
    cropH /= zoom;

    const sx = Math.min(Math.max(cx * source.width - cropW / 2, 0), source.width - cropW);
    const sy = Math.min(Math.max(cy * source.height - cropH / 2, 0), source.height - cropH);

    try {
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(source, sx, sy, cropW, cropH, 0, 0, w, h);
    } catch {
      // Cross-context copy may fail transiently while WebGL context resets
    }
  }

  sharedTickerRaf = requestAnimationFrame(runSharedMirrorTicker);
}

function registerMirror(entry: MirrorEntry) {
  mirrorRegistry.add(entry);
  if (!sharedTickerRaf) {
    sharedTickerRaf = requestAnimationFrame(runSharedMirrorTicker);
  }
}

function unregisterMirror(entry: MirrorEntry) {
  mirrorRegistry.delete(entry);
  if (mirrorRegistry.size === 0 && sharedTickerRaf) {
    cancelAnimationFrame(sharedTickerRaf);
    sharedTickerRaf = 0;
  }
}

function supportsWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const testCanvas = document.createElement('canvas');
    return Boolean(
      testCanvas.getContext('webgl2') ||
        testCanvas.getContext('webgl') ||
        testCanvas.getContext('experimental-webgl')
    );
  } catch {
    return false;
  }
}

interface NeatBackgroundProps {
  buildConfig: (isMobile: boolean, licenseKey?: string) => Omit<NeatConfig, 'ref'>;
  eager?: boolean;
  className?: string;
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
  fallbackGradient?: string;
}

export function NeatBackground({
  buildConfig,
  eager = false,
  className = '',
  onCanvasReady,
  fallbackGradient = 'radial-gradient(ellipse 80% 70% at 25% 20%, rgba(130, 71, 255, 0.36), transparent 60%), radial-gradient(ellipse 70% 60% at 80% 75%, rgba(40, 197, 232, 0.24), transparent 58%), linear-gradient(160deg, #080719 0%, #160B35 52%, #080719 100%)',
}: NeatBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gradientRef = useRef<NeatGradient | null>(null);
  const [shouldInit, setShouldInit] = useState(eager);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    if (eager || shouldInit) return;
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShouldInit(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShouldInit(true);
          observer.disconnect();
        }
      },
      { rootMargin: '280px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [eager, shouldInit]);

  useEffect(() => {
    if (!shouldInit) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || !supportsWebGL()) {
      setWebglFailed(true);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    const isMobile = window.innerWidth < 768;
    const licenseKey = (import.meta.env.VITE_NEAT_LICENSE_KEY as string | undefined)?.trim();

    import('@firecms/neat')
      .then(({ NeatGradient: NeatGradientClass }) => {
        if (cancelled || !canvasRef.current) return;
        try {
          const instance = new NeatGradientClass({
            ref: canvasRef.current,
            ...buildConfig(isMobile, licenseKey),
          });
          gradientRef.current = instance;
          onCanvasReady?.(canvasRef.current);
        } catch {
          setWebglFailed(true);
        }
      })
      .catch(() => {
        if (!cancelled) setWebglFailed(true);
      });

    return () => {
      cancelled = true;
      onCanvasReady?.(null);
      if (gradientRef.current) {
        gradientRef.current.destroy();
        gradientRef.current = null;
      }
    };
  }, [shouldInit, buildConfig, onCanvasReady]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      style={{ background: fallbackGradient }}
    >
      {!webglFailed && (
        <canvas
          ref={canvasRef}
          className="h-full w-full block"
          style={{ width: '100%', height: '100%' }}
        />
      )}
    </div>
  );
}

interface NeatMirrorCanvasProps {
  sourceCanvas: HTMLCanvasElement | null;
  cx?: number;
  cy?: number;
  zoom?: number;
  fps?: number;
  className?: string;
  opacity?: number;
  blurPx?: number;
}

/**
 * Mirrors a cropped region from an existing WebGL NeatBackground canvas onto a
 * lightweight 2D canvas using a single shared requestAnimationFrame ticker,
 * avoiding extra WebGL contexts.
 */
export function NeatMirrorCanvas({
  sourceCanvas,
  cx = 0.5,
  cy = 0.5,
  zoom = 1.6,
  fps = 30,
  className = '',
  opacity = 0.45,
  blurPx = 28,
}: NeatMirrorCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const target = canvasRef.current;
    if (!target || !sourceCanvas) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const isMobile = window.innerWidth < 768;
    const entry: MirrorEntry = {
      target,
      source: sourceCanvas,
      cx,
      cy,
      zoom,
      fps: isMobile ? Math.min(fps, 20) : fps,
      lastDraw: 0,
      isMobile,
    };

    registerMirror(entry);
    return () => unregisterMirror(entry);
  }, [sourceCanvas, cx, cy, zoom, fps]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none block h-full w-full ${className}`}
      style={{
        opacity,
        filter: blurPx > 0 ? `blur(${blurPx}px)` : undefined,
      }}
    />
  );
}

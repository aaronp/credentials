import type { LiveArtwork } from '../../../../types.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import { resolveLiveArtworkSettings } from './live-artwork-defaults.js';
import { liveArtworkShader } from './live-artwork-shaders.js';
import { liveArtworkSnapshot } from './live-artwork-snapshot.js';
import { ShaderSurface } from './shader-surface.js';

type Props = {
  readonly kind: LiveArtwork;
  readonly options?: Readonly<Record<string, unknown>>;
  readonly variant?: 'card' | 'thumb';
};

function LiveArtworkFallback({ settings }: { readonly settings: ReturnType<typeof resolveLiveArtworkSettings> }) {
  const c0 = settings.colors[0]!;
  const c1 = settings.colors[1] ?? c0;
  const c2 = settings.colors.length >= 5 ? (settings.colors[4] ?? settings.colors[2]!) : (settings.colors[2] ?? c1);
  return (
    <div
      className="cc-art cc-art-live-thumb"
      style={{
        background: `linear-gradient(160deg, ${c0} 0%, ${c1} 45%, ${c2} 100%)`,
      }}
      aria-hidden="true"
    />
  );
}

/** Still frame of the shader (shared WebGL surface); gradient until it's ready or without WebGL. */
function ArtworkLiveThumb({ kind, options }: Omit<Props, 'variant'>) {
  const settings = useMemo(() => resolveLiveArtworkSettings(kind, options), [kind, options]);
  const [snapshot, setSnapshot] = useState<string | null>(null);
  const optionsKey = JSON.stringify(options ?? {}); // options is a fresh object each render
  // biome-ignore lint/correctness/useExhaustiveDependencies: keyed on optionsKey (value), not options (identity)
  useEffect(() => {
    let cancelled = false;
    void liveArtworkSnapshot(kind, options).then((url) => !cancelled && setSnapshot(url));
    return () => {
      cancelled = true;
    };
  }, [kind, optionsKey]);
  return snapshot ? (
    <img className="cc-art cc-art-live-thumb" src={snapshot} alt="" aria-hidden="true" style={{ objectFit: 'cover' }} />
  ) : (
    <LiveArtworkFallback settings={settings} />
  );
}

function ArtworkLiveCard({ kind, options }: Omit<Props, 'variant'>) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const surfaceRef = useRef<ShaderSurface | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const settings = useMemo(() => resolveLiveArtworkSettings(kind, options), [kind, options]);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  // Remount whenever kind changes — avoids stale programs and lost-context zombies.
  useEffect(() => {
    setWebglFailed(false);
    const canvas = canvasRef.current;
    if (!canvas) return;

    let surface: ShaderSurface | null = null;
    let cancelled = false;

    const tearDown = () => {
      surface?.destroy();
      surface = null;
      surfaceRef.current = null;
    };

    const onContextLost = (event: Event) => {
      event.preventDefault();
      tearDown();
      if (!cancelled) setWebglFailed(true);
    };

    const init = () => {
      if (cancelled) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) {
        requestAnimationFrame(init);
        return;
      }
      try {
        tearDown();
        surface = new ShaderSurface(canvas, liveArtworkShader(kind), settingsRef.current, {
          interactive: true,
          dprCap: 1.5,
        });
        if (!surface.ready) {
          tearDown();
          setWebglFailed(true);
          return;
        }
        surfaceRef.current = surface;
        setWebglFailed(false);
      } catch (error) {
        console.error('Live artwork WebGL init failed:', error);
        tearDown();
        setWebglFailed(true);
      }
    };

    canvas.addEventListener('webglcontextlost', onContextLost);
    requestAnimationFrame(init);

    return () => {
      cancelled = true;
      canvas.removeEventListener('webglcontextlost', onContextLost);
      tearDown();
    };
  }, [kind]);

  useEffect(() => {
    surfaceRef.current?.updateSettings(settings);
  }, [settings]);

  // key={kind} forces a fresh canvas — loseContext() on the prior surface can't reuse the same node.
  return (
    <>
      <canvas
        key={kind}
        ref={canvasRef}
        className="cc-art cc-art-live"
        style={webglFailed ? { visibility: 'hidden' } : undefined}
      />
      {webglFailed ? <LiveArtworkFallback settings={settings} /> : null}
    </>
  );
}

export function ArtworkLive({ kind, options, variant = 'card' }: Props) {
  if (variant === 'thumb') {
    return <ArtworkLiveThumb kind={kind} options={options} />;
  }
  return <ArtworkLiveCard kind={kind} options={options} />;
}

import type { LiveArtwork } from '../../../../types.js';
import { resolveLiveArtworkSettings } from './live-artwork-defaults.js';
import { liveArtworkShader } from './live-artwork-shaders.js';
import { ShaderSurface } from './shader-surface.js';

/**
 * Still images of live artworks for thumbnails. One hidden WebGL surface renders every snapshot, so a grid of
 * thumbs costs one context instead of one each (browsers cap live contexts at ~16).
 */

const SNAPSHOT_W = 320;
const SNAPSHOT_H = 200;
/** Simulated time before capture, so particle effects (leaves, fire…) have filled in. */
const WARMUP_MS = 2400;
const FRAME_MS = 1000 / 30;

let surface: ShaderSurface | null | undefined;
let queue: Promise<unknown> = Promise.resolve();
const cache = new Map<string, Promise<string | null>>();

function sharedSurface(kind: LiveArtwork): ShaderSurface | null {
  if (surface !== undefined) return surface;
  try {
    const canvas = document.createElement('canvas');
    Object.assign(canvas.style, {
      position: 'fixed',
      left: '-10000px',
      top: '0',
      width: `${SNAPSHOT_W}px`,
      height: `${SNAPSHOT_H}px`,
      pointerEvents: 'none',
    });
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    const created = new ShaderSurface(canvas, liveArtworkShader(kind), resolveLiveArtworkSettings(kind), {
      interactive: false,
      dprCap: 1,
    });
    created.setPaused(true); // rendered on demand only, never by the shared animation loop
    surface = created.ready ? created : null;
  } catch {
    surface = null; // no WebGL: callers fall back to the gradient
  }
  return surface;
}

function capture(kind: LiveArtwork, options: Readonly<Record<string, unknown>> | undefined): string | null {
  const s = sharedSurface(kind);
  if (!s || !s.setEffect(liveArtworkShader(kind))) return null;
  s.updateSettings(resolveLiveArtworkSettings(kind, options));
  s.resize();
  const now = performance.now() + WARMUP_MS;
  for (let t = 0; t <= WARMUP_MS; t += FRAME_MS) s.render(now - WARMUP_MS + t);
  // Copy in the same task as the last draw — the drawing buffer is not preserved past it.
  const out = document.createElement('canvas');
  out.width = s.canvas.width;
  out.height = s.canvas.height;
  const ctx = out.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(s.canvas, 0, 0);
  return out.toDataURL('image/jpeg', 0.85);
}

/** Data URL of a still frame of `kind` with `options`, or null when WebGL is unavailable. Cached. */
export function liveArtworkSnapshot(
  kind: LiveArtwork,
  options?: Readonly<Record<string, unknown>>,
): Promise<string | null> {
  const key = `${kind}:${JSON.stringify(options ?? {})}`;
  const hit = cache.get(key);
  if (hit) return hit;
  // One snapshot per frame, in order, so a full grid doesn't block the main thread at once.
  const next = queue.then(
    () =>
      new Promise<string | null>((resolve) =>
        requestAnimationFrame(() => {
          try {
            resolve(capture(kind, options));
          } catch {
            resolve(null);
          }
        }),
      ),
  );
  queue = next;
  cache.set(key, next);
  return next;
}

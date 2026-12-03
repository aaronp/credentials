import type { CredentialArtwork } from '../../types.js';

export const LIGHT_ARTWORKS = new Set<CredentialArtwork>(['parchment', 'cross']);

export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function fmtDateShort(iso: string | null | undefined): string {
  if (!iso) return 'NEVER';
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: '2-digit', year: '2-digit' }).replace(/\//g, '/');
}

/** Deterministic pseudo-random from a string seed — drives noise/star positions. */
export function seedRand(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

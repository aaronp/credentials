import type { CSSProperties } from 'react';
import { resolveOpts } from './effect-defaults.js';
import type { EffectVariantProps } from './effect-types.js';

const EYE_LAYOUTS: Record<number, readonly { x: number; y: number }[]> = {
  1: [{ x: 50, y: 56 }],
  2: [
    { x: 22, y: 56 },
    { x: 78, y: 56 },
  ],
  3: [
    { x: 18, y: 52 },
    { x: 50, y: 64 },
    { x: 82, y: 52 },
  ],
};

export function EffectFollow({ accent, opts }: EffectVariantProps) {
  const o = resolveOpts('follow', opts);
  const color = (o.color as string | null) || accent;
  const eyes = o.eyes as number;
  const layout = EYE_LAYOUTS[eyes] ?? EYE_LAYOUTS[2];
  return (
    <div
      className="fx fx-follow"
      aria-hidden="true"
      style={
        {
          '--fx-accent': color,
          opacity: o.opacity as number,
          '--fx-travel': `${String(o.travel)}px`,
        } as CSSProperties
      }
    >
      {layout.map((e, i) => (
        <div
          key={i}
          className="fx-eye"
          style={
            {
              left: `${e.x}%`,
              top: `${e.y}%`,
              '--ex': (e.x / 100).toFixed(3),
              '--ey': (e.y / 100).toFixed(3),
            } as CSSProperties
          }
        >
          <div className="fx-eye-ring" />
          <div className="fx-eye-iris">
            <div className="fx-eye-pupil" />
          </div>
        </div>
      ))}
      <div className="fx-follow-needle">
        <svg viewBox="0 0 24 24">
          <path
            d="M 12 4 L 18 18 L 12 14 L 6 18 Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
}

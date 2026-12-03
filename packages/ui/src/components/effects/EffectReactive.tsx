import type { CSSProperties } from 'react';
import { resolveOpts } from './effect-defaults.js';
import type { EffectVariantProps } from './effect-types.js';

export function EffectReactive({ accent, opts }: EffectVariantProps) {
  const o = resolveOpts('reactive', opts);
  const color = (o.color as string | null) || accent;
  return (
    <div
      className="fx fx-reactive"
      aria-hidden="true"
      style={
        {
          color,
          opacity: o.opacity as number,
          '--fx-hue-range': `${String(o.hueRange)}deg`,
        } as CSSProperties
      }
    >
      <svg viewBox="0 0 600 380" preserveAspectRatio="xMidYMid slice">
        <g transform="translate(300 190)">
          {[40, 78, 118, 160, 204, 252].map((r, i) => (
            <circle
              key={`r${i}`}
              r={r}
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              strokeOpacity={0.38 - i * 0.05}
            />
          ))}
          {Array.from({ length: 24 }).map((_, i) => (
            <line
              key={`l${i}`}
              x1="0"
              y1="-205"
              x2="0"
              y2="-258"
              stroke="currentColor"
              strokeWidth=".8"
              strokeOpacity=".45"
              transform={`rotate(${(i * 360) / 24})`}
            />
          ))}
          <circle r="8" fill="currentColor" fillOpacity=".5" />
        </g>
      </svg>
    </div>
  );
}

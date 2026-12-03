import type { CSSProperties } from 'react';
import { seedRand } from '../card/credential-card-utils.js';
import { resolveOpts } from './effect-defaults.js';
import type { EffectVariantProps } from './effect-types.js';

export function EffectFireworks({ accent, seed, opts }: EffectVariantProps) {
  const o = resolveOpts('fireworks', opts);
  const color = (o.color as string | null) || accent;
  const interval = o.interval as number;
  const bursts = o.bursts as number;
  const r = seedRand(`${seed}:fw${bursts}`);
  const origins = Array.from({ length: bursts }).map((_, i) => ({
    cx: 15 + r() * 70,
    cy: 12 + r() * 55,
    delay: (i / Math.max(1, bursts)) * interval + r() * 0.4,
    color: i % 2 ? '#fff5b8' : color,
  }));
  const N = 14;
  return (
    <div className="fx fx-fireworks" aria-hidden="true" style={{ opacity: o.opacity as number }}>
      {origins.map((g, i) => (
        <div key={i} className="fx-fw-origin" style={{ left: `${g.cx}%`, top: `${g.cy}%` }}>
          <div
            className="fx-fw-core"
            style={{ background: g.color, animation: `fxFwCore ${interval}s ${g.delay}s infinite` }}
          />
          {Array.from({ length: N }).map((_, j) => {
            const a = (j / N) * Math.PI * 2;
            return (
              <div
                key={j}
                className="fx-fw-particle"
                style={
                  {
                    background: g.color,
                    '--dx': `${Math.cos(a) * 68}px`,
                    '--dy': `${Math.sin(a) * 68}px`,
                    animation: `fxFwPart ${interval}s ${g.delay}s infinite`,
                  } as CSSProperties
                }
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

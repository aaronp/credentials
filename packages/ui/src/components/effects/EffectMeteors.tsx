import type { CSSProperties } from 'react';
import { seedRand } from '../card/credential-card-utils.js';
import { resolveOpts } from './effect-defaults.js';
import type { EffectVariantProps } from './effect-types.js';

export function EffectMeteors({ accent, seed, opts }: EffectVariantProps) {
  const o = resolveOpts('meteors', opts);
  const color = (o.color as string | null) || accent;
  const count = o.count as number;
  const interval = o.interval as number;
  const dur = o.dur as number;
  const r = seedRand(`${seed}:met${count}`);
  const meteors = Array.from({ length: count }).map(() => ({
    left: r() * 100,
    top: -10 - r() * 30,
    delay: r() * interval,
    dur: dur * (0.7 + r() * 0.6),
    len: 60 + r() * 90,
  }));
  return (
    <div
      className="fx fx-meteors"
      style={{ opacity: o.opacity as number, '--met': color } as CSSProperties}
      aria-hidden="true"
    >
      {meteors.map((m, i) => (
        <span
          key={i}
          className="fx-met"
          style={
            {
              left: `${m.left}%`,
              top: `${m.top}%`,
              '--len': `${m.len}px`,
              animationDelay: `${m.delay}s`,
              animationDuration: `${m.dur}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

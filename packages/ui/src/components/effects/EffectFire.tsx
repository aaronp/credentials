import type { CSSProperties } from 'react';
import { seedRand } from '../card/credential-card-utils.js';
import { resolveOpts } from './effect-defaults.js';
import type { EffectVariantProps } from './effect-types.js';

export function EffectFire({ accent, seed, opts }: EffectVariantProps) {
  const o = resolveOpts('fire', opts);
  const color = (o.color as string | null) || accent;
  const count = o.count as number;
  const speed = o.speed as number;
  const r = seedRand(`${seed}:fire${count}`);
  const flames = Array.from({ length: count }).map(() => ({
    x: r() * 100,
    delay: r() * speed,
    dur: speed * 0.8 + r() * (speed * 0.6),
    size: 0.7 + r() * 0.9,
  }));
  return (
    <div
      className="fx fx-fire"
      aria-hidden="true"
      style={{ '--fx-accent': color, opacity: o.opacity as number } as CSSProperties}
    >
      <div className="fx-fire-base" />
      {flames.map((f, i) => (
        <div
          key={i}
          className="fx-fire-flame"
          style={{
            left: `${f.x}%`,
            animationDelay: `${-f.delay}s`,
            animationDuration: `${f.dur}s`,
            transform: `scale(${f.size})`,
          }}
        />
      ))}
    </div>
  );
}

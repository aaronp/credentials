import type { CSSProperties } from 'react';
import { seedRand } from '../card/credential-card-utils.js';
import { resolveOpts } from './effect-defaults.js';
import type { EffectVariantProps } from './effect-types.js';

export function EffectWizard({ accent, seed, opts }: EffectVariantProps) {
  const o = resolveOpts('wizard', opts);
  const color = (o.color as string | null) || accent;
  const sparkles = o.sparkles as number;
  const r = seedRand(`${seed}:wiz${sparkles}`);
  const sparks = Array.from({ length: sparkles }).map(() => ({
    x: r() * 100,
    y: r() * 100,
    delay: r() * 3,
    size: 4 + r() * 6,
  }));
  return (
    <div
      className="fx fx-wizard"
      aria-hidden="true"
      style={
        {
          color,
          opacity: o.opacity as number,
          '--fx-rotation': `${String(o.speed)}s`,
        } as CSSProperties
      }
    >
      <svg viewBox="0 0 600 380" preserveAspectRatio="xMidYMid slice">
        <g transform="translate(300 190)" className="fx-wiz-sigil">
          <circle r="130" fill="none" stroke="currentColor" strokeWidth="1" strokeOpacity=".5" />
          <circle r="106" fill="none" stroke="currentColor" strokeWidth=".7" strokeOpacity=".5" strokeDasharray="3 6" />
          <circle r="70" fill="none" stroke="currentColor" strokeWidth="1" strokeOpacity=".4" />
          <g strokeOpacity=".55">
            <polygon points="0,-90 78,45 -78,45" fill="none" stroke="currentColor" strokeWidth="1" />
            <polygon points="0,90 78,-45 -78,-45" fill="none" stroke="currentColor" strokeWidth="1" />
          </g>
          {Array.from({ length: 12 }).map((_, i) => (
            <line
              key={i}
              x1="0"
              y1="-130"
              x2="0"
              y2="-118"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeOpacity=".55"
              transform={`rotate(${i * 30})`}
            />
          ))}
          <circle r="6" fill="currentColor" fillOpacity=".7" />
        </g>
        <g transform="translate(300 190)" className="fx-wiz-glyphs">
          {Array.from({ length: 8 }).map((_, i) => {
            const a = (i / 8) * Math.PI * 2;
            const x = Math.cos(a) * 50;
            const y = Math.sin(a) * 50;
            return (
              <g key={i} transform={`translate(${x} ${y})`}>
                <circle r="3" fill="currentColor" fillOpacity=".6" />
              </g>
            );
          })}
        </g>
      </svg>
      {sparks.map((s, i) => (
        <span
          key={i}
          className="fx-wiz-spark"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: `${s.size}px`,
            height: `${s.size}px`,
            color,
            animationDelay: `${-s.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

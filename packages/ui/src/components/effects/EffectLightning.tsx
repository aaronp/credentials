import { seedRand } from '../card/credential-card-utils.js';
import { resolveOpts } from './effect-defaults.js';
import type { EffectVariantProps } from './effect-types.js';

export function EffectLightning({ seed, opts }: EffectVariantProps) {
  const o = resolveOpts('lightning', opts);
  const color = (o.color as string | null) || '#c8d8ff';
  const interval = o.interval as number;
  const bolts = o.bolts as number;
  const r = seedRand(`${seed}:bolt${bolts}`);
  const paths = Array.from({ length: bolts }).map((_, i) => {
    const x0 = 60 + r() * 480;
    let x = x0;
    let y = -20;
    const pts: [number, number][] = [[x, y]];
    while (y < 400) {
      const dx = (r() - 0.5) * 80;
      const dy = 28 + r() * 38;
      x += dx;
      y += dy;
      pts.push([x, y]);
    }
    return {
      d: `M ${pts.map((p) => p.join(' ')).join(' L ')}`,
      delay: (i / Math.max(1, bolts)) * interval + r() * 0.3,
    };
  });
  return (
    <div className="fx fx-lightning" aria-hidden="true" style={{ opacity: o.opacity as number }}>
      <svg viewBox="0 0 600 380" preserveAspectRatio="xMidYMid slice">
        {paths.map((b, i) => (
          <g key={i} className="fx-bolt" style={{ animation: `fxBolt ${interval}s ${b.delay}s infinite` }}>
            <path
              d={b.d}
              fill="none"
              stroke={color}
              strokeWidth="6"
              strokeOpacity=".22"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d={b.d} fill="none" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        ))}
        <rect
          width="600"
          height="380"
          fill={color}
          className="fx-bolt-flash"
          style={{ animation: `fxBoltFlash ${interval}s ${0.6}s infinite` }}
        />
      </svg>
    </div>
  );
}

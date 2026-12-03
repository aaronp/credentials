import { resolveOpts } from './effect-defaults.js';
import type { EffectVariantProps } from './effect-types.js';

export function EffectBorderBeam({ accent, seed, opts }: EffectVariantProps) {
  const o = resolveOpts('borderbeam', opts);
  const color = (o.color as string | null) || accent;
  const speed = o.speed as number;
  const length = o.length as number;
  const thickness = o.thickness as number;
  return (
    <div className="fx fx-beam" style={{ opacity: o.opacity as number }} aria-hidden="true">
      <svg className="fx-beam-svg" viewBox="0 0 600 380" preserveAspectRatio="none">
        <defs>
          <linearGradient id={`beam-${seed}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={color} stopOpacity="0" />
            <stop offset="50%" stopColor={color} stopOpacity="1" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect
          x="6"
          y="6"
          width="588"
          height="368"
          rx="20"
          fill="none"
          stroke={color}
          strokeOpacity=".14"
          strokeWidth="1"
        />
        <rect
          x="6"
          y="6"
          width="588"
          height="368"
          rx="20"
          fill="none"
          stroke={`url(#beam-${seed})`}
          strokeWidth={thickness}
          strokeLinecap="round"
          pathLength="100"
          strokeDasharray={`${length} ${100 - length}`}
          style={{ animation: `fxBeam ${speed}s linear infinite` }}
        />
      </svg>
    </div>
  );
}

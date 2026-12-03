import type { CSSProperties } from 'react';
import { resolveOpts } from './effect-defaults.js';
import type { EffectVariantProps } from './effect-types.js';

export function EffectGrid({ accent, opts }: EffectVariantProps) {
  const o = resolveOpts('grid', opts);
  const color = (o.color as string | null) || accent;
  const cell = o.cell as number;
  const cols = Math.max(4, Math.round(600 / cell));
  const rows = Math.max(3, Math.round(380 / cell));
  const cw = 600 / cols;
  const ch = 380 / rows;
  const cells = [];
  for (let ry = 0; ry < rows; ry++) {
    for (let cx = 0; cx < cols; cx++) {
      cells.push(
        <rect
          key={`${cx}-${ry}`}
          className="fx-grid-cell"
          x={cx * cw}
          y={ry * ch}
          width={cw - 1}
          height={ch - 1}
          style={
            {
              '--cxn': ((cx + 0.5) / cols).toFixed(3),
              '--cyn': ((ry + 0.5) / rows).toFixed(3),
            } as CSSProperties
          }
        />,
      );
    }
  }
  return (
    <div
      className="fx fx-grid"
      style={{ opacity: o.opacity as number, '--gc': color } as CSSProperties}
      aria-hidden="true"
    >
      <svg viewBox="0 0 600 380" preserveAspectRatio="none">
        {cells}
      </svg>
    </div>
  );
}

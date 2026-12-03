import { seedRand } from './credential-card-utils.js';

type Props = {
  readonly size?: number;
  readonly seed?: string;
  readonly color?: string;
  readonly bg?: string;
};

export function FauxQR({ size = 64, seed = 'x', color = '#0a0a0a', bg = '#fff' }: Props) {
  const r = seedRand(seed);
  const N = 21;
  const cells: [number, number][] = [];
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const corner = (x < 7 && y < 7) || (x >= N - 7 && y < 7) || (x < 7 && y >= N - 7);
      if (corner) continue;
      if (r() > 0.55) cells.push([x, y]);
    }
  }
  const c = size / N;
  return (
    <svg className="cc-qr" width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <rect width={size} height={size} fill={bg} rx="4" />
      {(
        [
          [0, 0],
          [N - 7, 0],
          [0, N - 7],
        ] as const
      ).map(([x, y], i) => (
        <g key={i} transform={`translate(${x * c} ${y * c})`}>
          <rect width={7 * c} height={7 * c} fill={color} />
          <rect x={c} y={c} width={5 * c} height={5 * c} fill={bg} />
          <rect x={2 * c} y={2 * c} width={3 * c} height={3 * c} fill={color} />
        </g>
      ))}
      {cells.map(([x, y], i) => (
        <rect key={i} x={x * c} y={y * c} width={c} height={c} fill={color} />
      ))}
    </svg>
  );
}

import type { CredentialArtwork, StaticArtwork } from '../../../types.js';
import { isLiveArtwork, isPhotoArtwork } from '../../../types.js';
import type { ComponentType } from 'react';
import { seedRand } from '../credential-card-utils.js';
import { ArtworkPhoto } from './ArtworkPhoto.js';
import { ArtworkLive } from './live/ArtworkLive.js';
import { isStaticArtwork, resolveStaticArtworkSettings, shadeHex } from './static-artwork-defaults.js';

type ArtworkProps = {
  readonly accent: string;
  readonly background: string;
  readonly seed: string;
};

function ArtworkEmber({ accent, background, seed }: ArtworkProps) {
  return (
    <svg className="cc-art" viewBox="0 0 600 380" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id={`em-${seed}`} cx="85%" cy="120%" r="120%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.95" />
          <stop offset="40%" stopColor={accent} stopOpacity="0.18" />
          <stop offset="80%" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`em2-${seed}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(255,255,255,.08)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0)" />
        </linearGradient>
      </defs>
      <rect width="600" height="380" fill={background} />
      <rect width="600" height="380" fill={`url(#em-${seed})`} />
      <rect width="600" height="380" fill={`url(#em2-${seed})`} />
      {[0, 1, 2, 3, 4].map((i) => (
        <circle
          key={i}
          cx="540"
          cy="420"
          r={120 + i * 60}
          fill="none"
          stroke={accent}
          strokeOpacity={0.18 - i * 0.025}
          strokeWidth=".75"
        />
      ))}
    </svg>
  );
}

function ArtworkParchment({ accent, background, seed }: ArtworkProps) {
  const r = seedRand(seed);
  const backgroundEnd = shadeHex(background, 0.08);
  return (
    <svg className="cc-art" viewBox="0 0 600 380" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={`pa-${seed}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={background} />
          <stop offset="100%" stopColor={backgroundEnd} />
        </linearGradient>
        <radialGradient id={`pa2-${seed}`} cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor="rgba(0,0,0,0)" />
          <stop offset="100%" stopColor="rgba(60,40,10,.18)" />
        </radialGradient>
      </defs>
      <rect width="600" height="380" fill={`url(#pa-${seed})`} />
      <rect width="600" height="380" fill={`url(#pa2-${seed})`} />
      <rect x="14" y="14" width="572" height="352" fill="none" stroke={accent} strokeOpacity=".55" strokeWidth="1" />
      <rect x="20" y="20" width="560" height="340" fill="none" stroke={accent} strokeOpacity=".25" strokeWidth=".5" />
      {Array.from({ length: 80 }).map((_, i) => (
        <circle
          key={i}
          cx={r() * 600}
          cy={r() * 380}
          r={r() * 0.7 + 0.2}
          fill="#3a2a10"
          fillOpacity={r() * 0.12 + 0.04}
        />
      ))}
      <g transform="translate(490 200)" opacity=".22">
        <circle r="58" fill="none" stroke={accent} strokeWidth="1.5" />
        <circle r="48" fill="none" stroke={accent} strokeWidth=".5" />
        {Array.from({ length: 24 }).map((_, i) => (
          <line
            key={i}
            x1="0"
            y1="-58"
            x2="0"
            y2="-68"
            stroke={accent}
            strokeWidth="1"
            transform={`rotate(${(i * 360) / 24})`}
          />
        ))}
        <text textAnchor="middle" y="6" fontSize="22" fontFamily="'Instrument Serif',serif" fill={accent}>
          ★
        </text>
      </g>
    </svg>
  );
}

function ArtworkCross({ accent, background, seed }: ArtworkProps) {
  const backgroundEnd = shadeHex(background, 0.04);
  return (
    <svg className="cc-art" viewBox="0 0 600 380" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={`cr-${seed}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={background} />
          <stop offset="100%" stopColor={backgroundEnd} />
        </linearGradient>
      </defs>
      <rect width="600" height="380" fill={`url(#cr-${seed})`} />
      <g transform="translate(465 190)" opacity=".11">
        <rect x="-26" y="-90" width="52" height="180" rx="6" fill={accent} />
        <rect x="-90" y="-26" width="180" height="52" rx="6" fill={accent} />
      </g>
      <polyline
        points="40,300 140,300 160,260 180,340 200,280 230,300 600,300"
        fill="none"
        stroke={accent}
        strokeOpacity=".22"
        strokeWidth="1.5"
      />
    </svg>
  );
}

function ArtworkCivic({ accent, background, seed }: ArtworkProps) {
  return (
    <svg className="cc-art" viewBox="0 0 600 380" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={`ci-${seed}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={accent} />
          <stop offset="100%" stopColor={background} />
        </linearGradient>
        <pattern id={`cp-${seed}`} x="0" y="0" width="22" height="22" patternUnits="userSpaceOnUse">
          <path d="M0 22 L11 11 L22 22" fill="none" stroke="rgba(255,255,255,.07)" strokeWidth=".75" />
        </pattern>
      </defs>
      <rect width="600" height="380" fill={`url(#ci-${seed})`} />
      <rect width="600" height="380" fill={`url(#cp-${seed})`} />
      <g transform="translate(540 320)" opacity=".18">
        <path d="M-60 0 Q 0 -50 60 0" fill="none" stroke="#fff" strokeWidth="1" />
        {Array.from({ length: 8 }).map((_, i) => {
          const t = i / 7;
          const x = -60 + t * 120;
          const y = -50 * 4 * t * (1 - t);
          return <ellipse key={i} cx={x} cy={y} rx="6" ry="2" fill="#fff" />;
        })}
      </g>
    </svg>
  );
}

function ArtworkMatte({ accent, background, seed }: ArtworkProps) {
  const backgroundEnd = shadeHex(background, 0.2);
  return (
    <svg className="cc-art" viewBox="0 0 600 380" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={`mt-${seed}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={background} />
          <stop offset="100%" stopColor={backgroundEnd} />
        </linearGradient>
        <linearGradient id={`mt2-${seed}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={accent} stopOpacity="0" />
          <stop offset="50%" stopColor={accent} stopOpacity=".8" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="600" height="380" fill={`url(#mt-${seed})`} />
      <rect x="0" y="248" width="600" height="2" fill={`url(#mt2-${seed})`} />
      <g transform="translate(490 190)" opacity=".25">
        <path d="M0 -60 L60 0 L0 60 L-60 0 Z" fill="none" stroke={accent} strokeWidth="1" />
        <path d="M0 -30 L30 0 L0 30 L-30 0 Z" fill="none" stroke={accent} strokeWidth=".5" />
      </g>
    </svg>
  );
}

function ArtworkGrid({ accent, background, seed }: ArtworkProps) {
  const r = seedRand(seed);
  const backgroundEnd = shadeHex(background, 0.35);
  return (
    <svg className="cc-art" viewBox="0 0 600 380" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={`gd-${seed}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={background} />
          <stop offset="100%" stopColor={backgroundEnd} />
        </linearGradient>
        <pattern id={`gp-${seed}`} x="0" y="0" width="28" height="28" patternUnits="userSpaceOnUse">
          <path d="M0 0 L28 0 M0 0 L0 28" fill="none" stroke={accent} strokeOpacity=".09" strokeWidth=".5" />
        </pattern>
      </defs>
      <rect width="600" height="380" fill={`url(#gd-${seed})`} />
      <rect width="600" height="380" fill={`url(#gp-${seed})`} />
      <g transform="translate(470 200)" opacity=".75">
        {Array.from({ length: 9 }).map((_, i) => {
          const a = (i / 9) * Math.PI * 2;
          const x = Math.cos(a) * 56;
          const y = Math.sin(a) * 56;
          return (
            <line key={`l${i}`} x1="0" y1="0" x2={x} y2={y} stroke={accent} strokeOpacity=".35" strokeWidth=".6" />
          );
        })}
        {Array.from({ length: 9 }).map((_, i) => {
          const a = (i / 9) * Math.PI * 2;
          const x = Math.cos(a) * 56;
          const y = Math.sin(a) * 56;
          return <circle key={`c${i}`} cx={x} cy={y} r="3" fill={accent} />;
        })}
        <circle r="5" fill={accent} />
      </g>
      {Array.from({ length: 30 }).map((_, i) => (
        <circle key={i} cx={r() * 600} cy={r() * 380} r=".8" fill={accent} fillOpacity={r() * 0.4 + 0.05} />
      ))}
    </svg>
  );
}

function ArtworkSeal({ accent, background, seed }: ArtworkProps) {
  const backgroundEnd = shadeHex(background, 0.25);
  return (
    <svg className="cc-art" viewBox="0 0 600 380" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={`sl-${seed}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={background} />
          <stop offset="100%" stopColor={backgroundEnd} />
        </linearGradient>
      </defs>
      <rect width="600" height="380" fill={`url(#sl-${seed})`} />
      <g transform="translate(490 190)" opacity=".5">
        <circle r="100" fill="none" stroke={accent} strokeWidth="1" />
        <circle r="86" fill="none" stroke={accent} strokeWidth=".5" />
        <circle r="60" fill="none" stroke={accent} strokeWidth=".5" />
        {Array.from({ length: 48 }).map((_, i) => (
          <line
            key={i}
            x1="0"
            y1="-100"
            x2="0"
            y2="-92"
            stroke={accent}
            strokeWidth=".7"
            transform={`rotate(${(i * 360) / 48})`}
          />
        ))}
        <text
          textAnchor="middle"
          y="-30"
          fontSize="9"
          letterSpacing="3"
          fill={accent}
          fontFamily="'Instrument Serif',serif"
        >
          OFFICIAL · SEAL · OFFICIAL · SEAL
        </text>
      </g>
    </svg>
  );
}

function ArtworkDuotone({ accent, background, seed }: ArtworkProps) {
  const r = seedRand(seed);
  return (
    <svg className="cc-art" viewBox="0 0 600 380" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={`dt-${seed}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity=".9" />
          <stop offset="100%" stopColor={background} />
        </linearGradient>
      </defs>
      <rect width="600" height="380" fill={background} />
      <ellipse cx="460" cy="120" rx="280" ry="200" fill={`url(#dt-${seed})`} opacity=".75" />
      {Array.from({ length: 220 }).map((_, i) => {
        const x = r() * 600;
        const y = r() * 380;
        const d = Math.hypot(x - 460, y - 120);
        const rr = Math.max(0.2, 2 - d / 120);
        return <circle key={i} cx={x} cy={y} r={rr} fill="#fff" fillOpacity={rr * 0.18} />;
      })}
    </svg>
  );
}

function ArtworkNoir({ accent, background, seed }: ArtworkProps) {
  return (
    <svg className="cc-art" viewBox="0 0 600 380" preserveAspectRatio="xMidYMid slice">
      <defs>
        <pattern id={`nr-${seed}`} x="0" y="0" width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="2" fill={accent} fillOpacity=".04" />
        </pattern>
      </defs>
      <rect width="600" height="380" fill={background} />
      <rect width="600" height="380" fill={`url(#nr-${seed})`} />
      <g transform="translate(490 190)" opacity=".4">
        <polygon points="0,-70 60,-35 60,35 0,70 -60,35 -60,-35" fill="none" stroke={accent} strokeWidth="1" />
        <polygon
          points="0,-45 39,-22 39,22 0,45 -39,22 -39,-22"
          fill="none"
          stroke={accent}
          strokeWidth=".5"
          strokeDasharray="2 3"
        />
      </g>
      <text
        x="40"
        y="350"
        fontFamily="'Geist Mono',ui-monospace,monospace"
        fontSize="9"
        fill={accent}
        fillOpacity=".25"
        letterSpacing="2"
      >
        01001110 01100101 01110110 01100101 01110010 00100000 01100111 01101111 01101110 01101110 01100001
      </text>
    </svg>
  );
}

function ArtworkTopo({ accent, background, seed }: ArtworkProps) {
  const backgroundEnd = shadeHex(background, 0.25);
  return (
    <svg className="cc-art" viewBox="0 0 600 380" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={`to-${seed}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={background} />
          <stop offset="100%" stopColor={backgroundEnd} />
        </linearGradient>
      </defs>
      <rect width="600" height="380" fill={`url(#to-${seed})`} />
      {Array.from({ length: 9 }).map((_, i) => {
        const off = i * 18;
        return (
          <path
            key={i}
            d={`M-20 ${200 + off} Q 150 ${100 + off} 320 ${220 + off} T 640 ${180 + off}`}
            fill="none"
            stroke={accent}
            strokeOpacity={0.22 - i * 0.018}
            strokeWidth=".7"
          />
        );
      })}
      <circle cx="430" cy="180" r="4" fill={accent} opacity=".7" />
      <text
        x="440"
        y="184"
        fontSize="9"
        fontFamily="'Geist Mono',ui-monospace,monospace"
        fill={accent}
        fillOpacity=".7"
      >
        3,427 ft
      </text>
    </svg>
  );
}

const STATIC_ARTWORK_MAP: Record<Exclude<StaticArtwork, 'photo'>, ComponentType<ArtworkProps>> = {
  ember: ArtworkEmber,
  parchment: ArtworkParchment,
  cross: ArtworkCross,
  civic: ArtworkCivic,
  matte: ArtworkMatte,
  grid: ArtworkGrid,
  seal: ArtworkSeal,
  duotone: ArtworkDuotone,
  noir: ArtworkNoir,
  topo: ArtworkTopo,
};

type Props = {
  readonly kind: CredentialArtwork;
  readonly accent: string;
  readonly seed: string;
  readonly options?: Readonly<Record<string, unknown>>;
  readonly variant?: 'card' | 'thumb';
};

export function Artwork({ kind, accent, seed, options, variant = 'card' }: Props) {
  if (isLiveArtwork(kind)) {
    return <ArtworkLive kind={kind} options={options} variant={variant} />;
  }
  if (isPhotoArtwork(kind)) {
    return <ArtworkPhoto options={options} />;
  }
  const Component = STATIC_ARTWORK_MAP[kind] ?? ArtworkMatte;
  const background = isStaticArtwork(kind) ? resolveStaticArtworkSettings(kind, options).background : '#0d1a17';
  return <Component accent={accent} background={background} seed={seed} />;
}

export {
  ArtworkCivic,
  ArtworkCross,
  ArtworkDuotone,
  ArtworkEmber,
  ArtworkGrid,
  ArtworkMatte,
  ArtworkNoir,
  ArtworkParchment,
  ArtworkSeal,
  ArtworkTopo,
};

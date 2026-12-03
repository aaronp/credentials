import type { CredentialEffect } from '../../types.js';
import type { ComponentType } from 'react';
import { EffectBorderBeam } from './EffectBorderBeam.js';
import { EffectFire } from './EffectFire.js';
import { EffectFireworks } from './EffectFireworks.js';
import { EffectFollow } from './EffectFollow.js';
import { EffectGrid } from './EffectGrid.js';
import { EffectLightning } from './EffectLightning.js';
import { EffectMeteors } from './EffectMeteors.js';
import { EffectReactive } from './EffectReactive.js';
import { EffectWizard } from './EffectWizard.js';
import type { EffectKind, EffectProps, EffectVariantProps } from './effect-types.js';

const EFFECT_MAP: Record<EffectKind, ComponentType<EffectVariantProps>> = {
  reactive: EffectReactive,
  lightning: EffectLightning,
  fire: EffectFire,
  fireworks: EffectFireworks,
  wizard: EffectWizard,
  follow: EffectFollow,
  meteors: EffectMeteors,
  borderbeam: EffectBorderBeam,
  grid: EffectGrid,
};

type Props = {
  readonly kind: CredentialEffect;
  readonly accent: string;
  readonly seed: string;
  readonly opts?: Readonly<Record<string, unknown>>;
};

export function Effect({ kind, accent, seed, opts }: Props) {
  if (kind === 'none') return null;
  const C = EFFECT_MAP[kind];
  if (!C) return null;
  return <C accent={accent} seed={seed} opts={opts} />;
}

export type { EffectKind, EffectProps };

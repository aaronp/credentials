import type { CredentialEffect } from '../../types.js';

export type EffectKind = Exclude<CredentialEffect, 'none'>;

export type EffectProps = {
  readonly kind: EffectKind;
  readonly accent: string;
  readonly seed: string;
  readonly opts?: Readonly<Record<string, unknown>>;
};

export type EffectVariantProps = {
  readonly accent: string;
  readonly seed: string;
  readonly opts?: Readonly<Record<string, unknown>>;
};

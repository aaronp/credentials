import type { WalletCredentialCard } from '../../types.js';
import type { CSSProperties, ReactNode } from 'react';
import { StatusPill } from '../card/StatusPill.js';
import { Effect } from '../effects/Effect.js';

type BorderFrameProps = {
  readonly cred: WalletCredentialCard;
  readonly inset?: number;
};

export function BorderFrame({ cred, inset = 14 }: BorderFrameProps) {
  const bs = cred.borderStyle || 'none';
  if (bs === 'none') return null;
  return (
    <div
      className={`tpl-border tpl-border-${bs}`}
      style={{ '--bframe': cred.accent, inset: `${inset}px` } as CSSProperties}
      aria-hidden="true"
    />
  );
}

type MaterialFaceProps = {
  readonly cred: WalletCredentialCard;
  readonly styleClass: string;
  readonly children: ReactNode;
};

export function MaterialFace({ cred, styleClass, children }: MaterialFaceProps) {
  const variant = cred.styleVariant ? ` tpl-v-${cred.styleVariant}` : '';
  const effect = cred.effect ?? 'none';
  return (
    <div className={`cc-face cc-front tpl-face ${styleClass}${variant}`} data-effect={effect}>
      {effect !== 'none' && (
        <div className="tpl-fx-layer">
          <Effect kind={effect} accent={cred.accent} seed={cred.id} opts={cred.effectOptions} />
        </div>
      )}
      {children}
      <div className="cc-gloss" aria-hidden="true" />
    </div>
  );
}

type StatusCornerProps = {
  readonly cred: WalletCredentialCard;
  readonly cls?: string;
};

export function StatusCorner({ cred, cls }: StatusCornerProps) {
  if (cred.statusHidden) return null;
  return (
    <div className={`tpl-status ${cls || ''}`}>
      <StatusPill status={cred.status} />
    </div>
  );
}

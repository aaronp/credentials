import type { HolderView, WalletCredentialCard } from '../../types.js';
import { type CSSProperties, useCallback, useEffect, useRef } from 'react';
import type { FieldDesignerProps } from '../fields/FieldCanvas.js';
import { CredentialFront } from '../templates/CredentialFront.js';
import type { CardPhotoDesignerProps } from './artwork/CardPhotoLayer.js';
import { CardBack, type CardBackSection } from './CardBack.js';

export type CredentialFlipStyle = '3d' | 'slide';

type Props = {
  readonly cred: WalletCredentialCard;
  readonly holder: HolderView;
  readonly flipped: boolean;
  readonly onExpand?: () => void;
  readonly flipStyle?: CredentialFlipStyle;
  readonly interactive?: boolean;
  /** Spotlight and cursor-driven shade; off in designer layout mode. */
  readonly enableEffects?: boolean;
  readonly frontOnly?: boolean;
  /** When set, credential front fields become selectable and draggable in the designer. */
  readonly designer?: FieldDesignerProps;
  /** When set, an optional static-card photo overlay can be dragged in the designer. */
  readonly photoDesigner?: CardPhotoDesignerProps;
  /** Called when the empty stage is clicked (clears field selection in the designer). */
  readonly onStagePointerDown?: () => void;
  /** Designer: click a part of the back to edit it. */
  readonly onEditBackSection?: (section: CardBackSection) => void;
};

type PendingTilt = {
  rx: number;
  ry: number;
  mx: number;
  my: number;
};

export function CredentialCard({
  cred,
  holder,
  flipped,
  onExpand,
  flipStyle = '3d',
  interactive = true,
  enableEffects = true,
  frontOnly = false,
  designer,
  photoDesigner,
  onStagePointerDown,
  onEditBackSection,
}: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef(0);
  const pending = useRef<PendingTilt | null>(null);
  const flippedRef = useRef(flipped);
  flippedRef.current = flipped;

  const applyPending = useCallback(() => {
    const el = stageRef.current;
    const p = pending.current;
    if (!el || !p) return;
    const tilt = !flippedRef.current;
    el.style.setProperty('--rx', `${tilt ? p.rx : 0}deg`);
    el.style.setProperty('--ry', `${tilt ? p.ry : 0}deg`);
    el.style.setProperty('--mx', `${p.mx}%`);
    el.style.setProperty('--my', `${p.my}%`);
    el.style.setProperty('--pxn', String(p.mx / 100));
    el.style.setProperty('--pyn', String(p.my / 100));
    el.style.setProperty('--mx-back', `${100 - p.mx}%`);
    rafRef.current = 0;
  }, []);

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const el = stageRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    const max = parseFloat(getComputedStyle(el).getPropertyValue('--tilt-max')) || 9;
    pending.current = {
      rx: -(py - 0.5) * 2 * max,
      ry: (px - 0.5) * 2 * max,
      mx: Math.max(0, Math.min(100, px * 100)),
      my: Math.max(0, Math.min(100, py * 100)),
    };
    el.dataset.tilting = '1';
    if (!rafRef.current) rafRef.current = requestAnimationFrame(applyPending);
  };

  const onLeave = () => {
    const el = stageRef.current;
    if (!el) return;
    el.dataset.tilting = '0';
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--mx', '50%');
    el.style.setProperty('--my', '50%');
    el.style.setProperty('--mx-back', '50%');
    el.style.setProperty('--pxn', '0.5');
    el.style.setProperty('--pyn', '0.5');
  };

  useEffect(() => {
    const el = stageRef.current;
    if (!el || !flipped) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.dataset.tilting = '0';
  }, [flipped]);

  const isBadge = (cred.style ?? 'card') === 'badge';
  const sp = cred.spotlight;
  const spOn = !isBadge && enableEffects && sp ? sp.on !== false : false;
  const spInt = sp?.intensity ?? 1;
  const spRad = sp?.radius ?? 280;
  const spotStyle: CSSProperties = {
    '--spot-opacity': spOn ? spInt : 0,
    '--shade-opacity': spOn ? spInt : 0,
    '--spot-radius': `${spRad}px`,
    '--shade-radius': `${spRad * 2.15}px`,
  } as CSSProperties;
  const canTilt = interactive && !isBadge;

  return (
    <div
      ref={stageRef}
      className={`cc-stage cc-flip-${flipStyle}`}
      data-flipped={flipped ? '1' : '0'}
      data-effect={isBadge ? 'none' : (cred.effect ?? 'none')}
      data-style={cred.style ?? 'card'}
      style={spotStyle}
      onMouseMove={canTilt ? onMove : undefined}
      onMouseLeave={canTilt ? onLeave : undefined}
      onPointerDown={onStagePointerDown}
    >
      <div className="cc-tilt">
        <div className="cc-card">
          <CredentialFront cred={cred} holder={holder} designer={designer} photoDesigner={photoDesigner} />
          {!frontOnly && <CardBack cred={cred} onExpand={onExpand} onEditSection={onEditBackSection} />}
        </div>
      </div>
    </div>
  );
}

import type { HolderView, WalletCredentialCard } from '../../types.js';
import { useEffect, useState } from 'react';
import type { CredentialFlipStyle } from '../card/CredentialCard.js';
import { CredentialCard } from '../card/CredentialCard.js';

type Props = {
  readonly creds: readonly WalletCredentialCard[];
  readonly holderById: ReadonlyMap<string, HolderView>;
  readonly self: HolderView;
  readonly activeId: string | null;
  readonly onSelect: (id: string) => void;
  readonly onFullRecord: (id: string) => void;
  readonly flipStyle?: CredentialFlipStyle;
};

function getHolder(holderById: ReadonlyMap<string, HolderView>, holderId: string, self: HolderView): HolderView {
  return holderById.get(holderId) ?? self;
}

export function CarouselView({
  creds,
  holderById,
  self,
  activeId,
  onSelect,
  onFullRecord,
  flipStyle,
}: Props) {
  const idx = Math.max(
    0,
    creds.findIndex((c) => c.id === activeId),
  );
  const active = creds[idx] ?? creds[0];
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    setFlipped(false);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowLeft' && idx > 0) onSelect(creds[idx - 1]!.id);
      else if (e.key === 'ArrowRight' && idx < creds.length - 1) onSelect(creds[idx + 1]!.id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [idx, creds, onSelect]);

  if (!active) return null;
  const holder = getHolder(holderById, active.holderId, self);

  return (
    <div className="ovcar">
      <button
        type="button"
        className="ovcar-nav ovcar-prev"
        disabled={idx <= 0}
        onClick={() => onSelect(creds[idx - 1]!.id)}
        aria-label="Previous"
      >
        <svg width="20" height="20" viewBox="0 0 16 16" fill="none">
          <path
            d="M10 3l-5 5 5 5"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <div className="ovcar-focus" key={active.id}>
        <div className="ovcar-cardwrap">
          <CredentialCard
            cred={active}
            holder={holder}
            flipped={flipped}
            interactive={true}
            flipStyle={flipStyle ?? '3d'}
            onExpand={() => onFullRecord(active.id)}
          />
        </div>
        <div className="ovcar-meta">
          <div className="cc-back-val">{active.title}</div>
          <div className="cc-back-sub">
            {active.issuer} · {holder.name}
          </div>
        </div>
        <div className="ovcar-controls">
          <button type="button" className="cv-btn cv-btn-primary" onClick={() => setFlipped((v) => !v)}>
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <path
                d="M3 8a5 5 0 0 1 9-3M13 8a5 5 0 0 1-9 3"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M12 3v2.5h-2.5M4 13v-2.5h2.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {flipped ? 'Show front' : 'Flip card'}
          </button>
          <button type="button" className="cv-btn" onClick={() => onFullRecord(active.id)}>
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <rect x="2.5" y="2.5" width="11" height="11" rx="2" stroke="currentColor" strokeWidth="1.4" />
              <path d="M5 6h6M5 8.5h6M5 11h3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
            Full record
          </button>
        </div>
        <div className="ovcar-counter">
          {idx + 1} / {creds.length}
        </div>
      </div>

      <button
        type="button"
        className="ovcar-nav ovcar-next"
        disabled={idx >= creds.length - 1}
        onClick={() => onSelect(creds[idx + 1]!.id)}
        aria-label="Next"
      >
        <svg width="20" height="20" viewBox="0 0 16 16" fill="none">
          <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  );
}

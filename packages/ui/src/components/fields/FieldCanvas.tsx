import type { CredentialField, HolderView, WalletCredentialCard } from '../../types.js';
import type { CSSProperties, ReactNode, PointerEvent as ReactPointerEvent } from 'react';
import { StatusPill } from '../card/StatusPill.js';
import { CARD_CENTER, CARD_DESIGN_H, CARD_DESIGN_W } from './field-defs.js';
import { resolveField } from './resolve-field.js';

/** Designer hooks — when present, fields become selectable and draggable. */
export type FieldDesignerProps = {
  readonly selectedId: string | null;
  readonly onSelect: (id: string) => void;
  readonly onDragStart: (id: string, event: ReactPointerEvent) => void;
};

type Props = {
  readonly cred: WalletCredentialCard;
  readonly holder: HolderView;
  readonly designer?: FieldDesignerProps;
  readonly skipIds?: readonly string[];
};

function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase() || '★'
  );
}

function isStatusValue(field: CredentialField): boolean {
  return field.value.kind === 'issuance' && field.value.path === 'status';
}

function fieldInner(field: CredentialField, cred: WalletCredentialCard, holder: HolderView): ReactNode {
  const f = resolveField(field, cred, holder);
  const monoCls = f.mono ? ' cc-mono' : '';

  if (field.avatar) {
    return (
      <div className="cc-ff-avatar" style={f.style}>
        <span className="cc-ff-av" style={{ background: cred.accent }}>
          {initials(f.text)}
        </span>
        <div className="cc-ff-avatar-txt">
          {field.caption && <div className="cc-mini-l">{field.caption}</div>}
          <div className={`cc-ff-avatar-name${monoCls}`}>{f.text || holder.name}</div>
        </div>
      </div>
    );
  }

  if (field.pill) {
    if (isStatusValue(field)) return <StatusPill status={cred.status} />;
    return (
      <span className={`cc-ff-pill${monoCls}`} style={f.style}>
        {f.text}
      </span>
    );
  }

  if (field.border) {
    return (
      <div className="cc-mark" style={{ borderColor: cred.accent, ...f.style }}>
        {f.text || cred.issuerMark || initials(cred.issuer)}
      </div>
    );
  }

  if (field.caption) {
    return (
      <div className="cc-ff-stat">
        <div className="cc-mini-l">{field.caption}</div>
        <div className={`cc-mini-v${monoCls}`} style={f.style}>
          {f.text || '—'}
        </div>
      </div>
    );
  }

  return (
    <div className={`cc-ff-text${monoCls}`} style={f.style}>
      {f.text}
    </div>
  );
}

function isVisible(field: CredentialField, cred: WalletCredentialCard, holder: HolderView): boolean {
  if (field.pill || field.avatar || field.border) return true;
  return Boolean(resolveField(field, cred, holder).text);
}

/** Fixed-position field layer shared by every credential style front. */
export function FieldCanvas({ cred, holder, designer, skipIds }: Props) {
  const skip = new Set(skipIds ?? []);
  const fields = (cred.fields ?? []).filter((field) => !skip.has(field.id));

  return (
    <div className="cc-ff" data-designer={designer ? '1' : '0'}>
      {fields.map((field) => {
        if (!isVisible(field, cred, holder)) return null;
        const x = field.position.kind === 'fixed' ? field.position.x : CARD_CENTER.x;
        const y = field.position.kind === 'fixed' ? field.position.y : CARD_CENTER.y;
        const selected = designer?.selectedId === field.id;
        const pos: CSSProperties = {
          left: `${(x / CARD_DESIGN_W) * 100}%`,
          top: `${(y / CARD_DESIGN_H) * 100}%`,
          transform: field.rotation ? `rotate(${field.rotation}deg)` : undefined,
          cursor: designer ? (selected ? 'move' : 'pointer') : undefined,
        };
        return (
          <div
            key={field.id}
            className="cc-ff-item"
            data-selected={selected ? '1' : '0'}
            style={pos}
            onPointerDown={
              designer
                ? (event) => {
                    event.stopPropagation();
                    designer.onSelect(field.id);
                    designer.onDragStart(field.id, event);
                  }
                : undefined
            }
          >
            {fieldInner(field, cred, holder)}
            {selected && (
              <div className="cc-ff-sel" aria-hidden="true">
                <span className="cc-ff-h cc-ff-h-tl" />
                <span className="cc-ff-h cc-ff-h-tr" />
                <span className="cc-ff-h cc-ff-h-bl" />
                <span className="cc-ff-h cc-ff-h-br" />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

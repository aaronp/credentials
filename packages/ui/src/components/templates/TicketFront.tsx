import type { CSSProperties } from 'react';
import { FieldCanvas } from '../fields/FieldCanvas.js';
import { formatVisualId } from '../fields/resolve-field.js';
import { MaterialFace, StatusCorner } from './template-shared.js';
import type { CredentialFaceProps } from './types.js';

export function TicketFront({ cred, holder, designer }: CredentialFaceProps) {
  return (
    <MaterialFace cred={cred} styleClass="tpl-ticket">
      <div className="tpl-tk-body-bg" style={{ '--tk': cred.accent } as CSSProperties} aria-hidden="true" />
      <div className="tpl-tk-perf" aria-hidden="true">
        {Array.from({ length: 9 }).map((_, i) => (
          <span key={i} />
        ))}
      </div>
      <div className="tpl-tk-notch tpl-tk-notch-t" aria-hidden="true" />
      <div className="tpl-tk-notch tpl-tk-notch-b" aria-hidden="true" />
      <FieldCanvas cred={cred} holder={holder} designer={designer} />
      <div className="tpl-tk-stub" style={{ '--tk': cred.accent } as CSSProperties}>
        <div className="tpl-tk-admit">ADMIT&nbsp;ONE</div>
        <div className="tpl-tk-barcode" aria-hidden="true">
          {Array.from({ length: 28 }).map((_, i) => (
            <i key={i} style={{ width: `${1 + ((i * 37) % 4)}px` }} />
          ))}
        </div>
        <div className="tpl-tk-stubid cc-mono">{formatVisualId(cred.credentialId)}</div>
      </div>
      <StatusCorner cred={cred} cls="tpl-status-ticket" />
    </MaterialFace>
  );
}

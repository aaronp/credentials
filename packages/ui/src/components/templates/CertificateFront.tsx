import type { CSSProperties } from 'react';
import { FieldCanvas } from '../fields/FieldCanvas.js';
import { BorderFrame, MaterialFace, StatusCorner } from './template-shared.js';
import type { CredentialFaceProps } from './types.js';

export function CertificateFront({ cred, holder, designer }: CredentialFaceProps) {
  return (
    <MaterialFace cred={cred} styleClass="tpl-certificate">
      <div className="tpl-c-sheet">
        <div className="tpl-c-paper" aria-hidden="true" />
        <BorderFrame cred={cred} inset={12} />
        <div className="tpl-c-flourish tpl-c-flourish-t" aria-hidden="true">
          ✦ ❖ ✦
        </div>
        <FieldCanvas cred={cred} holder={holder} designer={designer} />
        <div className="tpl-c-rule" aria-hidden="true" />
        <div className="tpl-c-seal" style={{ '--seal': cred.accent } as CSSProperties}>
          <svg className="tpl-c-seal-ring" viewBox="0 0 100 100" aria-hidden="true">
            {Array.from({ length: 36 }).map((_, i) => (
              <line
                key={i}
                x1="50"
                y1="4"
                x2="50"
                y2="11"
                stroke={cred.accent}
                strokeWidth="2"
                transform={`rotate(${i * 10} 50 50)`}
              />
            ))}
          </svg>
          <div className="tpl-c-seal-core">{cred.issuerMark}</div>
          <div className="tpl-c-ribbon tpl-c-ribbon-l" />
          <div className="tpl-c-ribbon tpl-c-ribbon-r" />
        </div>
        <div className="tpl-c-sigblock">
          <div className="tpl-c-sig">{holder.name}</div>
          <div className="tpl-c-sigline" />
          <div className="tpl-c-sigcap">Authorized signature</div>
        </div>
      </div>
      <StatusCorner cred={cred} />
    </MaterialFace>
  );
}

import type { CSSProperties } from 'react';
import { FieldCanvas } from '../fields/FieldCanvas.js';
import { BorderFrame, MaterialFace, StatusCorner } from './template-shared.js';
import type { CredentialFaceProps } from './types.js';

export function NoteFront({ cred, holder, designer }: CredentialFaceProps) {
  return (
    <MaterialFace cred={cred} styleClass="tpl-note">
      <div className="tpl-n-paper" style={{ '--note': cred.accent } as CSSProperties} aria-hidden="true">
        <div className="tpl-n-fold" />
      </div>
      <BorderFrame cred={cred} />
      <FieldCanvas cred={cred} holder={holder} designer={designer} />
      <StatusCorner cred={cred} cls="tpl-status-note" />
    </MaterialFace>
  );
}

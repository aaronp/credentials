import { FieldCanvas } from '../fields/FieldCanvas.js';
import { MaterialFace, StatusCorner } from './template-shared.js';
import type { CredentialFaceProps } from './types.js';

export function NameBadgeFront({ cred, holder, designer }: CredentialFaceProps) {
  return (
    <MaterialFace cred={cred} styleClass="tpl-namebadge">
      <div className="tpl-nb-clip" aria-hidden="true" />
      <div className="tpl-nb-hello">
        <span>HELLO</span>
        <span className="tpl-nb-mid">my name is</span>
      </div>
      <FieldCanvas cred={cred} holder={holder} designer={designer} />
      <StatusCorner cred={cred} />
    </MaterialFace>
  );
}

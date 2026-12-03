import { BadgeEmblem } from './BadgeEmblem.js';
import type { CredentialFaceProps } from './types.js';

/** Freestanding badge emblem — not a card face. Text lives in studio layers. */
export function BadgeFront({ cred }: CredentialFaceProps) {
  return (
    <div className="cc-face cc-front tpl-face tpl-badge tpl-badge-standalone">
      <div className="tpl-bd-emblem">
        <BadgeEmblem cred={cred} />
      </div>
    </div>
  );
}

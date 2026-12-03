import { FieldCanvas } from '../fields/FieldCanvas.js';
import { BorderFrame, StatusCorner } from './template-shared.js';
import type { CredentialFaceProps } from './types.js';

export function ImageFront({ cred, holder, designer }: CredentialFaceProps) {
  const img = cred.styleImage;
  const variant = cred.styleVariant ? ` tpl-v-${cred.styleVariant}` : '';
  return (
    <div className={`cc-face cc-front tpl-image${variant}`} data-effect={cred.effect ?? 'none'}>
      <div className="tpl-image-mat">
        {img ? (
          <img
            className="tpl-image-bg"
            src={img}
            alt=""
            draggable={false}
            style={{ filter: `brightness(${cred.styleImageDim ?? 1})` }}
          />
        ) : (
          <div className="tpl-image-empty">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
              <rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.4" />
              <circle cx="8.5" cy="9.5" r="1.8" stroke="currentColor" strokeWidth="1.3" />
              <path
                d="M4 17l5-5 4 4 3-3 4 4"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>Upload or capture an image in the Designer</span>
          </div>
        )}
        <div className="tpl-image-scrim" aria-hidden="true" />
        <div className="tpl-content tpl-i-content">
          <BorderFrame cred={cred} />
          <FieldCanvas cred={cred} holder={holder} designer={designer} />
          <StatusCorner cred={cred} />
        </div>
      </div>
      <div className="cc-gloss" aria-hidden="true" />
    </div>
  );
}

import { Fragment, type ReactNode } from 'react';
import QRCode from 'react-qr-code';
import type { WalletCredentialCard } from '../../types.js';
import { CardBackSchemaForm } from './CardBackSchemaForm.js';
import { fmtDate } from './credential-card-utils.js';
import { StatusPill } from './StatusPill.js';

/** The editable parts of the back, as named by `onEditSection`. */
export type CardBackSection = 'description' | 'issuer' | 'holder' | 'data' | 'dates' | 'status';

type Props = {
  readonly cred: WalletCredentialCard;
  readonly onExpand?: () => void;
  /** Designer: makes each part of the back clickable, reporting which one was clicked. */
  readonly onEditSection?: (section: CardBackSection) => void;
};

function entityLine(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function hrefForStoredUrl(url: string): string {
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

function footerLink(key: string, label: string, url: string | null): ReactNode {
  if (!url) return null;
  return (
    <a
      key={key}
      href={hrefForStoredUrl(url)}
      target="_blank"
      rel="noopener noreferrer"
      className="cc-back-url-link underline-offset-2 hover:underline"
      data-testid={`card-back-${key}-link`}
    >
      {label}
    </a>
  );
}

export function CardBack({ cred, onExpand, onEditSection }: Props) {
  const back = cred.back;
  const signature = back.signatures[0];
  const signaturePreview = signature?.signature?.trim();
  const holderId = entityLine(back.holder.id);
  const credentialUrl = entityLine(back.credentialUrl);
  const schemaUrl = entityLine(back.schemaUrl);
  const qrUrl = credentialUrl ? hrefForStoredUrl(credentialUrl) : null;

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: designer-only shortcut; the same data is editable in the Test drawer
    <div
      className="cc-face cc-back"
      data-editable={onEditSection ? '1' : undefined}
      onClick={
        onEditSection
          ? (event) => {
              const section = (event.target as Element).closest('[data-back-edit]')?.getAttribute('data-back-edit');
              if (section) onEditSection(section as CardBackSection);
            }
          : undefined
      }
    >
      <div className="cc-back-grid">
        <div className="cc-back-magstripe" />
        <div className="cc-back-cols">
          <div className="cc-back-main">
            <div data-back-edit="description">
              <div className="cc-label">Description</div>
              <p className="cc-desc">{back.description}</p>
            </div>
            <div className="cc-back-row">
              <div data-back-edit="issuer">
                <div className="cc-label">Issued by</div>
                {entityLine(back.issuer.name) && (
                  <div className="cc-back-val">
                    {back.issuer.name}
                  </div>
                )}
                {entityLine(back.issuer.url) && <div className="cc-back-sub">{back.issuer.url}</div>}
                {entityLine(back.issuer.email) && <div className="cc-back-sub">{back.issuer.email}</div>}
              </div>
              <div data-back-edit="holder">
                <div className="cc-label">Cardholder</div>
                {entityLine(back.holder.name) && (
                  <div className="cc-back-val">
                    {back.holder.name}
                  </div>
                )}
                {holderId && <div className="cc-back-sub cc-mono">ID · {holderId}</div>}
              </div>
            </div>
            <div data-back-edit="data">
              <CardBackSchemaForm cred={cred} />
            </div>
            {signaturePreview && (
              <div>
                {signature?.signatureAlgo && <div className="cc-label">Signature · {signature.signatureAlgo}</div>}
                <div className="cc-back-sig cc-mono">{signaturePreview.slice(0, 64)}…</div>
              </div>
            )}
          </div>
          <div className="cc-back-side">
            {qrUrl && (
              <div className="cc-qr-wrap">
                <QRCode className="cc-qr" value={qrUrl} size={92} bgColor="#ffffff" fgColor="#0a0a0a" />
              </div>
            )}
            <div className="cc-back-side-meta">
              <div data-back-edit="dates">
                <div className="cc-label">Issued</div>
                <div className="cc-back-val">{fmtDate(back.issueDate)}</div>
              </div>
              <div data-back-edit="dates">
                <div className="cc-label">{back.expiryDate ? 'Expires' : 'Term'}</div>
                <div className="cc-back-val">{back.expiryDate ? fmtDate(back.expiryDate) : 'Lifetime'}</div>
              </div>
              <div data-back-edit="status">
                <div className="cc-label">Status</div>
                <StatusPill status={back.status} />
              </div>
            </div>
            <button type="button" className="cc-expand-btn" onClick={onExpand}>
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                <path
                  d="M2 6V2h4M14 6V2h-4M2 10v4h4M14 10v4h-4"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
              Expand details
            </button>
          </div>
        </div>
        {(credentialUrl || schemaUrl) && (
          <div className="cc-back-url cc-back-url-footer">
            {joinWithSeparators([footerLink('credential', 'Credential', credentialUrl), footerLink('schema', 'Schema', schemaUrl)])}
          </div>
        )}
      </div>
    </div>
  );
}

function joinWithSeparators(items: readonly ReactNode[]): ReactNode[] {
  return items
    .filter((item) => item !== null)
    .map((item, i) => (
      <Fragment key={i}>
        {i > 0 ? <span className="cc-back-url-sep">|</span> : null}
        {item}
      </Fragment>
    ));
}

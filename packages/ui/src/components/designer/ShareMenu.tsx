import * as Popover from '@radix-ui/react-popover';
import { useState } from 'react';
import { DEFAULT_SHARE_VIEW, type ShareView, withShareView } from '../../share/credential-link.js';

const LAYOUTS = [
  ['framed', 'Framed', 'Banner and a flip button'],
  ['card', 'Card only', 'Just the credential, centered; click to flip'],
] as const;
const SIZES = [
  ['fill', 'Fill', 'Scaled to fill the window'],
  ['large', 'Large', 'Scaled up to 960px wide'],
  ['actual', 'Actual size', 'The design size (640px wide)'],
] as const;

function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  readonly label: string;
  readonly options: readonly (readonly [T, string, string])[];
  readonly value: T;
  readonly onChange: (value: T) => void;
}) {
  return (
    <div className="dz-share-row">
      <span className="dz-share-l">{label}</span>
      <div className="dz-preview-modes" role="radiogroup" aria-label={label}>
        {options.map(([id, text, hint]) => (
          // biome-ignore lint/a11y/useSemanticElements: visual pill group, same as the designer's other pills
          <button
            key={id}
            type="button"
            className="dz-preview-mode"
            role="radio"
            title={hint}
            aria-checked={value === id}
            data-on={value === id ? '1' : '0'}
            onClick={() => onChange(id)}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

/** "Share" button + popover: pick how the link presents the credential, then copy or open it. */
export function ShareMenu({
  encode,
  shareUrl,
}: {
  /** Encodes the current design + test data (see `encodeIssuedCredential`). */
  readonly encode: () => Promise<string>;
  readonly shareUrl: (payload: string) => string;
}) {
  const [view, setView] = useState<ShareView>(DEFAULT_SHARE_VIEW);
  const [encoded, setEncoded] = useState<{ value: string } | { error: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const onOpenChange = (open: boolean) => {
    if (!open) return;
    // Re-encode on every open so the link reflects the latest edits.
    setEncoded(null);
    setCopied(false);
    encode().then(
      (value) => setEncoded({ value }),
      (error) => setEncoded({ error: error instanceof Error ? error.message : 'Could not create the link' }),
    );
  };
  const url = encoded && 'value' in encoded ? shareUrl(withShareView(encoded.value, view)) : null;
  const pick = (next: Partial<ShareView>) => {
    setView({ ...view, ...next });
    setCopied(false);
  };

  return (
    <Popover.Root onOpenChange={onOpenChange}>
      <Popover.Trigger asChild>
        <button type="button" className="dz-share-btn" data-testid="designer-share">
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path
              d="M8 10V2.5M5 5.5l3-3 3 3M3 9v3.5A1.5 1.5 0 0 0 4.5 14h7a1.5 1.5 0 0 0 1.5-1.5V9"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Share
        </button>
      </Popover.Trigger>
      {/* No Portal: the popover must stay inside .credentials-wallet-root to pick up its styles. */}
      <Popover.Content className="dz-share-pop" align="end" sideOffset={6} data-testid="designer-share-link">
        <div className="dz-share-title">Share this credential</div>
        <Segmented label="Show" options={LAYOUTS} value={view.layout} onChange={(layout) => pick({ layout })} />
        <Segmented label="Size" options={SIZES} value={view.size} onChange={(size) => pick({ size })} />
        {encoded && 'error' in encoded ? (
          <p className="dz-share-hint">{encoded.error}</p>
        ) : (
          <>
            <input
              className="dz-share-url"
              readOnly
              value={url ?? 'Creating link…'}
              onFocus={(event) => event.currentTarget.select()}
            />
            <div className="dz-share-row">
              <button
                type="button"
                className="dz-flip-btn"
                disabled={!url}
                onClick={() => url && void navigator.clipboard?.writeText(url).then(() => setCopied(true))}
              >
                {copied ? 'Copied' : 'Copy link'}
              </button>
              {url && (
                <a className="dz-flip-btn" href={url} target="_blank" rel="noopener noreferrer">
                  Open
                </a>
              )}
              {url && <span className="dz-share-size">{(url.length / 1024).toFixed(1)} KB</span>}
            </div>
          </>
        )}
        <p className="dz-share-hint">Uses the sample data from the Test drawer. Links are unsigned and shown as unverified.</p>
      </Popover.Content>
    </Popover.Root>
  );
}

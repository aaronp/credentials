import { type SchemaId, verifySchema } from '@credentials/schemas';
import { useEffect, useRef, useState } from 'react';
import { CredentialCard } from '../components/card/CredentialCard.js';
import { CARD_DESIGN_W } from '../components/fields/field-defs.js';
import { designPreviewHolder, issuedToCard } from '../components/designer/designer-draft.js';
import { decodeIssuedCredential, type IssuedCredential, parseSharePayload, type ShareView } from './credential-link.js';

const BADGE_DESIGN_W = 360;
/** `.cc-stage`'s CSS aspect-ratio (not quite CARD_DESIGN_W / CARD_DESIGN_H). */
const CARD_ASPECT = 600 / 380;
const LARGE_W = { card: 960, badge: 640 };
/** Vertical space the framed layout's banner + flip button take, so "fill" still fits the window. */
const FRAMED_CHROME = 140;
const PAGE_PADDING = 48;

/** Zoom factor that takes the card from its design width to the chosen size. */
export function shareScale(
  view: ShareView,
  badge: boolean,
  available: { readonly width: number; readonly height: number },
): number {
  if (view.size === 'actual') return 1;
  const designW = badge ? BADGE_DESIGN_W : CARD_DESIGN_W;
  const aspect = badge ? 1 : CARD_ASPECT;
  const width =
    view.size === 'large'
      ? Math.min(available.width, LARGE_W[badge ? 'badge' : 'card'])
      : Math.min(available.width, (available.height - (view.layout === 'framed' ? FRAMED_CHROME : 0)) * aspect);
  return Math.max(0.1, width / designW);
}

/** Width of `ref` and height of the window (less page padding), kept current. `ready`: `ref` is mounted. */
function useAvailableSpace(ready: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [space, setSpace] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setSpace({ width: el.clientWidth, height: window.innerHeight - PAGE_PADDING });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [ready]);
  return { ref, space };
}

type Loaded =
  | { readonly state: 'loading' }
  | { readonly state: 'error'; readonly message: string }
  | { readonly state: 'ok'; readonly issued: IssuedCredential; readonly schemaMatches: boolean | null };

async function load(encoded: string): Promise<Loaded> {
  try {
    const issued = await decodeIssuedCredential(encoded);
    const { schemaId, schema } = issued.design;
    const schemaMatches = schemaId && schema ? await verifySchema({ id: schemaId as SchemaId, schema }) : null;
    return { state: 'ok', issued, schemaMatches };
  } catch (error) {
    return { state: 'error', message: error instanceof Error ? error.message : 'Could not open this credential.' };
  }
}

/**
 * Renders a credential from a share link: the encoded part, optionally followed by view options
 * (see `withShareView`). Unsigned, so it is always labelled unverified.
 */
export function IssuedCredentialView({ encoded: payload }: { readonly encoded: string }) {
  const { encoded, view } = parseSharePayload(payload);
  const [loaded, setLoaded] = useState<Loaded>({ state: 'loading' });
  const [flipped, setFlipped] = useState(false);
  const { ref, space } = useAvailableSpace(loaded.state === 'ok');

  useEffect(() => {
    let cancelled = false;
    void load(encoded).then((result) => !cancelled && setLoaded(result));
    return () => {
      cancelled = true;
    };
  }, [encoded]);

  if (loaded.state === 'loading') return <p className="iv-msg">Opening credential…</p>;
  if (loaded.state === 'error') return <p className="iv-msg iv-msg-error">{loaded.message}</p>;

  const cred = issuedToCard(loaded.issued);
  // Rendered at design size, then zoomed, so text and spacing scale with the card (they're in px).
  const zoom = space.width ? shareScale(view, cred.style === 'badge', space) : 1;
  const card = (
    <div className="iv-zoom" style={{ zoom }}>
      <CredentialCard cred={cred} holder={designPreviewHolder(loaded.issued.back)} flipped={flipped} interactive />
    </div>
  );
  const flip = () => setFlipped((f) => !f);

  if (view.layout === 'card') {
    return (
      <div className="iv" data-layout="card" data-size={view.size} data-testid="issued-credential-view">
        {/* biome-ignore lint/a11y/useSemanticElements: wraps an interactive card; a <button> would swallow its layout */}
        <div
          ref={ref}
          className="iv-card"
          role="button"
          tabIndex={0}
          title={flipped ? 'Show front' : 'Show back'}
          onClick={flip}
          onKeyDown={(event) => (event.key === 'Enter' || event.key === ' ') && (event.preventDefault(), flip())}
        >
          {card}
        </div>
        <a className="iv-tag" href="https://aaronp.github.io/credentials" target="_blank" rel="noreferrer">
          Unverified
        </a>
      </div>
    );
  }

  return (
    <div className="iv" data-layout="framed" data-size={view.size} data-testid="issued-credential-view">
      <p className="iv-banner">
        Credential created with{' '}
        <a href="https://aaronp.github.io/credentials" target="_blank" rel="noreferrer">
          aaronp.github.io/credentials
        </a>
        .
        {loaded.schemaMatches === false ? ' Its schema does not match its schema id.' : ''}
      </p>
      <div ref={ref} className="iv-card">
        {card}
      </div>
      <div className="iv-actions">
        <button type="button" className="cv-btn cv-btn-primary" onClick={flip}>
          {flipped ? 'Show front' : 'Show back'}
        </button>
      </div>
    </div>
  );
}

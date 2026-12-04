import { type SchemaId, verifySchema } from '@credentials/schemas';
import { useEffect, useState } from 'react';
import { CredentialCard } from '../components/card/CredentialCard.js';
import { designPreviewHolder, issuedToCard } from '../components/designer/designer-draft.js';
import { decodeIssuedCredential, type IssuedCredential } from './credential-link.js';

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

/** Renders a credential from a share link (the encoded part only). Unsigned, so it is always labelled unverified. */
export function IssuedCredentialView({ encoded }: { readonly encoded: string }) {
  const [loaded, setLoaded] = useState<Loaded>({ state: 'loading' });
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void load(encoded).then((result) => !cancelled && setLoaded(result));
    return () => {
      cancelled = true;
    };
  }, [encoded]);

  if (loaded.state === 'loading') return <p className="iv-msg">Opening credential…</p>;
  if (loaded.state === 'error') return <p className="iv-msg iv-msg-error">{loaded.message}</p>;

  const card = issuedToCard(loaded.issued);
  return (
    <div className="iv" data-testid="issued-credential-view">
      <p className="iv-banner">
        Credential created with{' '}
        <a href="https://aaronp.github.io/credentials" target="_blank" rel="noreferrer">
          aaronp.github.io/credentials
        </a>
        .
        {loaded.schemaMatches === false ? ' Its schema does not match its schema id.' : ''}
      </p>
      <CredentialCard
        cred={card}
        holder={designPreviewHolder(loaded.issued.back)}
        flipped={flipped}
        interactive
      />
      <div className="iv-actions">
        <button type="button" className="cv-btn cv-btn-primary" onClick={() => setFlipped((f) => !f)}>
          {flipped ? 'Show front' : 'Show back'}
        </button>
      </div>
    </div>
  );
}

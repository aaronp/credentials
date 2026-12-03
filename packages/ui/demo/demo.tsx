import { createSchema, type Schema, type SchemaId, verifySchema } from '@credentials/schemas';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  blankDesign,
  type CredentialDesign,
  CredentialCard,
  CredentialDesigner,
  DESIGN_PREVIEW_HOLDER,
  decodeDesign,
  designToPreviewCredential,
  encodeDesign,
  IssuedCredentialView,
  SchemaDetail,
  SchemaEditor,
  SchemaList,
} from '../src/index.js';

// The host owns persistence. This demo keeps schemas and the design in localStorage.
const SCHEMAS_KEY = 'credentials-demo:schemas';
const DESIGN_KEY = 'credentials-demo:design';

async function loadSchemas(): Promise<Schema[]> {
  const stored = JSON.parse(localStorage.getItem(SCHEMAS_KEY) ?? 'null') as Schema[] | null;
  if (stored) {
    // Content-addressed: drop anything whose id no longer matches its content.
    const checks = await Promise.all(stored.map(verifySchema));
    return stored.filter((_, i) => checks[i]);
  }
  return Promise.all([
    createSchema({
      title: 'Employee badge',
      type: 'object',
      properties: { name: { type: 'string' }, role: { type: 'string' }, department: { type: 'string' } },
      required: ['name', 'role'],
    }),
    createSchema({
      title: 'Course certificate',
      type: 'object',
      properties: { course: { type: 'string' }, grade: { type: 'string' }, completed: { type: 'boolean' } },
      required: ['course'],
    }),
  ]);
}

const DESIGN_PARAM = 'design';

/** `?design=<encodeDesign output>` wins over localStorage, so a link opens the designer on that design. */
async function loadDesign(): Promise<CredentialDesign> {
  const fromUrl = new URLSearchParams(location.search).get(DESIGN_PARAM);
  if (fromUrl) {
    try {
      return await decodeDesign(fromUrl);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Could not open the design in this link.');
    }
  }
  return (JSON.parse(localStorage.getItem(DESIGN_KEY) ?? 'null') as CredentialDesign | null) ?? blankDesign();
}

/** Keeps `?design=` in step with the editor; replaceState, so edits don't fill the back-button history. */
let urlWrite = 0;
async function writeDesignToUrl(design: CredentialDesign): Promise<void> {
  const mine = ++urlWrite;
  const encoded = await encodeDesign(design);
  if (mine !== urlWrite) return; // a newer edit already won
  const url = new URL(location.href);
  url.searchParams.set(DESIGN_PARAM, encoded);
  try {
    history.replaceState(null, '', url);
  } catch {
    // ponytail: URL too long (e.g. an uploaded photo) — the URL keeps the last design that fit.
  }
}

const initialDesign = await loadDesign();
const linkedSchema = initialDesign.schemaId && initialDesign.schema
  ? { id: initialDesign.schemaId as SchemaId, schema: initialDesign.schema }
  : null;
const storedSchemas = await loadSchemas();
// A linked design brings its schema; add it to the library if it hashes to its id.
const initialSchemas =
  linkedSchema && !storedSchemas.some((entry) => entry.id === linkedSchema.id) && (await verifySchema(linkedSchema))
    ? [...storedSchemas, linkedSchema]
    : storedSchemas;

type SchemaScreen =
  | { readonly kind: 'list' }
  | { readonly kind: 'detail'; readonly id: string }
  /** `fromDesigner`: return to the designer with the saved schema selected. */
  | { readonly kind: 'edit'; readonly id?: string; readonly fromDesigner?: boolean };

type Tab = 'designer' | 'schemas' | 'card' | 'json';

function Demo() {
  const [schemas, setSchemas] = useState<Schema[]>(initialSchemas);
  const [design, setDesign] = useState<CredentialDesign>(initialDesign);
  const [designerKey, setDesignerKey] = useState(0);
  const [tab, setTab] = useState<Tab>('designer');
  const [screen, setScreen] = useState<SchemaScreen>({ kind: 'list' });
  const [flipped, setFlipped] = useState(false);

  useEffect(() => localStorage.setItem(SCHEMAS_KEY, JSON.stringify(schemas)), [schemas]);
  useEffect(() => {
    localStorage.setItem(DESIGN_KEY, JSON.stringify(design));
    void writeDesignToUrl(design);
  }, [design]);

  const openSchema = (id: string) => {
    setScreen({ kind: 'detail', id });
    setTab('schemas');
  };

  // Remount the (uncontrolled) designer with a new starting design.
  const restartDesigner = (next: CredentialDesign) => {
    setDesign(next);
    setDesignerKey((k) => k + 1);
    setTab('designer');
  };

  const saveSchema = (saved: Schema, fromDesigner?: boolean) => {
    setSchemas((list) => [...list.filter((entry) => entry.id !== saved.id), saved]);
    if (fromDesigner) restartDesigner({ ...design, schemaId: saved.id, schema: saved.schema });
    else setScreen({ kind: 'detail', id: saved.id });
  };

  const deleteSchema = (id: string) => {
    if (!confirm('Delete this schema? Designs bound to it keep a copy of the schema.')) return;
    setSchemas((list) => list.filter((entry) => entry.id !== id));
    setScreen({ kind: 'list' });
  };

  const renderSchemas = () => {
    if (screen.kind === 'edit') {
      return (
        <SchemaEditor
          key={screen.id ?? 'new'}
          defaultValue={schemas.find((entry) => entry.id === screen.id)}
          schemas={schemas}
          onSave={(saved) => saveSchema(saved, screen.fromDesigner)}
          onCancel={() =>
            screen.fromDesigner
              ? setTab('designer')
              : setScreen(screen.id ? { kind: 'detail', id: screen.id } : { kind: 'list' })
          }
          cancelLabel={screen.fromDesigner ? 'Back to credential design' : 'Back'}
        />
      );
    }
    const current = screen.kind === 'detail' ? schemas.find((entry) => entry.id === screen.id) : undefined;
    if (current) {
      return (
        <SchemaDetail
          schema={current}
          schemas={schemas}
          onOpenSchema={openSchema}
          onEdit={() => setScreen({ kind: 'edit', id: current.id })}
          onBack={() => setScreen({ kind: 'list' })}
          onDelete={() => deleteSchema(current.id)}
          onDesignCredential={() => restartDesigner({ ...blankDesign(), schemaId: current.id, schema: current.schema })}
        />
      );
    }
    return (
      <SchemaList
        schemas={schemas}
        onOpen={openSchema}
        onNew={() => setScreen({ kind: 'edit' })}
        onDelete={deleteSchema}
      />
    );
  };

  return (
    <div className="credentials-wallet-root" style={{ minHeight: '100vh' }}>
      <nav style={{ display: 'flex', gap: 8, padding: 12 }}>
        {(['designer', 'schemas', 'card', 'json'] as const).map((t) => (
          <button key={t} type="button" className="cv-btn" data-on={tab === t ? '1' : '0'} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </nav>
      {/* Designer stays mounted so switching tabs keeps its internal state. */}
      <div style={{ display: tab === 'designer' ? 'block' : 'none' }}>
        <CredentialDesigner
          key={designerKey}
          defaultValue={design}
          onChange={setDesign}
          schemas={schemas}
          onCreateSchema={() => {
            setScreen({ kind: 'edit', fromDesigner: true });
            setTab('schemas');
          }}
          onOpenSchema={openSchema}
          shareUrl={shareUrl}
        />
      </div>
      {tab === 'schemas' && <div style={{ padding: '16px 0' }}>{renderSchemas()}</div>}
      {tab === 'card' && (
        <div style={{ maxWidth: 640, margin: '40px auto' }} onClick={() => setFlipped((f) => !f)}>
          <CredentialCard
            cred={designToPreviewCredential(design)}
            holder={DESIGN_PREVIEW_HOLDER}
            flipped={flipped}
            interactive
          />
        </div>
      )}
      {tab === 'json' && <pre style={{ padding: 16, fontSize: 12 }}>{JSON.stringify(design, null, 2)}</pre>}
    </div>
  );
}

// Share links carry the credential in the hash, so it never reaches a server.
const SHARE_PREFIX = '#c=';
const shareUrl = (encoded: string) => `${location.origin}${location.pathname}${SHARE_PREFIX}${encoded}`;
const shared = location.hash.startsWith(SHARE_PREFIX) ? location.hash.slice(SHARE_PREFIX.length) : null;

createRoot(document.getElementById('root')!).render(
  shared ? (
    <div className="credentials-wallet-root" style={{ minHeight: '100vh' }}>
      <IssuedCredentialView encoded={shared} />
    </div>
  ) : (
    <Demo />
  ),
);

import { createSchema, type Schema, verifySchema } from '@credentials/schemas';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  blankDesign,
  type CredentialDesign,
  CredentialCard,
  CredentialDesigner,
  DESIGN_PREVIEW_HOLDER,
  designToPreviewCredential,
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

function loadDesign(): CredentialDesign {
  return (JSON.parse(localStorage.getItem(DESIGN_KEY) ?? 'null') as CredentialDesign | null) ?? blankDesign();
}

const initialSchemas = await loadSchemas();

type SchemaScreen =
  | { readonly kind: 'list' }
  | { readonly kind: 'detail'; readonly id: string }
  /** `fromDesigner`: return to the designer with the saved schema selected. */
  | { readonly kind: 'edit'; readonly id?: string; readonly fromDesigner?: boolean };

type Tab = 'designer' | 'schemas' | 'card' | 'json';

function Demo() {
  const [schemas, setSchemas] = useState<Schema[]>(initialSchemas);
  const [design, setDesign] = useState<CredentialDesign>(loadDesign);
  const [designerKey, setDesignerKey] = useState(0);
  const [tab, setTab] = useState<Tab>('designer');
  const [screen, setScreen] = useState<SchemaScreen>({ kind: 'list' });
  const [flipped, setFlipped] = useState(false);

  useEffect(() => localStorage.setItem(SCHEMAS_KEY, JSON.stringify(schemas)), [schemas]);
  useEffect(() => localStorage.setItem(DESIGN_KEY, JSON.stringify(design)), [design]);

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

createRoot(document.getElementById('root')!).render(<Demo />);

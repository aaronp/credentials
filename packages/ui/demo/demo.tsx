import { createSchema } from '@credentials/schemas';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  blankDesign,
  type CredentialDesign,
  CredentialCard,
  CredentialDesigner,
  DESIGN_PREVIEW_HOLDER,
  designToPreviewCredential,
} from '../src/index.js';

// Sample schemas — ids are content hashes, so they are the same on every load.
const schemas = await Promise.all([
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

function Demo() {
  // The host owns persistence: here, just React state.
  const [design, setDesign] = useState<CredentialDesign>(blankDesign);
  const [tab, setTab] = useState<'designer' | 'card' | 'json'>('designer');
  const [flipped, setFlipped] = useState(false);

  return (
    // Fixed-height column: the designer needs a bounded parent so its panes scroll independently.
    <div className="credentials-wallet-root" style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <nav style={{ display: 'flex', gap: 8, padding: 12, flex: 'none' }}>
        {(['designer', 'card', 'json'] as const).map((t) => (
          <button key={t} type="button" className="cv-btn" data-on={tab === t ? '1' : '0'} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </nav>
      {/* Designer stays mounted so switching tabs keeps its internal state. */}
      <div style={{ display: tab === 'designer' ? 'flex' : 'none', flexDirection: 'column', flex: 1, minHeight: 0 }}>
        <CredentialDesigner defaultValue={design} onChange={setDesign} schemas={schemas} />
      </div>
      {tab === 'card' && (
        <div style={{ maxWidth: 640, margin: '40px auto', overflow: 'auto' }} onClick={() => setFlipped((f) => !f)}>
          <CredentialCard
            cred={designToPreviewCredential(design)}
            holder={DESIGN_PREVIEW_HOLDER}
            flipped={flipped}
            interactive
          />
        </div>
      )}
      {tab === 'json' && <pre style={{ padding: 16, fontSize: 12, overflow: 'auto', margin: 0 }}>{JSON.stringify(design, null, 2)}</pre>}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<Demo />);

# credentials

**[Create Credentials](https://aaronp.github.io/credentials)**

Credential card designer and display, as React components. No identity system, storage or transport assumed.

- `packages/schemas` — content-addressed JSON schemas: `id = "sha256:" + hex(sha256(canonical JSON))` (`$id` excluded).
- `packages/ui` — `CredentialCard`, `CredentialOverview`, `CredentialDesigner`, `SchemaForm`, display types.

```sh
bun install
bun test
bun run typecheck
bun run dev        # demo: packages/ui/demo
bun run build      # static demo site -> packages/ui/dist
```

Pushes to `main` publish the demo to GitHub Pages (`.github/workflows/pages.yml`).

## Using the designer

The designer is uncontrolled and stores nothing; the host persists the design. It sizes itself to fill the
window below its top edge; its left panel and stage scroll independently.

```tsx
import { createSchema } from '@credentials/schemas';
import { blankDesign, CredentialDesigner } from '@credentials/ui';
import '@credentials/ui/styles';

const schemas = [await createSchema({ title: 'Badge', type: 'object', properties: { name: { type: 'string' } } })];

<div className="credentials-wallet-root">
  <CredentialDesigner defaultValue={blankDesign()} onChange={save} schemas={schemas} />
</div>;
```

A design (`CredentialDesign`) is `{ display, schemaId, schema }`. Render it with
`<CredentialCard cred={designToPreviewCredential(design)} holder={…} flipped={false} />`, or build a
`WalletCredentialCard` yourself for issued credentials (set `schema` + `data` to show the data on the card back).

Field values bind to static text, schema data (`{ kind: 'schema', path }`) or issuance metadata
(`{ kind: 'issuance', path }`: `issuer.name`, `issuer.id`, `holder.name`, `holder.title`, `issued`, `expires`,
`revoked`, `status`, `schemaId`).

Components use Tailwind classes (shadcn tokens); see `packages/ui/demo/theme.css` for the theme the demo uses.

## Links

- **Design links:** `encodeDesign(design)` / `decodeDesign(text)`. The demo reads `?design=` on load (it wins over
  localStorage) and keeps it updated as you edit, so the address bar is always a link to the current design.
- **Issued links:** pass `shareUrl` to the designer to show a "Share" button; render the result with
  `IssuedCredentialView`. The demo uses `#c=`. The link can pick a layout (framed, or the card alone, centered) and
  a size (fill, large, actual) via `&layout=…&size=…` after the encoded credential (`withShareView` /
  `parseSharePayload`). These are unsigned and shown as unverified.

## Schema screens

`SchemaList`, `SchemaDetail` and `SchemaEditor` are props/callback components; the host stores schemas.
A schema's id is its content hash, so saving an edit creates a **new** schema whose `previous` is the old id
(the old one stays, so designs bound to it keep working). `SchemaDetail` links previous/newer versions.

Link the credential designer to them with `onCreateSchema()` and `onOpenSchema(id)`. After a schema is created
from the designer, remount the designer (`key`) with `{ ...design, schemaId, schema }` to select it — see
`packages/ui/demo/demo.tsx`, which also persists schemas and the design to localStorage.

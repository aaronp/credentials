# credentials

Credential card designer and display, as React components. No identity system, storage or transport assumed.

- `packages/schemas` — content-addressed JSON schemas: `id = "sha256:" + hex(sha256(canonical JSON))` (`$id` excluded).
- `packages/ui` — `CredentialCard`, `CredentialOverview`, `CredentialDesigner`, `SchemaForm`, display types.

```sh
bun install
bun test
bun run typecheck
bun run dev        # demo: packages/ui/demo
```

## Using the designer

The designer is uncontrolled and stores nothing; the host persists the design. Give it a bounded-height
parent (e.g. a flex column with `min-height: 0`): its left panel and stage scroll independently within it.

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

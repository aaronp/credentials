import type { BackOfCardCredentialData, BackOfCardStatus } from '../../types.js';

type Props = {
  readonly value: BackOfCardCredentialData;
  readonly onChange: (value: BackOfCardCredentialData) => void;
};

const BACK_STATUSES: readonly BackOfCardStatus[] = ['issued', 'expired', 'revoked'];

function entityPatch<
  T extends { readonly name?: string; readonly id?: string; readonly url?: string; readonly email?: string },
>(entity: T, key: keyof T, raw: string): T {
  return { ...entity, [key]: raw.trim() ? raw : undefined }; // trimming here would eat spaces as you type
}

function Field({
  label,
  value,
  onChange,
  mono,
  type = 'text',
}: {
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly mono?: boolean;
  readonly type?: 'text' | 'date';
}) {
  return (
    <label className="dz-test-field">
      <span className="dz-test-field-l">{label}</span>
      <input
        className={mono ? 'dz-test-field-i dz-test-field-mono' : 'dz-test-field-i'}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

/** Editable back-of-card issuance metadata for designer preview. */
export function TestIssuanceBackForm({ value, onChange }: Props) {
  const signature = value.signatures[0] ?? {};

  const patch = (partial: Partial<BackOfCardCredentialData>) => onChange({ ...value, ...partial });

  const patchSignature = (partial: Partial<NonNullable<BackOfCardCredentialData['signatures'][number]>>) => {
    const current = value.signatures[0] ?? {};
    patch({
      signatures: [{ ...current, ...partial }],
    });
  };

  return (
    <div className="dz-test-issuance-form">
      <section className="dz-test-issuance-sec" data-back-form="description">
        <div className="dz-test-issuance-sec-h">Description</div>
        <label className="dz-test-field">
          <span className="dz-test-field-l">Back of card</span>
          <textarea
            className="dz-test-field-i dz-test-field-area"
            rows={3}
            value={value.description}
            onChange={(event) => patch({ description: event.target.value })}
          />
        </label>
      </section>

      <section className="dz-test-issuance-sec" data-back-form="issuer">
        <div className="dz-test-issuance-sec-h">Issuer</div>
        <Field
          label="Name"
          value={value.issuer.name ?? ''}
          onChange={(v) => patch({ issuer: entityPatch(value.issuer, 'name', v) })}
        />
        <Field
          label="ID"
          value={value.issuer.id ?? ''}
          onChange={(v) => patch({ issuer: entityPatch(value.issuer, 'id', v) })}
          mono
        />
        <Field
          label="URL"
          value={value.issuer.url ?? ''}
          onChange={(v) => patch({ issuer: entityPatch(value.issuer, 'url', v) })}
        />
        <Field
          label="Email"
          value={value.issuer.email ?? ''}
          onChange={(v) => patch({ issuer: entityPatch(value.issuer, 'email', v) })}
        />
      </section>

      <section className="dz-test-issuance-sec" data-back-form="holder">
        <div className="dz-test-issuance-sec-h">Holder</div>
        <Field
          label="Name"
          value={value.holder.name ?? ''}
          onChange={(v) => patch({ holder: entityPatch(value.holder, 'name', v) })}
        />
        <Field
          label="ID"
          value={value.holder.id ?? ''}
          onChange={(v) => patch({ holder: entityPatch(value.holder, 'id', v) })}
          mono
        />
        <Field
          label="URL"
          value={value.holder.url ?? ''}
          onChange={(v) => patch({ holder: entityPatch(value.holder, 'url', v) })}
        />
        <Field
          label="Email"
          value={value.holder.email ?? ''}
          onChange={(v) => patch({ holder: entityPatch(value.holder, 'email', v) })}
        />
      </section>

      <section className="dz-test-issuance-sec" data-back-form="dates">
        <div className="dz-test-issuance-sec-h">Dates &amp; status</div>
        <Field label="Issue date" type="date" value={value.issueDate} onChange={(v) => patch({ issueDate: v })} />
        <Field
          label="Expiry date"
          type="date"
          value={value.expiryDate ?? ''}
          onChange={(v) => patch({ expiryDate: v.trim() ? v : undefined })}
        />
        <label className="dz-test-field" data-back-form="status">
          <span className="dz-test-field-l">Status</span>
          <select
            className="dz-test-field-i"
            value={value.status}
            onChange={(event) => patch({ status: event.target.value as BackOfCardStatus })}
          >
            {BACK_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>
      </section>

      <section className="dz-test-issuance-sec">
        <div className="dz-test-issuance-sec-h">Schema &amp; credential</div>
        <Field
          label="Schema ID"
          value={value.schemaId ?? ''}
          onChange={(v) => patch({ schemaId: v.trim() ? v : undefined })}
          mono
        />
        <Field
          label="Schema URL"
          value={value.schemaUrl ?? ''}
          onChange={(v) => patch({ schemaUrl: v.trim() ? v : undefined })}
        />
        <Field
          label="Credential ID"
          value={value.credentialId ?? ''}
          onChange={(v) => patch({ credentialId: v.trim() ? v : undefined })}
          mono
        />
        <Field
          label="Credential URL"
          value={value.credentialUrl ?? ''}
          onChange={(v) => patch({ credentialUrl: v.trim() ? v : undefined })}
        />
      </section>

      <section className="dz-test-issuance-sec">
        <div className="dz-test-issuance-sec-h">Signature</div>
        <Field
          label="Algorithm"
          value={signature.signatureAlgo ?? ''}
          onChange={(v) => patchSignature({ signatureAlgo: v.trim() ? v : undefined })}
        />
        <Field
          label="Public key"
          value={signature.publicKey ?? ''}
          onChange={(v) => patchSignature({ publicKey: v.trim() ? v : undefined })}
          mono
        />
        <label className="dz-test-field">
          <span className="dz-test-field-l">Signature</span>
          <textarea
            className="dz-test-field-i dz-test-field-mono dz-test-field-area"
            rows={3}
            value={signature.signature ?? ''}
            onChange={(event) => patchSignature({ signature: event.target.value.trim() ? event.target.value : undefined })}
          />
        </label>
        <Field
          label="Signer name"
          value={signature.signer?.name ?? ''}
          onChange={(v) =>
            patchSignature({
              signer: { ...signature.signer, name: v.trim() ? v : undefined },
            })
          }
        />
      </section>
    </div>
  );
}

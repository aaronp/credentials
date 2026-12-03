import { useMemo } from 'react';
import { SchemaForm } from '../../schema-form/SchemaForm.js';
import type { WalletCredentialCard } from '../../types.js';

type Props = {
  readonly cred: WalletCredentialCard;
};

function schemaValuesForForm(
  schemaJson: Record<string, unknown>,
  data: Readonly<Record<string, unknown>> | undefined,
): Record<string, unknown> {
  const properties = schemaJson.properties as Record<string, unknown> | undefined;
  if (!properties) return { ...(data ?? {}) };
  const values: Record<string, unknown> = {};
  for (const key of Object.keys(properties)) {
    if (data && key in data) values[key] = data[key];
  }
  return values;
}

/** Read-only view of the credential's data, laid out by its schema. Host supplies `cred.schema`. */
export function CardBackSchemaForm({ cred }: Props) {
  const schemaJson = cred.schema as Record<string, unknown> | undefined;
  const values = useMemo(() => (schemaJson ? schemaValuesForForm(schemaJson, cred.data) : {}), [schemaJson, cred.data]);

  if (!schemaJson) return null;
  const propertyCount = Object.keys((schemaJson.properties as Record<string, unknown> | undefined) ?? {}).length;
  if (propertyCount === 0) return null;

  return (
    <div className="cc-back-schema" data-testid="card-back-schema-form">
      <div className="cc-label">Credential data</div>
      <div className="cc-back-schema-scroll">
        <SchemaForm schema={schemaJson} values={values} onChange={() => {}} mode="readonly" />
      </div>
    </div>
  );
}

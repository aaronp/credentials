import type { BackOfCardCredentialData } from '../../types.js';
import { generateSchemaTestData } from '../../schema-form/generate-schema-test-data.js';
import { SchemaForm } from '../../schema-form/SchemaForm.js';
import { TestIssuanceBackForm } from './TestIssuanceBackForm.js';

export type TestIssuancePanel = 'schema' | 'issuance';

function schemaPropertyCount(schema: Readonly<Record<string, unknown>> | null): number {
  if (!schema) return 0;
  const properties = schema.properties;
  if (!properties || typeof properties !== 'object') return 0;
  return Object.keys(properties).length;
}

/** Right-side drawer for session-only test schema and issuance data in the credential designer. */
export function TestIssuanceDrawer({
  open,
  onOpenChange,
  panel,
  onPanelChange,
  schema,
  schemaId,
  schemaValues,
  onSchemaChange,
  back,
  onBackChange,
  onResetBack,
}: {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly panel: TestIssuancePanel;
  readonly onPanelChange: (panel: TestIssuancePanel) => void;
  readonly schema: Readonly<Record<string, unknown>> | null;
  readonly schemaId: string | null;
  readonly schemaValues: Record<string, unknown>;
  readonly onSchemaChange: (values: Record<string, unknown>) => void;
  readonly back: BackOfCardCredentialData;
  readonly onBackChange: (back: BackOfCardCredentialData) => void;
  readonly onResetBack: () => void;
}) {
  const propertyCount = schemaPropertyCount(schema);
  const hasSchema = Boolean(schemaId && schema);
  const canGenerateSchema = panel === 'schema' && hasSchema && propertyCount > 0;

  return (
    <aside className="dz-test-drawer" data-open={open ? '1' : '0'} data-testid="designer-test-issuance-drawer">
      <button
        type="button"
        className="dz-test-drawer-toggle"
        title={open ? 'Collapse test issuance' : 'Expand test issuance'}
        aria-expanded={open}
        onClick={() => onOpenChange(!open)}
      >
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path
            d={open ? 'M10 4l-4 4 4 4' : 'M6 4l4 4-4 4'}
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {!open && <span className="dz-test-drawer-rail-l">Test</span>}
      </button>

      {open && (
        <div className="dz-test-drawer-panel">
          <div className="dz-test-drawer-head">
            <div className="dz-test-drawer-head-row">
              <span className="dz-test-drawer-title">Test issuance</span>
              {canGenerateSchema && (
                <button
                  type="button"
                  className="dz-test-drawer-generate"
                  onClick={() => onSchemaChange(generateSchemaTestData(schema!))}
                >
                  Generate
                </button>
              )}
              {panel === 'issuance' && (
                <button type="button" className="dz-test-drawer-generate" onClick={onResetBack}>
                  Reset
                </button>
              )}
            </div>
            <p className="dz-test-drawer-hint">
              {panel === 'schema'
                ? 'Fill sample schema data to preview schema-bound fields.'
                : 'Edit issuance metadata to preview the back of the card.'}
            </p>
            <div className="dz-test-drawer-tabs">
              <button
                type="button"
                className="dz-test-drawer-tab"
                data-on={panel === 'schema' ? '1' : '0'}
                onClick={() => onPanelChange('schema')}
              >
                Schema data
              </button>
              <button
                type="button"
                className="dz-test-drawer-tab"
                data-on={panel === 'issuance' ? '1' : '0'}
                onClick={() => onPanelChange('issuance')}
              >
                Issuance data
              </button>
            </div>
          </div>
          <div className="dz-test-drawer-body">
            {panel === 'schema' ? (
              !hasSchema ? (
                <p className="dz-test-drawer-empty">
                  Select a data schema in the Fields tab to enter schema test data.
                </p>
              ) : propertyCount === 0 ? (
                <p className="dz-test-drawer-empty">This schema has no properties to fill in.</p>
              ) : (
                <SchemaForm schema={schema!} values={schemaValues} onChange={onSchemaChange} mode="edit" />
              )
            ) : (
              <TestIssuanceBackForm value={back} onChange={onBackChange} />
            )}
          </div>
        </div>
      )}
    </aside>
  );
}

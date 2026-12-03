import { useState } from 'react';
import type { ComboboxOption } from '../components/ui/combobox.js';
import { SchemaFieldStructureTree } from './SchemaFieldStructureTree.js';
import type { FieldWithId } from './schema-field-model.js';
import {
  addFieldAtParent,
  blankAfterLastNamed,
  type FieldPath,
  removeAtPath,
  reorderSiblingsAtParent,
  resolvePath,
  updateAtPath,
} from './schema-field-tree.js';

export type SchemaFieldsEditorProps = {
  fields: FieldWithId[];
  onFieldsChange: (fields: FieldWithId[]) => void;
  schemaOptions: ComboboxOption[];
  rootLabel?: string;
};

export function SchemaFieldsEditor({
  fields,
  onFieldsChange,
  schemaOptions,
  rootLabel = 'Schema',
}: SchemaFieldsEditorProps) {
  const [focusNameFieldId, setFocusNameFieldId] = useState<string | null>(null);

  const addFieldAt = (parentPath: FieldPath) => {
    const id = crypto.randomUUID();
    const field: FieldWithId = { id, name: '', type: 'string', required: true };
    onFieldsChange(addFieldAtParent(fields, parentPath, field));
    setFocusNameFieldId(id);
  };

  const updateField = (path: FieldPath, updates: Partial<FieldWithId>) => {
    const next = updateAtPath(fields, path, updates);
    const editedId = path[path.length - 1];
    onFieldsChange(
      updates.name !== undefined && editedId
        ? blankAfterLastNamed(next, path.slice(0, -1), editedId, {
            id: crypto.randomUUID(),
            name: '',
            type: 'string',
            required: true,
          })
        : next,
    );
  };

  const requestRemove = (path: FieldPath) => {
    const loc = resolvePath(fields, path);
    if (!loc || loc.siblings.length <= 1) return;
    onFieldsChange(removeAtPath(fields, path));
  };

  return (
    <div className="space-y-3">
      <SchemaFieldStructureTree
        fields={fields}
        rootLabel={rootLabel}
        schemaOptions={schemaOptions}
        onReorderSiblings={(parentPath, activeId, overId) =>
          onFieldsChange(reorderSiblingsAtParent(fields, parentPath, activeId, overId))
        }
        onUpdateField={updateField}
        onAddSubField={addFieldAt}
        onAddRootField={() => addFieldAt([])}
        onRequestRemove={requestRemove}
        focusNameFieldId={focusNameFieldId}
        onNameFocused={() => setFocusNameFieldId(null)}
      />
    </div>
  );
}

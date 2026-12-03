import type { FieldWithId } from './schema-field-model.js';
import { fieldDisplayName } from './schema-field-model.js';

/** Path from root to a field, as a chain of field ids. */
export type FieldPath = readonly string[];

export type FieldLocation = {
  field: FieldWithId;
  parentPath: FieldPath;
  siblings: FieldWithId[];
  index: number;
};

export type BreadcrumbItem = {
  path: FieldPath;
  label: string;
  isRoot?: boolean;
};

export function pathsEqual(a: FieldPath, b: FieldPath): boolean {
  return a.length === b.length && a.every((id, i) => id === b[i]);
}

export function resolvePath(fields: FieldWithId[], path: FieldPath): FieldLocation | null {
  if (path.length === 0) return null;

  let siblings = fields;
  let parentPath: FieldPath = [];
  let field: FieldWithId | undefined;

  for (let i = 0; i < path.length; i++) {
    const id = path[i]!;
    const index = siblings.findIndex((f) => f.id === id);
    if (index < 0) return null;
    field = siblings[index];
    if (i < path.length - 1) {
      if (field.type !== 'object' || !field.fields) return null;
      parentPath = path.slice(0, i + 1);
      siblings = field.fields;
    } else {
      return { field, parentPath, siblings, index };
    }
  }

  return null;
}

export function fieldAtPath(fields: FieldWithId[], path: FieldPath): FieldWithId | null {
  return resolvePath(fields, path)?.field ?? null;
}

function mapAtParentPath(
  fields: FieldWithId[],
  parentPath: FieldPath,
  updater: (siblings: FieldWithId[]) => FieldWithId[],
): FieldWithId[] {
  if (parentPath.length === 0) return updater(fields);

  const [head, ...rest] = parentPath;
  return fields.map((f) => {
    if (f.id !== head || f.type !== 'object') return f;
    if (rest.length === 0) {
      return { ...f, fields: updater(f.fields || []) };
    }
    return { ...f, fields: mapAtParentPath(f.fields || [], rest, updater) };
  });
}

export function updateAtPath(fields: FieldWithId[], path: FieldPath, updates: Partial<FieldWithId>): FieldWithId[] {
  const loc = resolvePath(fields, path);
  if (!loc) return fields;

  return mapAtParentPath(fields, loc.parentPath, (siblings) =>
    siblings.map((f, i) => (i === loc.index ? { ...f, ...updates } : f)),
  );
}

export function removeAtPath(fields: FieldWithId[], path: FieldPath): FieldWithId[] {
  const loc = resolvePath(fields, path);
  if (!loc) return fields;

  return mapAtParentPath(fields, loc.parentPath, (siblings) => siblings.filter((_, i) => i !== loc.index));
}

export function addFieldAtParent(fields: FieldWithId[], parentPath: FieldPath, field: FieldWithId): FieldWithId[] {
  return mapAtParentPath(fields, parentPath, (siblings) => [...siblings, field]);
}

/** The edited row is the last sibling and now has a name: keep an empty row under it. */
export function blankAfterLastNamed(
  fields: FieldWithId[],
  parentPath: FieldPath,
  editedId: string,
  blank: FieldWithId,
): FieldWithId[] {
  const siblings = parentPath.length === 0 ? fields : fieldAtPath(fields, parentPath)?.fields;
  const last = siblings?.[siblings.length - 1];
  if (!last || last.id !== editedId || last.name.trim().length === 0) return fields;
  return addFieldAtParent(fields, parentPath, blank);
}

export function reorderSiblingsAtParent(
  fields: FieldWithId[],
  parentPath: FieldPath,
  activeId: string,
  overId: string,
): FieldWithId[] {
  return mapAtParentPath(fields, parentPath, (siblings) => {
    const oldIndex = siblings.findIndex((f) => f.id === activeId);
    const newIndex = siblings.findIndex((f) => f.id === overId);
    if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) return siblings;
    const next = [...siblings];
    const [moved] = next.splice(oldIndex, 1);
    next.splice(newIndex, 0, moved!);
    return next;
  });
}

export function buildBreadcrumbs(fields: FieldWithId[], path: FieldPath, rootLabel = 'Schema'): BreadcrumbItem[] {
  const crumbs: BreadcrumbItem[] = [{ path: [], label: rootLabel, isRoot: true }];
  for (let i = 0; i < path.length; i++) {
    const subPath = path.slice(0, i + 1);
    const field = fieldAtPath(fields, subPath);
    if (!field) break;
    crumbs.push({ path: subPath, label: fieldDisplayName(field) });
  }
  return crumbs;
}

export function nearestPath(fields: FieldWithId[], path: FieldPath): FieldPath | null {
  if (path.length === 0) return fields[0] ? [fields[0].id] : null;
  for (let len = path.length; len > 0; len--) {
    const candidate = path.slice(0, len);
    if (fieldAtPath(fields, candidate)) return candidate;
  }
  return fields[0] ? [fields[0].id] : null;
}

export function ancestorPaths(path: FieldPath): FieldPath[] {
  const result: FieldPath[] = [];
  for (let i = 0; i < path.length; i++) {
    result.push(path.slice(0, i + 1));
  }
  return result;
}

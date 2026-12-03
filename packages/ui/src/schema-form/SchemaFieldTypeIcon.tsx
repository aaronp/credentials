import { Braces, Calendar, FileSymlink, Fingerprint, Hash, Link, List, Mail, ToggleLeft, Type } from 'lucide-react';
import { cn } from '../lib/utils.js';
import type { SchemaField } from './schema-field-model.js';

export type FieldIconType = SchemaField['type'] | 'identity';

export function FieldTypeIcon({ type, className }: { type: FieldIconType; className?: string }) {
  const iconClass = cn('h-4 w-4', className);
  switch (type) {
    case 'string':
      return <Type className={iconClass} />;
    case 'number':
      return <Hash className={iconClass} />;
    case 'boolean':
      return <ToggleLeft className={iconClass} />;
    case 'date':
      return <Calendar className={iconClass} />;
    case 'email':
      return <Mail className={iconClass} />;
    case 'url':
      return <Link className={iconClass} />;
    case 'choice':
      return <List className={iconClass} />;
    case 'object':
      return <Braces className={iconClass} />;
    case 'schema':
      return <FileSymlink className={iconClass} />;
    case 'identity':
      return <Fingerprint className={iconClass} />;
  }
}

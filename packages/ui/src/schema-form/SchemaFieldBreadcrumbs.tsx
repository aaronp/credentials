import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { Badge } from '../components/ui/badge.js';
import { cn } from '../lib/utils.js';
import { type BreadcrumbItem, type FieldPath, pathsEqual } from './schema-field-tree.js';

type SchemaFieldBreadcrumbsProps = {
  items: BreadcrumbItem[];
  selectedPath: FieldPath;
  onNavigate: (path: FieldPath) => void;
  variant?: 'default' | 'mobile';
  /** Tailwind classes for the current (deepest) segment on mobile. */
  accentClassName?: string;
};

export function SchemaFieldBreadcrumbs({
  items,
  selectedPath,
  onNavigate,
  variant = 'default',
  accentClassName,
}: SchemaFieldBreadcrumbsProps) {
  if (variant === 'mobile') {
    if (selectedPath.length === 0) return null;

    const parentPath = selectedPath.slice(0, -1);

    return (
      <nav aria-label="Field path" className="flex flex-wrap items-center gap-0.5 text-sm">
        <button
          type="button"
          className="mr-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
          aria-label="Back one level"
          onClick={() => onNavigate(parentPath)}
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        {items.map((item, index) => {
          if (item.isRoot) {
            return (
              <span key="root" className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => onNavigate([])}
                  className="font-medium text-muted-foreground hover:text-foreground"
                >
                  {item.label}
                </button>
              </span>
            );
          }

          const isLast = index === items.length - 1;

          return (
            <span key={item.path.join('/')} className="flex items-center gap-0.5">
              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/70" />
              {isLast ? (
                <span className={cn('font-semibold', accentClassName ?? 'text-primary')}>{item.label}</span>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate(item.path)}
                  className="font-medium text-muted-foreground hover:text-foreground"
                >
                  {item.label}
                </button>
              )}
            </span>
          );
        })}
      </nav>
    );
  }

  return (
    <nav aria-label="Field path" className="flex flex-wrap items-center gap-1 text-sm">
      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        const isActive = !item.isRoot && pathsEqual(item.path, selectedPath);

        return (
          <span key={item.isRoot ? 'root' : item.path.join('/')} className="flex items-center gap-1">
            {index > 0 && <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />}
            {item.isRoot ? (
              <span className="font-medium text-muted-foreground">{item.label}</span>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate(item.path)}
                className={cn(
                  'rounded-md px-2 py-0.5 font-medium transition-colors',
                  isActive || isLast
                    ? 'bg-primary/10 text-primary ring-1 ring-primary/30'
                    : 'text-foreground hover:bg-muted',
                )}
              >
                {item.label}
              </button>
            )}
          </span>
        );
      })}
    </nav>
  );
}

export function StructureFieldBadges({
  field,
}: {
  field: { required?: boolean; isArray?: boolean; type: string; fields?: unknown[] };
}) {
  const nestedCount = field.type === 'object' ? (field.fields?.length ?? 0) : 0;

  return (
    <span className="flex shrink-0 items-center gap-1">
      {field.required && (
        <Badge variant="outline" className="gap-0.5 px-1.5 text-[10px] text-primary">
          <Star className="h-2.5 w-2.5 fill-current" />
          req
        </Badge>
      )}
      {field.isArray && (
        <Badge variant="outline" className="px-1.5 text-[10px]">
          many
        </Badge>
      )}
      {field.type === 'object' && nestedCount > 0 && (
        <Badge variant="outline" className="gap-0.5 px-1.5 text-[10px]">
          {'{ }'} {nestedCount}
        </Badge>
      )}
    </span>
  );
}

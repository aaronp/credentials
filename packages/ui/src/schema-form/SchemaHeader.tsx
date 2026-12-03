import { Copy } from 'lucide-react';
import type { MouseEvent, ReactNode } from 'react';
import { Button } from '../components/ui/button.js';
import { cn } from '../lib/utils.js';
import { VisualSchema } from '../components/ui/visual-schema.js';

/** Middle-elided id for compact headers (e.g. `sha256:3f9a1c…b27e`). */
export function truncateSchemaId(id: string): string {
  if (id.length <= 20) return id;
  return `${id.slice(0, 13)}…${id.slice(-4)}`;
}

export type SchemaHeaderProps = {
  readonly title: string;
  /** Seed for VisualSchema — typically schema id or title. */
  readonly avatarSeed: string;
  readonly schemaId?: string | null;
  readonly description?: string | null;
  readonly avatarSize?: number;
  readonly titleClassName?: string;
  readonly descriptionClassName?: string;
  readonly titleTestId?: string;
  /** When true, copy clicks do not bubble (e.g. selectable table rows / panels). */
  readonly stopPropagationOnCopy?: boolean;
  readonly className?: string;
  readonly trailing?: ReactNode;
};

export function SchemaHeader({
  title,
  avatarSeed,
  schemaId,
  description,
  avatarSize = 40,
  titleClassName = 'text-lg font-semibold truncate',
  descriptionClassName = 'mt-1 truncate text-xs text-muted-foreground',
  titleTestId,
  stopPropagationOnCopy = false,
  className,
  trailing,
}: SchemaHeaderProps) {
  const copyId = (event?: MouseEvent) => {
    if (stopPropagationOnCopy) event?.stopPropagation();
    if (schemaId) void navigator.clipboard?.writeText(schemaId);
  };

  return (
    <div className={cn('flex min-w-0 items-start gap-3', className)}>
      <VisualSchema value={avatarSeed} size={avatarSize} className="flex-shrink-0" />
      <div className="min-w-0 flex-1">
        <div className={cn('flex min-w-0 items-start gap-2', trailing && 'justify-between')}>
          <h2 className={cn('min-w-0', titleClassName)} data-testid={titleTestId}>
            {title}
          </h2>
          {trailing}
        </div>
        {schemaId ? (
          <div className="mt-0.5 flex min-w-0 items-center gap-1">
            <button
              type="button"
              className="min-w-0 truncate text-left font-mono text-xs text-muted-foreground hover:text-foreground"
              title={schemaId}
              data-schema-id={schemaId}
              onClick={copyId}
            >
              {truncateSchemaId(schemaId)}
            </button>
            <Button
              variant="ghost"
              size="icon"
              className="h-5 w-5 flex-shrink-0"
              title="Copy id"
              onClick={copyId}
            >
              <Copy className="h-3 w-3" />
            </Button>
          </div>
        ) : null}
        {description ? <p className={descriptionClassName}>{description}</p> : null}
      </div>
    </div>
  );
}

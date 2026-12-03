import type { CredentialScope, OverviewLayout } from '../../types.js';
import type { ReactNode } from 'react';

const LAYOUT_ICONS: Record<OverviewLayout, ReactNode> = {
  carousel: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <rect x="5" y="3.5" width="6" height="9" rx="1.4" stroke="currentColor" strokeWidth="1.3" />
      <path d="M2.5 5.5v5M13.5 5.5v5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  ),
  icons: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1.1" stroke="currentColor" strokeWidth="1.3" />
      <rect x="9" y="2.5" width="4.5" height="4.5" rx="1.1" stroke="currentColor" strokeWidth="1.3" />
      <rect x="2.5" y="9" width="4.5" height="4.5" rx="1.1" stroke="currentColor" strokeWidth="1.3" />
      <rect x="9" y="9" width="4.5" height="4.5" rx="1.1" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  ),
  stack: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <rect x="3" y="2.5" width="10" height="4" rx="1.2" stroke="currentColor" strokeWidth="1.3" />
      <rect x="3" y="6.5" width="10" height="4" rx="1.2" stroke="currentColor" strokeWidth="1.3" />
      <path d="M4.5 12.5h7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" opacity=".5" />
    </svg>
  ),
  list: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M3 4.5h10M3 8h10M3 11.5h10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  ),
};

const LAYOUTS: { id: OverviewLayout; label: string }[] = [
  { id: 'carousel', label: 'Carousel' },
  { id: 'icons', label: 'Icons' },
  { id: 'stack', label: 'Wallet stack' },
  { id: 'list', label: 'List' },
];

type Props = {
  readonly scope: CredentialScope;
  readonly onScope: (scope: CredentialScope) => void;
  readonly layout: OverviewLayout;
  readonly onLayout: (layout: OverviewLayout) => void;
  readonly count: number;
  readonly statusF: string;
  readonly onStatusF: (status: string) => void;
  readonly statuses: readonly string[];
};

const SCOPES: { id: CredentialScope; label: string }[] = [
  { id: 'me', label: 'Held' },
  { id: 'network', label: 'Issued' },
];

export function OverviewToolbar({ scope, onScope, layout, onLayout, count, statusF, onStatusF, statuses }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="v1-app-bar-seg" role="tablist" aria-label="Scope">
        {SCOPES.map((s) => (
          <button
            key={s.id}
            type="button"
            className="v1-app-bar-seg-btn"
            data-active={scope === s.id ? 'true' : 'false'}
            aria-label={s.label}
            onClick={() => onScope(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="v1-app-bar-seg" role="tablist" aria-label="Layout">
        {LAYOUTS.map((l) => (
          <button
            key={l.id}
            type="button"
            className="v1-app-bar-seg-btn grid h-7 w-8 place-items-center"
            data-active={layout === l.id ? 'true' : 'false'}
            title={l.label}
            aria-label={l.label}
            onClick={() => onLayout(l.id)}
          >
            {LAYOUT_ICONS[l.id]}
          </button>
        ))}
      </div>

      <select
        className="h-8 rounded-lg border bg-background px-2 text-xs"
        value={statusF}
        onChange={(e) => onStatusF(e.target.value)}
      >
        {statuses.map((s) => (
          <option key={s} value={s}>
            {s === 'Any' ? 'Any status' : s[0]?.toUpperCase() + s.slice(1)}
          </option>
        ))}
      </select>

      <span className="ml-auto text-xs text-muted-foreground">
        {count} {count === 1 ? 'credential' : 'credentials'}
      </span>
    </div>
  );
}

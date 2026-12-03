import type { CredentialScope, HolderView, OverviewLayout, WalletCredentialCard } from '../../types.js';
import type { CredentialFlipStyle } from '../card/CredentialCard.js';
import { CarouselView } from './CarouselView.js';
import { IconsView } from './IconsView.js';
import { ListView } from './ListView.js';
import { StackView } from './StackView.js';

export type CredentialsWalletOverviewProps = {
  readonly creds: readonly WalletCredentialCard[];
  readonly hasFilters: boolean;
  readonly scope: CredentialScope;
  readonly holderById: ReadonlyMap<string, HolderView>;
  readonly self: HolderView;
  readonly activeId: string | null;
  readonly onOpen: (id: string) => void;
  readonly onSelect: (id: string) => void;
  readonly onFullRecord: (id: string) => void;
  readonly flipStyle?: CredentialFlipStyle;
  readonly layout: OverviewLayout;
  readonly tagsById?: ReadonlyMap<string, readonly string[]>;
  readonly onTagClick?: (tag: string) => void;
};

export function CredentialsWalletOverview({
  creds,
  hasFilters,
  scope,
  holderById,
  self,
  activeId,
  onOpen,
  onSelect,
  onFullRecord,
  flipStyle,
  layout,
  tagsById,
  onTagClick,
}: CredentialsWalletOverviewProps) {
  return (
    <div className="ov">
      <div className="ov-body">
        {creds.length === 0 ? (
          <div className="ov-empty">
            <div className="ov-empty-mark">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <rect x="3" y="6" width="18" height="13" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
                <path d="M3 10h18" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </div>
            {!hasFilters ? (
              <div>
                {scope === 'me' ? 'No credentials held.' : 'No credentials issued.'}
              </div>
            ) : (
              <div>No credentials match these filters.</div>
            )}
          </div>
        ) : layout === 'carousel' ? (
          <CarouselView
            creds={creds}
            holderById={holderById}
            self={self}
            activeId={activeId}
            onSelect={onSelect}
            onFullRecord={onFullRecord}
            flipStyle={flipStyle}
          />
        ) : layout === 'icons' ? (
          <IconsView creds={creds} holderById={holderById} activeId={activeId} onOpen={onOpen} />
        ) : layout === 'stack' ? (
          <StackView creds={creds} holderById={holderById} onOpen={onOpen} />
        ) : (
          <ListView
            creds={creds}
            holderById={holderById}
            self={self}
            activeId={activeId}
            onOpen={onOpen}
            tagsById={tagsById}
            onTagClick={onTagClick}
          />
        )}
      </div>
    </div>
  );
}

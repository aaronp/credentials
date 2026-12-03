import type { HolderView, WalletCredentialCard } from '../../types.js';
import { fmtDate, fmtDateShort } from '../card/credential-card-utils.js';
import { StatusPill } from '../card/StatusPill.js';
import { MiniCard } from './MiniCard.js';

const EMPTY_TAGS: ReadonlyMap<string, readonly string[]> = new Map();

type Props = {
  readonly creds: readonly WalletCredentialCard[];
  readonly holderById: ReadonlyMap<string, HolderView>;
  readonly self: HolderView;
  readonly activeId: string | null;
  readonly onOpen: (id: string) => void;
  readonly tagsById?: ReadonlyMap<string, readonly string[]>;
  readonly onTagClick?: (tag: string) => void;
};

function holderInitials(name: string): string {
  return name
    .split(' ')
    .map((s) => s[0])
    .join('')
    .slice(0, 2);
}

export function ListView({ creds, holderById, self, activeId, onOpen, tagsById = EMPTY_TAGS, onTagClick }: Props) {
  return (
    <div className="ov-scroll">
      <div className="ovlist">
        {creds.map((c) => {
          const h = holderById.get(c.holderId) ?? self;
          const initials = holderInitials(h.name);
          return (
            <button
              key={c.id}
              type="button"
              className="ovrow"
              data-active={c.id === activeId ? '1' : '0'}
              onClick={() => onOpen(c.id)}
            >
              <MiniCard cred={c} holder={h} width={96} />
              <div className="ovrow-main">
                <div className="ovrow-title flex min-w-0 flex-wrap items-center gap-1.5">
                  <span className="min-w-0 truncate">{c.title}</span>
                  {(tagsById.get(c.id) ?? []).map((tag) => (
                    <span
                      key={tag}
                      data-testid={`credential-list-tag-${tag}`}
                      title={onTagClick ? `Filter by ${tag}` : undefined}
                      className={
                        onTagClick
                          ? 'inline-flex flex-shrink-0 items-center rounded-full border-0 px-2 py-0.5 font-mono text-[10.5px] underline-offset-2 hover:underline'
                          : 'inline-flex flex-shrink-0 items-center rounded-full px-2 py-0.5 font-mono text-[10.5px]'
                      }
                      style={{ background: '#F4F4F6', color: '#6A6A72' }}
                      onClick={
                        onTagClick
                          ? (e) => {
                              e.stopPropagation();
                              onTagClick(tag);
                            }
                          : undefined
                      }
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="ovrow-sub">
                  {c.issuer} · {c.category}
                </div>
              </div>
              <div className="ovrow-holder">
                <div className="ovrow-av" style={{ background: h.avatarColor }}>
                  {initials}
                </div>
                {h.name}
              </div>
              <div className="ovrow-right">
                <StatusPill status={c.status} />
                {c.issued ? <div className="ovrow-date">Issued {fmtDate(c.issued)}</div> : null}
                <div className="ovrow-date">{c.expires ? `Exp ${fmtDateShort(c.expires)}` : 'Lifetime'}</div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

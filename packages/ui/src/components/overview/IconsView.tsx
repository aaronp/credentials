import type { HolderView, WalletCredentialCard } from '../../types.js';
import { MiniCard } from './MiniCard.js';

type Props = {
  readonly creds: readonly WalletCredentialCard[];
  readonly holderById: ReadonlyMap<string, HolderView>;
  readonly activeId: string | null;
  readonly onOpen: (id: string) => void;
};

export function IconsView({ creds, holderById, activeId, onOpen }: Props) {
  return (
    <div className="ov-scroll">
      <div className="ovicons">
        {creds.map((c) => (
          <button
            key={c.id}
            type="button"
            className="ovicon"
            data-active={c.id === activeId ? '1' : '0'}
            onClick={() => onOpen(c.id)}
          >
            <MiniCard cred={c} holder={holderById.get(c.holderId)} width={230} interactive />
            <div className="ovicon-cap">
              <div className="ovicon-title">{c.title}</div>
              <div className="ovicon-sub">
                {c.issuerShort} · {c.category}
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

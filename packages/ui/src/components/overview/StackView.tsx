import type { HolderView, WalletCredentialCard } from '../../types.js';
import { MiniCard } from './MiniCard.js';

type Props = {
  readonly creds: readonly WalletCredentialCard[];
  readonly holderById: ReadonlyMap<string, HolderView>;
  readonly onOpen: (id: string) => void;
};

export function StackView({ creds, holderById, onOpen }: Props) {
  return (
    <div className="ov-stackscroll">
      <div className="ovstack">
        {creds.map((c, i) => (
          <div key={c.id} className="ovstack-item" style={{ zIndex: i }} onClick={() => onOpen(c.id)}>
            <MiniCard cred={c} holder={holderById.get(c.holderId)} width={460} />
          </div>
        ))}
      </div>
    </div>
  );
}

import type { HolderView, WalletCredentialCard } from '../../types.js';
import { CardFront } from '../card/CardFront.js';
import { CredentialCard } from '../card/CredentialCard.js';

const CARD_WIDTH = 600;
const CARD_HEIGHT = 380;

type Props = {
  readonly cred: WalletCredentialCard;
  readonly holder: HolderView | undefined;
  readonly width: number;
  readonly interactive?: boolean;
};

export function MiniCard({ cred, holder, width, interactive = false }: Props) {
  const scale = width / CARD_WIDTH;
  const live = interactive && holder !== undefined;

  return (
    <div
      className="ovmini"
      data-live={live ? '1' : '0'}
      style={{ width: `${width}px`, height: `${CARD_HEIGHT * scale}px` }}
    >
      <div
        className="ovmini-scale"
        style={{ width: `${CARD_WIDTH}px`, height: `${CARD_HEIGHT}px`, transform: `scale(${scale})` }}
      >
        {live && holder ? (
          <CredentialCard
            cred={cred}
            holder={holder}
            flipped={false}
            interactive={true}
            frontOnly={true}
            flipStyle="3d"
          />
        ) : (
          <div className="ovmini-face">{holder ? <CardFront cred={cred} holder={holder} /> : null}</div>
        )}
      </div>
    </div>
  );
}

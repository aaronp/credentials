import type { WalletCredentialCard } from '../../types.js';
import { renderBadgeStudioSvg, resolveBadgeStudioDoc } from '../designer/badge-studio/index.js';

type Props = {
  readonly cred: WalletCredentialCard;
};

/** Badge emblem graphics — label text on the card is still rendered by FieldCanvas. */
export function BadgeEmblem({ cred }: Props) {
  const doc = resolveBadgeStudioDoc(cred.badgeOptions, cred.styleVariant, cred.accent);
  const svg = renderBadgeStudioSvg(doc, cred.credentialId || 'badge');
  return (
    <div
      className="bdg-svg"
      style={{ width: '100%', height: '100%', lineHeight: 0 }}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: SVG from our badge renderer, not user HTML
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

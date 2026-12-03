import type { HolderView, WalletCredentialCard } from '../../types.js';
import { Effect } from '../effects/Effect.js';
import { FieldCanvas, type FieldDesignerProps } from '../fields/FieldCanvas.js';
import { Artwork } from './artwork/Artwork.js';
import { type CardPhotoDesignerProps, CardPhotoLayer } from './artwork/CardPhotoLayer.js';
import { hasCardPhotoImage } from './artwork/card-photo-settings.js';
import { isStaticArtwork } from './artwork/static-artwork-defaults.js';
import { LIGHT_ARTWORKS } from './credential-card-utils.js';

type Props = {
  readonly cred: WalletCredentialCard;
  readonly holder: HolderView;
  readonly designer?: FieldDesignerProps;
  readonly photoDesigner?: CardPhotoDesignerProps;
};

export function CardFront({ cred, holder, designer, photoDesigner }: Props) {
  const light = LIGHT_ARTWORKS.has(cred.artwork);
  const staticOverlay = isStaticArtwork(cred.artwork) && hasCardPhotoImage(cred.artworkOptions);

  return (
    <div className="cc-face cc-front" data-light={light ? '1' : '0'} data-effect={cred.effect ?? 'none'}>
      <Artwork kind={cred.artwork} accent={cred.accent} seed={cred.id} options={cred.artworkOptions} />
      {staticOverlay && <CardPhotoLayer options={cred.artworkOptions} mode="overlay" designer={photoDesigner} />}
      {cred.effect && cred.effect !== 'none' && (
        <Effect kind={cred.effect} accent={cred.accent} seed={cred.id} opts={cred.effectOptions} />
      )}
      <FieldCanvas cred={cred} holder={holder} designer={designer} />
      <div className="cc-gloss" aria-hidden="true" />
    </div>
  );
}

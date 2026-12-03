import type { CredentialStyle } from '../../types.js';
import type { ComponentType } from 'react';
import type { CardPhotoDesignerProps } from '../card/artwork/CardPhotoLayer.js';
import { CardFront } from '../card/CardFront.js';
import type { FieldDesignerProps } from '../fields/FieldCanvas.js';
import { BadgeFront } from './BadgeFront.js';
import { CertificateFront } from './CertificateFront.js';
import { ImageFront } from './ImageFront.js';
import { NameBadgeFront } from './NameBadgeFront.js';
import { NoteFront } from './NoteFront.js';
import { TicketFront } from './TicketFront.js';
import type { CredentialFaceProps } from './types.js';

const STYLE_MAP: Partial<Record<CredentialStyle, ComponentType<CredentialFaceProps>>> = {
  certificate: CertificateFront,
  note: NoteFront,
  namebadge: NameBadgeFront,
  badge: BadgeFront,
  ticket: TicketFront,
  image: ImageFront,
};

export function CredentialFront({
  cred,
  holder,
  designer,
  photoDesigner,
}: CredentialFaceProps & { designer?: FieldDesignerProps; photoDesigner?: CardPhotoDesignerProps }) {
  const style = cred.style ?? 'card';
  if (style === 'card' || !STYLE_MAP[style]) {
    return <CardFront cred={cred} holder={holder} designer={designer} photoDesigner={photoDesigner} />;
  }
  const T = STYLE_MAP[style]!;
  return <T cred={cred} holder={holder} designer={designer} />;
}

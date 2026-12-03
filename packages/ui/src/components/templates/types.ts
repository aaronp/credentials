import type { HolderView, WalletCredentialCard } from '../../types.js';
import type { FieldDesignerProps } from '../fields/FieldCanvas.js';

export type CredentialFaceProps = {
  readonly cred: WalletCredentialCard;
  readonly holder: HolderView;
  readonly designer?: FieldDesignerProps;
};

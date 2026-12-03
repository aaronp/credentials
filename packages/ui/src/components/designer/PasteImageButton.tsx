import { type ClipboardEvent as ReactClipboardEvent, useCallback, useState } from 'react';
import {
  compressImageFileToDataUrl,
  imageFileFromDataTransfer,
  PASTED_IMAGE_FILENAME,
  readImageFileFromClipboard,
} from '../card/artwork/card-image-utils.js';
import { ImageFxIconButton } from './ImageFxIconButton.js';

export function PasteImageButton({
  disabled,
  onPick,
}: {
  readonly disabled?: boolean;
  readonly onPick: (dataUrl: string, name?: string) => void;
}) {
  const [busy, setBusy] = useState(false);

  const pickFile = useCallback(
    (file: File) => {
      setBusy(true);
      void compressImageFileToDataUrl(file)
        .then((dataUrl) => onPick(dataUrl, file.name || PASTED_IMAGE_FILENAME))
        .catch(() => undefined)
        .finally(() => setBusy(false));
    },
    [onPick],
  );

  const handleClick = () => {
    setBusy(true);
    void readImageFileFromClipboard()
      .then((file) => {
        if (file) pickFile(file);
        else setBusy(false);
      })
      .catch(() => setBusy(false));
  };

  return (
    <ImageFxIconButton
      title={busy ? 'Processing image…' : 'Paste image from clipboard'}
      disabled={disabled || busy}
      onClick={handleClick}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="8" y="2" width="8" height="4" rx="1" stroke="currentColor" strokeWidth="1.6" />
        <rect x="5" y="4" width="14" height="16" rx="2" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    </ImageFxIconButton>
  );
}

/** Handle ⌘V / Ctrl+V when the image row is focused. */
export function handleImagePasteEvent(
  event: ReactClipboardEvent<HTMLElement>,
  onPick: (dataUrl: string, name?: string) => void,
): boolean {
  const file = imageFileFromDataTransfer(event.clipboardData);
  if (!file) return false;
  event.preventDefault();
  void compressImageFileToDataUrl(file)
    .then((dataUrl) => onPick(dataUrl, file.name || PASTED_IMAGE_FILENAME))
    .catch(() => undefined);
  return true;
}

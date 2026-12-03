import { useRef, useState } from 'react';
import { compressImageFileToDataUrl } from '../card/artwork/card-image-utils.js';
import { ImageFxIconButton } from './ImageFxIconButton.js';

export function ImageUploadButton({
  hasImage,
  onPick,
  label,
}: {
  readonly hasImage: boolean;
  readonly onPick: (dataUrl: string, name?: string) => void;
  readonly label?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const tooltip = label ?? (busy ? 'Processing image…' : hasImage ? 'Replace image' : 'Upload image');

  const handleFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file?.type.startsWith('image/')) return;
    setBusy(true);
    void compressImageFileToDataUrl(file)
      .then((dataUrl) => onPick(dataUrl, file.name))
      .catch(() => undefined)
      .finally(() => setBusy(false));
    event.target.value = '';
  };

  return (
    <>
      <ImageFxIconButton title={tooltip} disabled={busy} onClick={() => inputRef.current?.click()}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="8.5" cy="9.5" r="1.6" stroke="currentColor" strokeWidth="1.4" />
          <path
            d="M4 17l5-5 4 4 3-3 4 4"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </ImageFxIconButton>
      <input ref={inputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFile} />
    </>
  );
}

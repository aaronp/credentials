/** Shared image compress + clipboard helpers (credentials, share, profile). */

/** Max upload size before compression (large files are resized next). */
export const IMAGE_PICK_MAX_INPUT_BYTES = 25 * 1024 * 1024;

/** Long-edge cap after compression. */
export const IMAGE_PICK_MAX_DIMENSION = 1280;

export const IMAGE_PICK_JPEG_QUALITY = 0.82;

/** @deprecated Prefer IMAGE_PICK_MAX_INPUT_BYTES */
export const CARD_IMAGE_MAX_INPUT_BYTES = IMAGE_PICK_MAX_INPUT_BYTES;
/** @deprecated Prefer IMAGE_PICK_MAX_DIMENSION */
export const CARD_IMAGE_MAX_DIMENSION = IMAGE_PICK_MAX_DIMENSION;
/** @deprecated Prefer IMAGE_PICK_JPEG_QUALITY */
export const CARD_IMAGE_JPEG_QUALITY = IMAGE_PICK_JPEG_QUALITY;

export type ImagePickFileError = { kind: 'invalid-type' } | { kind: 'too-large'; maxBytes: number };
/** @deprecated Prefer ImagePickFileError */
export type CardImageFileError = ImagePickFileError;

export function validateImagePickFile(file: File): ImagePickFileError | null {
  if (!file.type.startsWith('image/')) return { kind: 'invalid-type' };
  if (file.size > IMAGE_PICK_MAX_INPUT_BYTES) {
    return { kind: 'too-large', maxBytes: IMAGE_PICK_MAX_INPUT_BYTES };
  }
  return null;
}

/** @deprecated Prefer validateImagePickFile */
export const validateCardImageFile = validateImagePickFile;

function drawToCanvas(img: HTMLImageElement, maxDim: number, quality = IMAGE_PICK_JPEG_QUALITY): string {
  let { width, height } = img;
  if (width > maxDim || height > maxDim) {
    const scale = maxDim / Math.max(width, height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to process image');
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', quality);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = src;
  });
}

/** Resize and compress an uploaded image for embedded storage. */
export function compressImageFileToDataUrl(file: File, maxDim = IMAGE_PICK_MAX_DIMENSION): Promise<string> {
  const err = validateImagePickFile(file);
  if (err?.kind === 'invalid-type') return Promise.reject(new Error('Please choose an image file.'));
  if (err?.kind === 'too-large') {
    return Promise.reject(new Error(`Image must be under ${Math.round(err.maxBytes / (1024 * 1024))} MB.`));
  }
  const objectUrl = URL.createObjectURL(file);
  return loadImage(objectUrl)
    .then((img) => {
      URL.revokeObjectURL(objectUrl);
      return drawToCanvas(img, maxDim);
    })
    .catch((e) => {
      URL.revokeObjectURL(objectUrl);
      throw e;
    });
}

/** Re-compress an existing data URL (e.g. camera capture / QR artwork). */
export function compressDataUrl(
  dataUrl: string,
  maxDim = IMAGE_PICK_MAX_DIMENSION,
  quality = IMAGE_PICK_JPEG_QUALITY,
): Promise<string> {
  return loadImage(dataUrl).then((img) => drawToCanvas(img, maxDim, quality));
}

export const PASTED_IMAGE_FILENAME = 'pasted-image.png';

function imageFileFromDataTransferItems(items: DataTransferItemList): File | null {
  for (const item of items) {
    if (!item.type.startsWith('image/')) continue;
    const file = item.getAsFile();
    if (file) return file;
  }
  return null;
}

/** Read the first image from a paste or drag data transfer. */
export function imageFileFromDataTransfer(data: DataTransfer | null): File | null {
  if (!data?.items?.length) return null;
  return imageFileFromDataTransferItems(data.items);
}

const CLIPBOARD_IMAGE_MIMES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'] as const;

async function fileFromClipboardItem(item: ClipboardItem): Promise<File | null> {
  const listed = item.types.find((t) => t.startsWith('image/'));
  const candidates = listed ? [listed, ...CLIPBOARD_IMAGE_MIMES] : [...CLIPBOARD_IMAGE_MIMES];
  const tried = new Set<string>();
  for (const type of candidates) {
    if (tried.has(type)) continue;
    tried.add(type);
    try {
      const blob = await item.getType(type);
      if (blob && blob.size > 0) {
        return new File([blob], PASTED_IMAGE_FILENAME, { type: blob.type || type });
      }
    } catch {
      // mime not on this item
    }
  }
  return null;
}

/** Read the first image from the system clipboard (requires user gesture + permission). */
export async function readImageFileFromClipboard(): Promise<File | null> {
  if (typeof navigator === 'undefined' || typeof navigator.clipboard?.read !== 'function') return null;
  if (typeof document !== 'undefined' && !document.hasFocus()) {
    window.focus();
  }
  const items = await navigator.clipboard.read();
  for (const item of items) {
    const file = await fileFromClipboardItem(item);
    if (file) return file;
  }
  return null;
}

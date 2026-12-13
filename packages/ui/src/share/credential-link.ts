import type { BackOfCardCredentialData, CredentialDesign } from '../types.js';

/**
 * A test-issued credential, self-contained enough to render from a link: how it looks (design, incl. schema),
 * what it says (data) and its back-of-card metadata. Unsigned — anyone can craft one; show it as unverified.
 */
export type IssuedCredential = {
  readonly v: 1;
  readonly design: CredentialDesign;
  readonly data: Readonly<Record<string, unknown>>;
  readonly back: BackOfCardCredentialData;
};

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

async function pipe(bytes: Uint8Array<ArrayBuffer>, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

/** JSON → deflate → base64url. */
export async function encodeIssuedCredential(credential: Omit<IssuedCredential, 'v'>): Promise<string> {
  const json = JSON.stringify({ v: 1, ...credential } satisfies IssuedCredential);
  return toBase64Url(await pipe(new TextEncoder().encode(json), new CompressionStream('deflate-raw')));
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Only inline images or https: links survive decoding — a shared link is untrusted input. */
function safeImageUrl(value: unknown): string | null {
  return typeof value === 'string' && (value.startsWith('data:image/') || value.startsWith('https://')) ? value : null;
}

async function inflateJson(encoded: string): Promise<unknown> {
  try {
    const bytes = await pipe(fromBase64Url(encoded.trim()), new DecompressionStream('deflate-raw'));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new Error('This credential link is damaged or incomplete.');
  }
}

/** Shape-checks a design from a link and drops unsafe image URLs. */
function safeDesign(design: unknown): CredentialDesign {
  if (!isObject(design) || !isObject(design.display) || !Array.isArray(design.display.fields)) {
    throw new Error('Credential link has no valid design.');
  }
  const display = design.display;
  const artworkOptions = isObject(display.artworkOptions) ? display.artworkOptions : undefined;
  return {
    ...design,
    display: {
      ...display,
      styleImage: safeImageUrl(display.styleImage),
      ...(artworkOptions && 'imageUrl' in artworkOptions
        ? { artworkOptions: { ...artworkOptions, imageUrl: safeImageUrl(artworkOptions.imageUrl) } }
        : {}),
    },
  } as unknown as CredentialDesign;
}

/** base64url → inflate → JSON, with shape checks. Throws a readable Error on anything malformed. */
export async function decodeIssuedCredential(encoded: string): Promise<IssuedCredential> {
  const parsed = await inflateJson(encoded);
  if (!isObject(parsed) || parsed.v !== 1) throw new Error('Unsupported credential link version.');
  const { design, data, back } = parsed;
  if (!isObject(data)) throw new Error('Credential link has no valid data.');
  if (!isObject(back) || !isObject(back.issuer) || !isObject(back.holder) || !Array.isArray(back.signatures)) {
    throw new Error('Credential link has no valid issuance data.');
  }
  return { v: 1, design: safeDesign(design), data, back: back as unknown as BackOfCardCredentialData };
}

/** A design alone (for editor links): JSON → deflate → base64url. */
export async function encodeDesign(design: CredentialDesign): Promise<string> {
  return toBase64Url(await pipe(new TextEncoder().encode(JSON.stringify(design)), new CompressionStream('deflate-raw')));
}

/** Inverse of `encodeDesign`, with the same checks as issued links. */
export async function decodeDesign(encoded: string): Promise<CredentialDesign> {
  return safeDesign(await inflateJson(encoded));
}

/** How a share link presents its credential: with banner + controls, or the card alone; and how big. */
export type ShareView = { readonly layout: 'framed' | 'card'; readonly size: 'fill' | 'large' | 'actual' };
export const DEFAULT_SHARE_VIEW: ShareView = { layout: 'framed', size: 'large' };

/** `<encoded>&layout=…&size=…` — base64url never contains `&`, so the options split off cleanly. */
export function withShareView(encoded: string, view: ShareView): string {
  return `${encoded}&layout=${view.layout}&size=${view.size}`;
}

/** Inverse of `withShareView`; a bare encoded credential (older links) gets the default view. */
export function parseSharePayload(payload: string): { readonly encoded: string; readonly view: ShareView } {
  const [encoded = '', ...rest] = payload.split('&');
  const params = new URLSearchParams(rest.join('&'));
  const size = params.get('size');
  return {
    encoded,
    view: {
      layout: params.get('layout') === 'card' ? 'card' : 'framed',
      size: size === 'fill' || size === 'actual' ? size : DEFAULT_SHARE_VIEW.size,
    },
  };
}

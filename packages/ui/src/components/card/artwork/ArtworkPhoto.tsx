import { CardPhotoLayer } from './CardPhotoLayer.js';

type Props = {
  readonly options?: Readonly<Record<string, unknown>>;
};

export function ArtworkPhoto({ options }: Props) {
  if (!options?.imageUrl) {
    return (
      <div className="cc-art cc-art-photo cc-art-photo-empty" aria-hidden="true">
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none">
          <rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="8.5" cy="9.5" r="1.8" stroke="currentColor" strokeWidth="1.3" />
          <path
            d="M4 17l5-5 4 4 3-3 4 4"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span>Upload an image in Artwork</span>
      </div>
    );
  }

  return (
    <div className="cc-art cc-art-photo" aria-hidden="true">
      <CardPhotoLayer options={options} mode="fill" />
    </div>
  );
}

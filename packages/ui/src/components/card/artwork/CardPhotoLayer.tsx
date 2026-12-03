import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { CARD_DESIGN_H, CARD_DESIGN_W } from '../../fields/field-defs.js';
import { type CardPhotoClip, resolveCardPhotoSettings } from './card-photo-settings.js';

export type CardPhotoDesignerProps = {
  readonly selected: boolean;
  readonly onSelect: () => void;
  readonly onDragStart: (event: ReactPointerEvent) => void;
};

type Props = {
  readonly options?: Readonly<Record<string, unknown>>;
  readonly mode: 'fill' | 'overlay';
  readonly designer?: CardPhotoDesignerProps;
};

/** Feather mask — opacity falls linearly from center to transparent at the edge. */
function photoFeatherMask(feather: number, clip: CardPhotoClip): CSSProperties | undefined {
  if (feather <= 0) return undefined;
  const fade = feather * 50;
  const opaqueUntil = Math.max(0, 100 - fade);

  if (clip === 'circle') {
    const gradient = `radial-gradient(ellipse closest-side at center, #000 ${opaqueUntil}%, transparent 100%)`;
    return { WebkitMaskImage: gradient, maskImage: gradient };
  }

  const edge = fade * 0.9;
  const horizontal = `linear-gradient(to right, transparent 0%, #000 ${edge}%, #000 ${100 - edge}%, transparent 100%)`;
  const vertical = `linear-gradient(to bottom, transparent 0%, #000 ${edge}%, #000 ${100 - edge}%, transparent 100%)`;
  return {
    WebkitMaskImage: `${horizontal}, ${vertical}`,
    maskImage: `${horizontal}, ${vertical}`,
    WebkitMaskComposite: 'source-in',
    maskComposite: 'intersect',
  };
}

export function CardPhotoLayer({ options, mode, designer }: Props) {
  const settings = resolveCardPhotoSettings(options, mode);
  if (!settings.imageUrl) return null;

  const filter =
    `hue-rotate(${settings.hue}deg) saturate(${settings.saturation}) ` +
    `brightness(${settings.brightness * settings.dim}) contrast(${settings.contrast}) ` +
    `grayscale(${settings.grayscale})`;

  const fill = mode === 'fill';

  const layerStyle = {
    '--photo-scale': settings.scale,
    '--photo-x': `${settings.offsetX}%`,
    '--photo-y': `${settings.offsetY}%`,
    opacity: settings.opacity,
  } as CSSProperties;

  const positionStyle: CSSProperties = fill
    ? {}
    : {
        left: `${(settings.x / CARD_DESIGN_W) * 100}%`,
        top: `${(settings.y / CARD_DESIGN_H) * 100}%`,
        width: `${settings.widthPct}%`,
        height: `${settings.heightPct}%`,
        transform: 'translate(-50%, -50%)',
      };

  const frameStyle: CSSProperties = {
    ...positionStyle,
    ...photoFeatherMask(settings.borderFade, settings.clip),
    ...(settings.borderWidth > 0
      ? {
          border: `${settings.borderWidth}px solid rgba(255, 255, 255, 0.92)`,
          boxSizing: 'border-box',
        }
      : {}),
  };

  return (
    <div
      className="cc-photo-layer"
      data-clip={settings.clip}
      data-fill={fill ? '1' : '0'}
      data-designer={designer ? '1' : '0'}
      style={layerStyle}
      onPointerDown={
        designer
          ? (event) => {
              event.stopPropagation();
              designer.onSelect();
              if (!fill) designer.onDragStart(event);
            }
          : undefined
      }
    >
      <div className="cc-photo-layer-frame" style={frameStyle}>
        <img className="cc-photo-layer-img" src={settings.imageUrl} alt="" draggable={false} style={{ filter }} />
      </div>
      {designer?.selected && !fill && (
        <div className="cc-photo-layer-sel" style={positionStyle} data-clip={settings.clip} aria-hidden="true" />
      )}
      {fill && <div className="cc-art-photo-scrim" />}
    </div>
  );
}

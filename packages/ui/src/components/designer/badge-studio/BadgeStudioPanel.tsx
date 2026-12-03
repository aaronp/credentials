import {
  BADGE_FONT_LABELS,
  BADGE_FONTS,
  BADGE_ICONS,
  BADGE_SHAPE_KINDS,
  type BadgeShapeKind,
  type BadgeTier,
} from './badge-studio-icons.js';
import {
  addBadgeLayer,
  applyBadgeTier,
  type BadgeLabelEffect,
  type BadgeLayer,
  type BadgeLayerType,
  type BadgeStudioDoc,
  findLayer,
  getBadgeLabelEffect,
  getBadgeLabelText,
  layerDetail,
  moveBadgeLayer,
  patchLayer,
  removeBadgeLayer,
  setBadgeLabelEffect,
  setBadgeLabelText,
  setBadgeShapeKind,
  setBadgeSymbolMode,
  setLayerLabelEffect,
  setRibbonEnabled,
  toggleBadgeLayerVisible,
} from './badge-studio-model.js';
import { shapePathD } from './badge-studio-render.js';

export type BadgeStudioMode = 'simple' | 'layers';
/** Which column(s) to render — Workbench splits simple/layers across left|right. */
export type BadgeStudioPane = 'all' | 'left' | 'right';

const FILL_TYPES = [
  { id: 'solid', label: 'Solid' },
  { id: 'linear', label: 'Linear' },
  { id: 'radial', label: 'Radial' },
  { id: 'none', label: 'Outline' },
] as const;

const TIERS: readonly { id: BadgeTier; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'bronze', label: 'Bronze' },
  { id: 'silver', label: 'Silver' },
  { id: 'gold', label: 'Gold' },
];

const ADD_TYPES: readonly { type: BadgeLayerType; label: string }[] = [
  { type: 'shape', label: 'Shape' },
  { type: 'icon', label: 'Icon' },
  { type: 'text', label: 'Text' },
  { type: 'ribbon', label: 'Ribbon' },
  { type: 'image', label: 'Image' },
];

const LABEL_EFFECTS: readonly { id: BadgeLabelEffect; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'top', label: 'Top arc' },
  { id: 'bottom', label: 'Bottom arc' },
  { id: 'full', label: 'Full circle' },
];

const TYPE_LABEL: Record<BadgeLayerType, string> = {
  shape: 'SHP',
  icon: 'ICN',
  text: 'TXT',
  ring: 'TXT',
  ribbon: 'RBN',
  image: 'IMG',
};

function ColorRow({
  label,
  value,
  onChange,
}: {
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
}) {
  return (
    <div className="dz-fxopt">
      <div className="dz-fxopt-row">
        <span className="dz-fxopt-l">{label}</span>
        <span className="dz-fxopt-v" style={{ fontFamily: 'monospace', fontSize: 11 }}>
          {value}
        </span>
      </div>
      <input type="color" value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function ShapeThumb({ kind }: { readonly kind: BadgeShapeKind }) {
  return (
    <svg viewBox="0 0 200 200" width={26} height={26} aria-hidden>
      <path d={shapePathD(kind, 92)} fill="currentColor" />
    </svg>
  );
}

function IconThumb({ name }: { readonly name: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={20}
      height={20}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      // biome-ignore lint/security/noDangerouslySetInnerHtml: icon paths are from our BADGE_ICONS map, not user HTML
      dangerouslySetInnerHTML={{ __html: BADGE_ICONS[name] ?? BADGE_ICONS.star }}
    />
  );
}

function LayerInspector({
  layer,
  doc,
  onChange,
}: {
  readonly layer: BadgeLayer;
  readonly doc: BadgeStudioDoc;
  readonly onChange: (next: BadgeStudioDoc) => void;
}) {
  const set = (patch: Partial<BadgeLayer>) => onChange(patchLayer(doc, layer.id, patch));
  const isTextish = layer.type === 'text' || layer.type === 'ring';
  const labelEffect: BadgeLabelEffect =
    layer.type === 'ring' ? layer.position : layer.type === 'text' ? 'none' : 'none';

  return (
    <div className="dz-fxopts" style={{ marginTop: 8 }}>
      <div className="dz-fxopts-h">
        {layer.type === 'shape'
          ? 'Shape layer'
          : layer.type === 'icon'
            ? 'Icon layer'
            : isTextish
              ? 'Text layer'
              : layer.type === 'ribbon'
                ? 'Ribbon layer'
                : 'Image layer'}
      </div>
      <div className="dz-fxopt">
        <div className="dz-fxopt-row">
          <span className="dz-fxopt-l">Name</span>
        </div>
        <input className="dz-fe-input" value={layer.name} onChange={(event) => set({ name: event.target.value })} />
      </div>
      {(isTextish || layer.type === 'ribbon') && (
        <div className="dz-fxopt">
          <div className="dz-fxopt-row">
            <span className="dz-fxopt-l">Text</span>
          </div>
          <input className="dz-fe-input" value={layer.text} onChange={(event) => set({ text: event.target.value })} />
        </div>
      )}
      {isTextish && (
        <>
          <div className="dz-fxopt">
            <span className="dz-fxopt-l">Effect</span>
            <div className="bs-seg" style={{ marginTop: 6 }}>
              {LABEL_EFFECTS.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  data-on={labelEffect === entry.id ? '1' : '0'}
                  onClick={() => onChange(setLayerLabelEffect(doc, layer.id, entry.id))}
                >
                  {entry.label}
                </button>
              ))}
            </div>
          </div>
          <div className="dz-fxopt">
            <div className="dz-fxopt-row">
              <span className="dz-fxopt-l">Font</span>
            </div>
            <select
              className="dz-fxopt-select"
              value={layer.font}
              style={{ fontFamily: BADGE_FONTS[layer.font] ?? BADGE_FONTS.sans }}
              onChange={(event) => set({ font: event.target.value })}
            >
              {(Object.keys(BADGE_FONTS) as (keyof typeof BADGE_FONTS)[]).map((key) => (
                <option key={key} value={key} style={{ fontFamily: BADGE_FONTS[key] }}>
                  {BADGE_FONT_LABELS[key]}
                </option>
              ))}
            </select>
          </div>
          <ColorRow label="Colour" value={layer.color} onChange={(color) => set({ color })} />
          <div className="dz-fxopt">
            <div className="dz-fxopt-row">
              <span className="dz-fxopt-l">Size</span>
              <span className="dz-fxopt-v">{layer.fontSize}</span>
            </div>
            <input
              type="range"
              min={6}
              max={48}
              step={0.5}
              value={layer.fontSize}
              className="dz-fxopt-slider"
              onChange={(event) => set({ fontSize: Number(event.target.value) })}
            />
          </div>
          <div className="dz-fxopt">
            <div className="dz-fxopt-row">
              <span className="dz-fxopt-l">Weight</span>
              <span className="dz-fxopt-v">{layer.weight}</span>
            </div>
            <input
              type="range"
              min={400}
              max={800}
              step={100}
              value={layer.weight}
              className="dz-fxopt-slider"
              onChange={(event) => set({ weight: Number(event.target.value) })}
            />
          </div>
          <div className="dz-fxopt">
            <div className="dz-fxopt-row">
              <span className="dz-fxopt-l">Tracking</span>
              <span className="dz-fxopt-v">{layer.spacing}</span>
            </div>
            <input
              type="range"
              min={0}
              max={12}
              step={0.5}
              value={layer.spacing}
              className="dz-fxopt-slider"
              onChange={(event) => set({ spacing: Number(event.target.value) })}
            />
          </div>
          {layer.type === 'ring' && (
            <div className="dz-fxopt">
              <div className="dz-fxopt-row">
                <span className="dz-fxopt-l">Radius</span>
                <span className="dz-fxopt-v">{Math.round(layer.radius)}</span>
              </div>
              <input
                type="range"
                min={30}
                max={98}
                value={layer.radius}
                className="dz-fxopt-slider"
                onChange={(event) => set({ radius: Number(event.target.value) })}
              />
            </div>
          )}
        </>
      )}
      {layer.type === 'ribbon' && (
        <div className="dz-fxopt">
          <div className="dz-fxopt-row">
            <span className="dz-fxopt-l">Font</span>
          </div>
          <select
            className="dz-fxopt-select"
            value={layer.font}
            style={{ fontFamily: BADGE_FONTS[layer.font] ?? BADGE_FONTS.sans }}
            onChange={(event) => set({ font: event.target.value })}
          >
            {(Object.keys(BADGE_FONTS) as (keyof typeof BADGE_FONTS)[]).map((key) => (
              <option key={key} value={key} style={{ fontFamily: BADGE_FONTS[key] }}>
                {BADGE_FONT_LABELS[key]}
              </option>
            ))}
          </select>
        </div>
      )}
      {layer.type === 'shape' && (
        <>
          <div className="dz-fxopt">
            <span className="dz-fxopt-l">Kind</span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 6, marginTop: 6 }}>
              {BADGE_SHAPE_KINDS.map((kind) => (
                <button
                  key={kind}
                  type="button"
                  title={kind}
                  className="bs-grid-btn"
                  data-on={layer.kind === kind ? '1' : '0'}
                  onClick={() => set({ kind })}
                >
                  <ShapeThumb kind={kind} />
                </button>
              ))}
            </div>
          </div>
          <ColorRow label="Primary" value={layer.c1} onChange={(c1) => set({ c1 })} />
          {(layer.fillType === 'linear' || layer.fillType === 'radial') && (
            <ColorRow label="Secondary" value={layer.c2} onChange={(c2) => set({ c2 })} />
          )}
          <div className="dz-fxopt">
            <div className="dz-fxopt-row">
              <span className="dz-fxopt-l">Size</span>
              <span className="dz-fxopt-v">{Math.round(layer.size)}</span>
            </div>
            <input
              type="range"
              min={6}
              max={100}
              value={layer.size}
              className="dz-fxopt-slider"
              onChange={(event) => set({ size: Number(event.target.value) })}
            />
          </div>
        </>
      )}
      {layer.type === 'icon' && (
        <>
          <div className="dz-fxopt">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: 6 }}>
              {Object.keys(BADGE_ICONS).map((name) => (
                <button
                  key={name}
                  type="button"
                  title={name}
                  className="bs-grid-btn"
                  data-on={layer.icon === name ? '1' : '0'}
                  onClick={() => set({ icon: name })}
                >
                  <IconThumb name={name} />
                </button>
              ))}
            </div>
          </div>
          <ColorRow label="Colour" value={layer.color} onChange={(color) => set({ color })} />
        </>
      )}
      {(layer.type === 'icon' || layer.type === 'image') && (
        <div className="dz-fxopt">
          <div className="dz-fxopt-row">
            <span className="dz-fxopt-l">Scale</span>
            <span className="dz-fxopt-v">{Math.round(layer.scale)}</span>
          </div>
          <input
            type="range"
            min={8}
            max={200}
            value={layer.scale}
            className="dz-fxopt-slider"
            onChange={(event) => set({ scale: Number(event.target.value) })}
          />
        </div>
      )}
      {layer.type === 'ribbon' && (
        <>
          <ColorRow label="Ribbon" value={layer.ribbonColor} onChange={(ribbonColor) => set({ ribbonColor })} />
          <ColorRow label="Text colour" value={layer.textColor} onChange={(textColor) => set({ textColor })} />
          <div className="dz-fxopt">
            <div className="dz-fxopt-row">
              <span className="dz-fxopt-l">Width</span>
              <span className="dz-fxopt-v">{Math.round(layer.width)}</span>
            </div>
            <input
              type="range"
              min={40}
              max={240}
              value={layer.width}
              className="dz-fxopt-slider"
              onChange={(event) => set({ width: Number(event.target.value) })}
            />
          </div>
        </>
      )}
      <div className="dz-fxopt">
        <div className="dz-fxopt-row">
          <span className="dz-fxopt-l">X</span>
          <span className="dz-fxopt-v">{Math.round(layer.x)}</span>
        </div>
        <input
          type="range"
          min={-80}
          max={80}
          value={layer.x}
          className="dz-fxopt-slider"
          onChange={(event) => set({ x: Number(event.target.value) })}
        />
      </div>
      <div className="dz-fxopt">
        <div className="dz-fxopt-row">
          <span className="dz-fxopt-l">Y</span>
          <span className="dz-fxopt-v">{Math.round(layer.y)}</span>
        </div>
        <input
          type="range"
          min={-80}
          max={80}
          value={layer.y}
          className="dz-fxopt-slider"
          onChange={(event) => set({ y: Number(event.target.value) })}
        />
      </div>
    </div>
  );
}

export function BadgeStudioPanel({
  doc,
  onChange,
  mode,
  selectedId,
  onSelect,
  pane = 'all',
}: {
  readonly doc: BadgeStudioDoc;
  readonly onChange: (next: BadgeStudioDoc) => void;
  readonly mode: BadgeStudioMode;
  readonly selectedId: string | null;
  readonly onSelect: (id: string | null) => void;
  readonly pane?: BadgeStudioPane;
}) {
  const showLeft = pane === 'all' || pane === 'left';
  const showRight = pane === 'all' || pane === 'right';
  const shape = findLayer(doc, 'shape');
  const icon = findLayer(doc, 'icon');
  const image = findLayer(doc, 'image');
  const ribbon = findLayer(doc, 'ribbon');
  const symbolMode: 'icon' | 'image' = image?.visible ? 'image' : 'icon';
  const isGrad = shape?.fillType === 'linear' || shape?.fillType === 'radial';
  const selected = doc.layers.find((layer) => layer.id === selectedId);
  const labelText = getBadgeLabelText(doc);
  const labelEffect = getBadgeLabelEffect(doc);

  const patchShape = (patch: Partial<NonNullable<typeof shape>>) => {
    if (!shape) return;
    onChange({ ...patchLayer(doc, shape.id, patch), tier: 'none' });
  };

  return (
    <div className="bs-panel">
      {mode === 'layers' && showLeft && (
        <>
          <div className="dz-fxopts">
            <div className="dz-fxopts-h">Layers · top → bottom</div>
            <div className="bs-layer-list">
              {[...doc.layers].reverse().map((layer) => {
                const active = layer.id === selectedId;
                return (
                  <div
                    key={layer.id}
                    className="bs-layer-row"
                    data-on={active ? '1' : '0'}
                    onClick={() => onSelect(layer.id)}
                  >
                    <button
                      type="button"
                      title="Toggle visibility"
                      onClick={(event) => {
                        event.stopPropagation();
                        onChange(toggleBadgeLayerVisible(doc, layer.id));
                      }}
                    >
                      {layer.visible === false ? '○' : '●'}
                    </button>
                    <span className="bs-layer-type">{TYPE_LABEL[layer.type]}</span>
                    <div className="bs-layer-meta" style={{ opacity: layer.visible === false ? 0.4 : 1 }}>
                      <span>{layer.name}</span>
                      <span>{layerDetail(layer)}</span>
                    </div>
                    <button
                      type="button"
                      title="Move up"
                      onClick={(event) => {
                        event.stopPropagation();
                        onChange(moveBadgeLayer(doc, layer.id, 1));
                      }}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      title="Move down"
                      onClick={(event) => {
                        event.stopPropagation();
                        onChange(moveBadgeLayer(doc, layer.id, -1));
                      }}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      title="Delete"
                      onClick={(event) => {
                        event.stopPropagation();
                        onChange(removeBadgeLayer(doc, layer.id));
                        if (selectedId === layer.id) onSelect(null);
                      }}
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="dz-fxopts" style={{ marginTop: 10 }}>
            <div className="dz-fxopts-h">Add layer</div>
            <div className="bs-add-grid">
              {ADD_TYPES.map((entry) => (
                <button
                  key={entry.type}
                  type="button"
                  onClick={() => {
                    const next = addBadgeLayer(doc, entry.type);
                    const added = next.layers[next.layers.length - 1];
                    onChange(next);
                    if (added) onSelect(added.id);
                  }}
                >
                  {entry.label}
                </button>
              ))}
            </div>
          </div>
          {pane === 'all' && selected && <LayerInspector layer={selected} doc={doc} onChange={onChange} />}
          {pane === 'all' && !selected && (
            <div className="dz-fs-empty" style={{ marginTop: 10 }}>
              Select a layer on the canvas or in the list.
            </div>
          )}
        </>
      )}

      {mode === 'layers' && showRight && pane !== 'all' && (
        <>
          {selected && <LayerInspector layer={selected} doc={doc} onChange={onChange} />}
          {!selected && <div className="dz-fs-empty">Select a layer on the canvas or in the list.</div>}
        </>
      )}

      {mode === 'simple' && showLeft && (
        <div className="dz-fxopts">
          <div className="dz-fxopts-h">Shape</div>
          <div className="dz-fxopt">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 6 }}>
              {BADGE_SHAPE_KINDS.map((kind) => {
                const active = shape?.kind === kind;
                return (
                  <button
                    key={kind}
                    type="button"
                    title={kind}
                    className="bs-grid-btn"
                    data-on={active ? '1' : '0'}
                    onClick={() => onChange(setBadgeShapeKind(doc, kind))}
                  >
                    <ShapeThumb kind={kind} />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="dz-fxopts-h">Metal tier</div>
          <div className="bs-seg" style={{ marginBottom: 10 }}>
            {TIERS.map((tier) => (
              <button
                key={tier.id}
                type="button"
                data-on={(doc.tier || 'none') === tier.id ? '1' : '0'}
                onClick={() => onChange(applyBadgeTier(doc, tier.id))}
              >
                {tier.label}
              </button>
            ))}
          </div>

          {shape && (
            <>
              <div className="dz-fxopts-h">Colours</div>
              <div className="dz-fxopt">
                <select
                  className="dz-fxopt-select"
                  value={shape.fillType}
                  onChange={(event) => patchShape({ fillType: event.target.value as typeof shape.fillType })}
                >
                  {FILL_TYPES.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {entry.label}
                    </option>
                  ))}
                </select>
              </div>
              {shape.fillType !== 'none' && (
                <ColorRow label="Primary" value={shape.c1} onChange={(c1) => patchShape({ c1 })} />
              )}
              {isGrad && <ColorRow label="Secondary" value={shape.c2} onChange={(c2) => patchShape({ c2 })} />}
              <ColorRow label="Outline" value={shape.stroke} onChange={(stroke) => patchShape({ stroke })} />
              <div className="dz-fxopt">
                <div className="dz-fxopt-row">
                  <span className="dz-fxopt-l">Outline width</span>
                  <span className="dz-fxopt-v">{Math.round(shape.strokeWidth)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={12}
                  step={0.5}
                  value={shape.strokeWidth}
                  className="dz-fxopt-slider"
                  onChange={(event) => patchShape({ strokeWidth: Number(event.target.value) })}
                />
              </div>
            </>
          )}
        </div>
      )}

      {mode === 'simple' && showRight && (
        <div className="dz-fxopts">
          <div className="dz-fxopts-h">Symbol</div>
          <div className="bs-seg" style={{ marginBottom: 10 }}>
            {(
              [
                ['icon', 'Icon'],
                ['image', 'Image'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                data-on={symbolMode === id ? '1' : '0'}
                onClick={() => onChange(setBadgeSymbolMode(doc, id))}
              >
                {label}
              </button>
            ))}
          </div>

          {symbolMode === 'icon' && (
            <>
              <div className="dz-fxopt">
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: 6 }}>
                  {Object.keys(BADGE_ICONS).map((name) => {
                    const active = (icon?.icon ?? 'star') === name;
                    return (
                      <button
                        key={name}
                        type="button"
                        title={name}
                        className="bs-grid-btn"
                        data-on={active ? '1' : '0'}
                        onClick={() => {
                          const next = setBadgeSymbolMode(doc, 'icon');
                          const layer = findLayer(next, 'icon');
                          if (!layer) return;
                          onChange(patchLayer(next, layer.id, { icon: name, visible: true }));
                        }}
                      >
                        <IconThumb name={name} />
                      </button>
                    );
                  })}
                </div>
              </div>
              {icon && (
                <ColorRow
                  label="Icon colour"
                  value={icon.color}
                  onChange={(color) => onChange(patchLayer(doc, icon.id, { color }))}
                />
              )}
            </>
          )}

          {symbolMode === 'image' && (
            <div className="dz-fxopt">
              <label className="bs-upload">
                {image?.src ? 'Replace image' : 'Upload image'}
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      const next = setBadgeSymbolMode(doc, 'image');
                      const layer = findLayer(next, 'image');
                      if (!layer) return;
                      onChange(patchLayer(next, layer.id, { src: String(reader.result ?? ''), visible: true }));
                    };
                    reader.readAsDataURL(file);
                    event.target.value = '';
                  }}
                />
              </label>
              {image && (
                <div className="dz-fxopt" style={{ marginTop: 8 }}>
                  <div className="dz-fxopt-row">
                    <span className="dz-fxopt-l">Size</span>
                    <span className="dz-fxopt-v">{Math.round(image.scale)}</span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={180}
                    step={1}
                    value={image.scale}
                    className="dz-fxopt-slider"
                    onChange={(event) => onChange(patchLayer(doc, image.id, { scale: Number(event.target.value) }))}
                  />
                </div>
              )}
            </div>
          )}

          <div className="bs-section">
            <span className="bs-section-h">Label</span>
            <input
              className="dz-fe-input"
              type="text"
              value={labelText}
              placeholder="Short label under the symbol"
              onChange={(event) => onChange(setBadgeLabelText(doc, event.target.value))}
            />
            <div className="bs-seg">
              {LABEL_EFFECTS.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  data-on={labelEffect === entry.id ? '1' : '0'}
                  onClick={() => onChange(setBadgeLabelEffect(doc, entry.id))}
                >
                  {entry.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bs-section">
            <label className="bs-section-toggle">
              <span className="bs-section-h">Ribbon banner</span>
              <input
                type="checkbox"
                checked={!!ribbon}
                onChange={(event) => onChange(setRibbonEnabled(doc, event.target.checked))}
              />
            </label>
            {ribbon && (
              <>
                <input
                  className="dz-fe-input"
                  type="text"
                  value={ribbon.text}
                  onChange={(event) => onChange(patchLayer(doc, ribbon.id, { text: event.target.value }))}
                />
                <ColorRow
                  label="Ribbon"
                  value={ribbon.ribbonColor}
                  onChange={(ribbonColor) => onChange(patchLayer(doc, ribbon.id, { ribbonColor }))}
                />
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

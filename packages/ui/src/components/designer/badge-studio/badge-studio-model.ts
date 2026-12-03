import { BADGE_SHAPE_KINDS, BADGE_TIERS, type BadgeShapeKind, type BadgeTier } from './badge-studio-icons.js';

export const BADGE_STUDIO_VERSION = 1 as const;

export type BadgeFillType = 'solid' | 'linear' | 'radial' | 'none';
export type BadgeLayerType = 'shape' | 'icon' | 'text' | 'ring' | 'ribbon' | 'image';

type LayerBase = {
  readonly id: string;
  readonly type: BadgeLayerType;
  readonly name: string;
  readonly visible: boolean;
  readonly opacity: number;
  readonly x: number;
  readonly y: number;
};

export type BadgeShapeLayer = LayerBase & {
  readonly type: 'shape';
  readonly kind: BadgeShapeKind;
  readonly size: number;
  readonly fillType: BadgeFillType;
  readonly c1: string;
  readonly c2: string;
  readonly angle: number;
  readonly stroke: string;
  readonly strokeWidth: number;
  readonly shine: boolean;
};

export type BadgeIconLayer = LayerBase & {
  readonly type: 'icon';
  readonly icon: string;
  readonly color: string;
  readonly scale: number;
  readonly iconStroke: number;
};

export type BadgeTextLayer = LayerBase & {
  readonly type: 'text';
  readonly text: string;
  readonly color: string;
  readonly fontSize: number;
  readonly weight: number;
  readonly font: string;
  readonly spacing: number;
};

export type BadgeRingLayer = LayerBase & {
  readonly type: 'ring';
  readonly text: string;
  readonly radius: number;
  readonly color: string;
  readonly fontSize: number;
  readonly weight: number;
  readonly font: string;
  readonly spacing: number;
  readonly position: 'top' | 'bottom' | 'full';
};

export type BadgeRibbonLayer = LayerBase & {
  readonly type: 'ribbon';
  readonly text: string;
  readonly width: number;
  readonly ribbonColor: string;
  readonly textColor: string;
  readonly fontSize: number;
  readonly font: string;
};

export type BadgeImageLayer = LayerBase & {
  readonly type: 'image';
  readonly src: string;
  readonly scale: number;
};

export type BadgeLayer =
  | BadgeShapeLayer
  | BadgeIconLayer
  | BadgeTextLayer
  | BadgeRingLayer
  | BadgeRibbonLayer
  | BadgeImageLayer;

/** Persisted in `CredentialDisplaySettings.badgeOptions` when style is badge. */
export type BadgeStudioDoc = {
  readonly v: typeof BADGE_STUDIO_VERSION;
  readonly name: string;
  readonly tier: BadgeTier;
  readonly layers: readonly BadgeLayer[];
};

let layerSeq = 0;
function newLayerId(): string {
  layerSeq += 1;
  return `L${Date.now().toString(36)}${layerSeq}`;
}

const DEF = {
  shape: {
    name: 'Shape',
    kind: 'circle' as BadgeShapeKind,
    size: 90,
    fillType: 'solid' as BadgeFillType,
    c1: '#3B41D1',
    c2: '#1A1A1F',
    angle: 135,
    stroke: '#1A1A1F',
    strokeWidth: 0,
    shine: false,
    x: 0,
    y: 0,
    opacity: 1,
  },
  icon: {
    name: 'Icon',
    icon: 'star',
    color: '#ffffff',
    scale: 64,
    x: 0,
    y: 0,
    iconStroke: 2,
    opacity: 1,
  },
  text: {
    name: 'Label',
    text: 'LABEL',
    color: '#ffffff',
    fontSize: 18,
    weight: 700,
    font: 'sans',
    spacing: 1,
    x: 0,
    y: 40,
    opacity: 1,
  },
  ring: {
    name: 'Ring text',
    text: 'CURVED TEXT',
    radius: 76,
    color: '#ffffff',
    fontSize: 11,
    weight: 700,
    font: 'sans',
    spacing: 3,
    position: 'top' as const,
    x: 0,
    y: 0,
    opacity: 1,
  },
  ribbon: {
    name: 'Ribbon',
    text: 'RIBBON',
    x: 0,
    y: 50,
    width: 150,
    ribbonColor: '#b3261e',
    textColor: '#ffffff',
    fontSize: 12,
    font: 'sans',
    opacity: 1,
  },
  image: {
    name: 'Image',
    src: '',
    scale: 96,
    x: 0,
    y: 0,
    opacity: 1,
  },
} as const;

type LayerOf<T extends BadgeLayerType> = Extract<BadgeLayer, { type: T }>;

function layerIdentity(patch: { readonly id?: string; readonly visible?: boolean }) {
  return { id: patch.id ?? newLayerId(), visible: patch.visible ?? true };
}

/** One factory per layer type: defaults, then the patch, then type / id / visible. */
const layerFactories: { readonly [K in BadgeLayerType]: (patch: Partial<LayerOf<K>>) => LayerOf<K> } = {
  shape: (patch) => ({ ...DEF.shape, ...patch, type: 'shape', ...layerIdentity(patch) }),
  icon: (patch) => ({ ...DEF.icon, ...patch, type: 'icon', ...layerIdentity(patch) }),
  text: (patch) => ({ ...DEF.text, ...patch, type: 'text', ...layerIdentity(patch) }),
  ring: (patch) => ({ ...DEF.ring, ...patch, type: 'ring', ...layerIdentity(patch) }),
  ribbon: (patch) => ({ ...DEF.ribbon, ...patch, type: 'ribbon', ...layerIdentity(patch) }),
  image: (patch) => ({ ...DEF.image, ...patch, type: 'image', ...layerIdentity(patch) }),
};

export function createBadgeLayer<T extends BadgeLayerType>(type: T, patch: Partial<LayerOf<T>> = {}): LayerOf<T> {
  return layerFactories[type](patch);
}

export function defaultBadgeStudioDoc(accent = '#3B41D1'): BadgeStudioDoc {
  return {
    v: BADGE_STUDIO_VERSION,
    name: 'Badge',
    tier: 'none',
    layers: [createBadgeLayer('shape', { c1: accent }), createBadgeLayer('icon', { icon: 'star' })],
  };
}

export function isBadgeStudioDoc(value: unknown): value is BadgeStudioDoc {
  if (!value || typeof value !== 'object') return false;
  const doc = value as Partial<BadgeStudioDoc>;
  return doc.v === BADGE_STUDIO_VERSION && Array.isArray(doc.layers);
}

/** Map legacy seal/star/medal `badgeOptions` into a studio document. */
export function resolveBadgeStudioDoc(
  badgeOptions: Readonly<Record<string, unknown>> | undefined,
  styleVariant: string | undefined,
  accent = '#3B41D1',
): BadgeStudioDoc {
  if (isBadgeStudioDoc(badgeOptions)) return badgeOptions;

  const type = styleVariant || 'seal';
  const base = typeof badgeOptions?.base === 'string' ? badgeOptions.base : accent;
  const inner = typeof badgeOptions?.inner === 'string' ? badgeOptions.inner : accent;
  const ribbon = typeof badgeOptions?.ribbon === 'string' ? badgeOptions.ribbon : '#b3261e';
  const textColor = typeof badgeOptions?.textColor === 'string' ? badgeOptions.textColor : '#ffffff';

  const kindByVariant: Record<string, BadgeShapeKind> = {
    seal: 'circle',
    star: 'star',
    medal: 'circle',
    shield: 'shield',
    hex: 'hexagon',
    rosette: 'rosette',
  };
  const kind = kindByVariant[type] ?? 'circle';

  const layers: BadgeLayer[] = [
    createBadgeLayer('shape', { name: 'Outer', kind, size: 92, c1: base }),
    createBadgeLayer('shape', {
      name: 'Inner',
      kind: kind === 'star' || kind === 'rosette' ? 'circle' : kind,
      size: 64,
      c1: inner,
    }),
    createBadgeLayer('icon', { icon: type === 'star' ? 'star' : 'award', color: textColor, scale: 52 }),
  ];
  if (type === 'medal') {
    layers.push(createBadgeLayer('ribbon', { ribbonColor: ribbon, text: 'AWARD', textColor: '#ffffff' }));
  }
  return { v: BADGE_STUDIO_VERSION, name: 'Badge', tier: 'none', layers };
}

export function findLayer<T extends BadgeLayerType>(
  doc: BadgeStudioDoc,
  type: T,
): Extract<BadgeLayer, { type: T }> | undefined {
  return doc.layers.find((layer): layer is Extract<BadgeLayer, { type: T }> => layer.type === type);
}

export function patchLayer(doc: BadgeStudioDoc, id: string, patch: Partial<BadgeLayer>): BadgeStudioDoc {
  return {
    ...doc,
    layers: doc.layers.map((layer) => (layer.id === id ? ({ ...layer, ...patch } as BadgeLayer) : layer)),
  };
}

export function ensureLayer<T extends BadgeLayerType>(
  doc: BadgeStudioDoc,
  type: T,
  patch: Partial<Extract<BadgeLayer, { type: T }>> = {},
): { doc: BadgeStudioDoc; layer: Extract<BadgeLayer, { type: T }> } {
  const existing = findLayer(doc, type);
  if (existing) return { doc, layer: existing };
  const layer = createBadgeLayer(type, patch);
  return { doc: { ...doc, layers: [...doc.layers, layer] }, layer };
}

export function applyBadgeTier(doc: BadgeStudioDoc, tier: BadgeTier): BadgeStudioDoc {
  if (tier === 'none') return { ...doc, tier };
  const [c1, c2, stroke] = BADGE_TIERS[tier];
  const shapes = doc.layers.filter((layer): layer is BadgeShapeLayer => layer.type === 'shape');
  const base = shapes[0];
  if (!base) return { ...doc, tier };

  let next = patchLayer(doc, base.id, {
    fillType: 'linear',
    angle: 135,
    c1,
    c2,
    stroke,
    strokeWidth: Math.max(base.strokeWidth, 2),
    shine: true,
  });
  next = { ...next, tier };

  const innerSize = shapes[1] && shapes[1].fillType !== 'none' ? shapes[1].size : 0;
  next = {
    ...next,
    layers: next.layers.map((layer) => {
      if (layer.type === 'ring' && layer.radius > innerSize) return { ...layer, color: stroke };
      if (layer.type === 'shape' && layer.fillType === 'none') return { ...layer, stroke };
      if (!innerSize && (layer.type === 'icon' || layer.type === 'text')) return { ...layer, color: stroke };
      return layer;
    }),
  };
  return next;
}

export function setBadgeShapeKind(doc: BadgeStudioDoc, kind: BadgeShapeKind): BadgeStudioDoc {
  if (!(BADGE_SHAPE_KINDS as readonly string[]).includes(kind)) {
    throw new Error(`Unsupported badge shape: ${kind}`);
  }
  const shapes = doc.layers.filter((layer): layer is BadgeShapeLayer => layer.type === 'shape');
  if (shapes.length === 0) return doc;
  const old = shapes[0].kind;
  return {
    ...doc,
    tier: 'none',
    layers: doc.layers.map((layer) => (layer.type === 'shape' && layer.kind === old ? { ...layer, kind } : layer)),
  };
}

export function setBadgeSymbolMode(doc: BadgeStudioDoc, mode: 'icon' | 'image'): BadgeStudioDoc {
  if (mode === 'image') {
    const ensured = ensureLayer(doc, 'image');
    return {
      ...ensured.doc,
      layers: ensured.doc.layers.map((layer) => {
        if (layer.type === 'image') return { ...layer, visible: true };
        if (layer.type === 'icon') return { ...layer, visible: false };
        return layer;
      }),
    };
  }
  const ensured = ensureLayer(doc, 'icon');
  return {
    ...ensured.doc,
    layers: ensured.doc.layers.map((layer) => {
      if (layer.type === 'icon') return { ...layer, visible: true };
      if (layer.type === 'image') return { ...layer, visible: false };
      return layer;
    }),
  };
}

export function setRibbonEnabled(doc: BadgeStudioDoc, on: boolean): BadgeStudioDoc {
  const ribbon = findLayer(doc, 'ribbon');
  if (on) {
    if (ribbon) return patchLayer(doc, ribbon.id, { visible: true });
    return ensureLayer(doc, 'ribbon').doc;
  }
  if (!ribbon) return doc;
  return { ...doc, layers: doc.layers.filter((layer) => layer.id !== ribbon.id) };
}

/** Simple-mode label presentation: straight text vs curved ring. */
export type BadgeLabelEffect = 'none' | 'top' | 'bottom' | 'full';

export function getBadgeLabelEffect(doc: BadgeStudioDoc): BadgeLabelEffect {
  const ring = findLayer(doc, 'ring');
  if (ring && ring.visible !== false) {
    const position = ring.position;
    if (position === 'bottom' || position === 'full' || position === 'top') return position;
    return 'top';
  }
  return 'none';
}

export function getBadgeLabelText(doc: BadgeStudioDoc): string {
  const effect = getBadgeLabelEffect(doc);
  if (effect !== 'none') return findLayer(doc, 'ring')?.text ?? '';
  return findLayer(doc, 'text')?.text ?? findLayer(doc, 'ring')?.text ?? '';
}

export function setBadgeLabelText(doc: BadgeStudioDoc, value: string): BadgeStudioDoc {
  const effect = getBadgeLabelEffect(doc);
  if (effect === 'none') {
    const ensured = ensureLayer(doc, 'text', { y: 40 });
    return patchLayer(ensured.doc, ensured.layer.id, { text: value, visible: true });
  }
  const ensured = ensureLayer(doc, 'ring', { position: effect });
  return patchLayer(ensured.doc, ensured.layer.id, { text: value, visible: true, position: effect });
}

export function setBadgeLabelEffect(doc: BadgeStudioDoc, effect: BadgeLabelEffect): BadgeStudioDoc {
  const current = getBadgeLabelText(doc);
  let next = doc;

  if (effect === 'none') {
    const textEnsured = ensureLayer(next, 'text', { y: 40 });
    next = patchLayer(textEnsured.doc, textEnsured.layer.id, { text: current, visible: true });
    const ring = findLayer(next, 'ring');
    if (ring) next = { ...next, layers: next.layers.filter((layer) => layer.id !== ring.id) };
    return next;
  }

  const ringEnsured = ensureLayer(next, 'ring', { position: effect });
  next = patchLayer(ringEnsured.doc, ringEnsured.layer.id, {
    text: current,
    visible: true,
    position: effect,
  });
  const text = findLayer(next, 'text');
  if (text) next = { ...next, layers: next.layers.filter((layer) => layer.id !== text.id) };
  return next;
}

/**
 * Convert a selected text/ring layer between straight and curved, keeping the
 * same layer id so canvas selection stays put.
 */
export function setLayerLabelEffect(doc: BadgeStudioDoc, layerId: string, effect: BadgeLabelEffect): BadgeStudioDoc {
  const layer = doc.layers.find((entry) => entry.id === layerId);
  if (!layer || (layer.type !== 'text' && layer.type !== 'ring')) return doc;

  if (effect === 'none') {
    if (layer.type === 'text') return doc;
    const next: BadgeTextLayer = {
      ...createBadgeLayer('text', {
        id: layer.id,
        name: layer.name,
        text: layer.text,
        color: layer.color,
        fontSize: layer.fontSize,
        weight: layer.weight,
        font: layer.font,
        spacing: layer.spacing,
        x: layer.x,
        y: layer.y || 40,
        opacity: layer.opacity,
        visible: layer.visible,
      }),
    };
    return { ...doc, layers: doc.layers.map((entry) => (entry.id === layerId ? next : entry)) };
  }

  if (layer.type === 'ring' && layer.position === effect) return doc;
  const next: BadgeRingLayer = {
    ...createBadgeLayer('ring', {
      id: layer.id,
      name: layer.name,
      text: layer.text,
      color: layer.color,
      fontSize: layer.fontSize,
      weight: layer.weight,
      font: layer.font,
      spacing: layer.spacing,
      position: effect,
      x: layer.x,
      y: layer.type === 'ring' ? layer.y : 0,
      opacity: layer.opacity,
      visible: layer.visible,
      radius: layer.type === 'ring' ? layer.radius : 76,
    }),
  };
  return { ...doc, layers: doc.layers.map((entry) => (entry.id === layerId ? next : entry)) };
}

export function badgeStudioToRecord(doc: BadgeStudioDoc): Record<string, unknown> {
  return { ...doc, layers: doc.layers.map((layer) => ({ ...layer })) };
}

export function addBadgeLayer(doc: BadgeStudioDoc, type: BadgeLayerType): BadgeStudioDoc {
  const layer = type === 'shape' ? createBadgeLayer('shape', { size: 60, c1: '#f3f1ea' }) : createBadgeLayer(type);
  return { ...doc, layers: [...doc.layers, layer] };
}

export function removeBadgeLayer(doc: BadgeStudioDoc, id: string): BadgeStudioDoc {
  return { ...doc, layers: doc.layers.filter((layer) => layer.id !== id) };
}

export function moveBadgeLayer(doc: BadgeStudioDoc, id: string, dir: -1 | 1): BadgeStudioDoc {
  const i = doc.layers.findIndex((layer) => layer.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= doc.layers.length) return doc;
  const layers = [...doc.layers];
  const tmp = layers[i]!;
  layers[i] = layers[j]!;
  layers[j] = tmp;
  return { ...doc, layers };
}

export function toggleBadgeLayerVisible(doc: BadgeStudioDoc, id: string): BadgeStudioDoc {
  return {
    ...doc,
    layers: doc.layers.map((layer) => (layer.id === id ? { ...layer, visible: layer.visible === false } : layer)),
  };
}

export function layerDetail(layer: BadgeLayer): string {
  if (layer.type === 'shape') return layer.kind;
  if (layer.type === 'icon') return layer.icon;
  if (layer.type === 'text' || layer.type === 'ring' || layer.type === 'ribbon') return layer.text;
  if (layer.type === 'image') return layer.src ? 'image' : 'empty';
  const unreachable: never = layer;
  throw new Error(`Unsupported badge layer: ${JSON.stringify(unreachable)}`);
}

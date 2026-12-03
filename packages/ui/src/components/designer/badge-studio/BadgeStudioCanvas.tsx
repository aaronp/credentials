import { type ReactNode, type PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from 'react';
import type { BadgeLayer, BadgeStudioDoc } from './badge-studio-model.js';
import { patchLayer } from './badge-studio-model.js';
import { renderBadgeStudioSvg } from './badge-studio-render.js';

type DragState =
  | {
      readonly type: 'move';
      readonly id: string;
      readonly sx: number;
      readonly sy: number;
      readonly ox: number;
      readonly oy: number;
      moved: boolean;
    }
  | {
      readonly type: 'resize';
      readonly id: string;
      readonly cx: number;
      readonly cy: number;
      readonly d0: number;
      readonly l0: BadgeLayer;
    };

function bbox(layer: BadgeLayer): { cx: number; cy: number; hw: number; hh: number } {
  const cx = 100 + (layer.x || 0);
  const cy = 100 + (layer.y || 0);
  if (layer.type === 'shape') {
    const sw = (layer.strokeWidth || 0) / 2;
    const kx = ({ hexagon: 0.87, shield: 0.85, roundsquare: 0.84 } as Record<string, number>)[layer.kind] || 1;
    const ky = layer.kind === 'roundsquare' ? 0.84 : 1;
    return { cx, cy, hw: layer.size * kx + sw, hh: layer.size * ky + sw };
  }
  if (layer.type === 'icon' || layer.type === 'image') return { cx, cy, hw: layer.scale / 2, hh: layer.scale / 2 };
  if (layer.type === 'text')
    return { cx, cy, hw: Math.max(24, layer.text.length * layer.fontSize * 0.32), hh: layer.fontSize * 0.62 };
  if (layer.type === 'ring') {
    const r = layer.radius + layer.fontSize * 0.6;
    return { cx, cy, hw: r, hh: r };
  }
  if (layer.type === 'ribbon') {
    const hh = Math.max(22, layer.fontSize * 2.1) / 2 + 3.5;
    return { cx, cy: cy + 3.5, hw: layer.width / 2 + 22, hh };
  }
  return { cx, cy, hw: 10, hh: 10 };
}

function handles(layer: BadgeLayer): readonly (readonly [number, number, string])[] {
  const b = bbox(layer);
  if (layer.type === 'ring') return [[b.cx + layer.radius, b.cy, 'ew-resize']];
  return [
    [b.cx - b.hw, b.cy - b.hh, 'nwse-resize'],
    [b.cx + b.hw, b.cy - b.hh, 'nesw-resize'],
    [b.cx - b.hw, b.cy + b.hh, 'nesw-resize'],
    [b.cx + b.hw, b.cy + b.hh, 'nwse-resize'],
  ];
}

export function BadgeStudioCanvas({
  doc,
  selectedId,
  onSelect,
  onChange,
  showSizes = true,
}: {
  readonly doc: BadgeStudioDoc;
  readonly selectedId: string | null;
  readonly onSelect: (id: string | null) => void;
  readonly onChange: (next: BadgeStudioDoc) => void;
  readonly showSizes?: boolean;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [guides, setGuides] = useState<{ v: boolean; h: boolean } | null>(null);
  const svg = renderBadgeStudioSvg(doc, 'edit', { withLayerIds: true });
  const selected = doc.layers.find((layer) => layer.id === selectedId && layer.visible !== false);
  const hovered = !dragRef.current && doc.layers.find((layer) => layer.id === hoverId && layer.id !== selectedId);

  const toVB = (event: { clientX: number; clientY: number }) => {
    const r = rootRef.current!.getBoundingClientRect();
    return { x: ((event.clientX - r.left) / r.width) * 200, y: ((event.clientY - r.top) / r.height) * 200 };
  };

  const hitsAt = (x: number, y: number): string[] => {
    const root = rootRef.current;
    if (!root) return [];
    const ids: string[] = [];
    document.elementsFromPoint(x, y).forEach((el) => {
      const g = el.closest?.('[data-layer]');
      if (g && root.contains(g)) {
        const id = g.getAttribute('data-layer');
        if (id && !ids.includes(id)) ids.push(id);
      }
    });
    return ids;
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const ae = document.activeElement;
      const typing = ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName);
      if (typing || !selectedId) return;
      const k = event.key.toLowerCase();
      const step = event.shiftKey ? 10 : 1;
      const delta =
        k === 'arrowleft'
          ? [-step, 0]
          : k === 'arrowright'
            ? [step, 0]
            : k === 'arrowup'
              ? [0, -step]
              : k === 'arrowdown'
                ? [0, step]
                : null;
      if (delta) {
        event.preventDefault();
        const layer = doc.layers.find((entry) => entry.id === selectedId);
        if (!layer) return;
        onChange(patchLayer(doc, selectedId, { x: (layer.x || 0) + delta[0], y: (layer.y || 0) + delta[1] }));
      } else if (k === 'delete' || k === 'backspace') {
        event.preventDefault();
        onChange({ ...doc, layers: doc.layers.filter((layer) => layer.id !== selectedId) });
        onSelect(null);
      } else if (k === 'escape') {
        onSelect(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doc, onChange, onSelect, selectedId]);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button > 0) return;
    const p = toVB(event);
    const handle = (event.target as HTMLElement).getAttribute?.('data-handle');
    if (handle && selected) {
      const [hx, hy] = handles(selected)[Number(handle)]!;
      const bb = bbox(selected);
      const cx = bb.cx;
      const cy = selected.type === 'ribbon' ? bb.cy - 3.5 : bb.cy;
      dragRef.current = {
        type: 'resize',
        id: selected.id,
        cx,
        cy,
        d0: Math.max(1, selected.type === 'ribbon' ? Math.abs(hx - cx) : Math.hypot(hx - cx, hy - cy)),
        l0: selected,
      };
      rootRef.current?.setPointerCapture(event.pointerId);
      event.preventDefault();
      return;
    }

    const hits = hitsAt(event.clientX, event.clientY);
    let id: string | null = null;
    if (event.altKey && hits.length) {
      const i = hits.indexOf(selectedId ?? '');
      id = hits[(i + 1) % hits.length] ?? null;
    } else if (hits.length) id = hits[0] ?? null;
    if (!id) {
      onSelect(null);
      return;
    }
    const layer = doc.layers.find((entry) => entry.id === id);
    if (!layer) return;
    onSelect(id);
    dragRef.current = {
      type: 'move',
      id,
      sx: p.x,
      sy: p.y,
      ox: layer.x || 0,
      oy: layer.y || 0,
      moved: false,
    };
    rootRef.current?.setPointerCapture(event.pointerId);
    event.preventDefault();
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) {
      const id = hitsAt(event.clientX, event.clientY)[0] ?? null;
      if (id !== hoverId) setHoverId(id);
      return;
    }
    const p = toVB(event);
    const round1 = (v: number) => Math.round(v * 10) / 10;
    if (drag.type === 'move') {
      if (!drag.moved && Math.abs(p.x - drag.sx) + Math.abs(p.y - drag.sy) < 1) return;
      drag.moved = true;
      let nx = Math.round(drag.ox + p.x - drag.sx);
      let ny = Math.round(drag.oy + p.y - drag.sy);
      const nextGuides = { v: false, h: false };
      if (!event.shiftKey) {
        if (Math.abs(nx) <= 3) {
          nx = 0;
          nextGuides.v = true;
        }
        if (Math.abs(ny) <= 3) {
          ny = 0;
          nextGuides.h = true;
        }
      }
      setGuides(nextGuides);
      onChange(patchLayer(doc, drag.id, { x: nx, y: ny }));
      return;
    }

    const layer = drag.l0;
    const dist = layer.type === 'ribbon' ? Math.abs(p.x - drag.cx) : Math.hypot(p.x - drag.cx, p.y - drag.cy);
    const factor = dist / drag.d0;
    const clamp = (v: number, a: number, b: number) => round1(Math.min(b, Math.max(a, v)));
    const patch =
      layer.type === 'shape'
        ? { size: clamp(layer.size * factor, 6, 100) }
        : layer.type === 'text'
          ? { fontSize: clamp(layer.fontSize * factor, 4, 72) }
          : layer.type === 'ring'
            ? { radius: clamp(layer.radius * factor, 16, 100) }
            : layer.type === 'ribbon'
              ? { width: clamp(layer.width * factor, 40, 240) }
              : { scale: clamp(('scale' in layer ? layer.scale : 64) * factor, 8, 200) };
    onChange(patchLayer(doc, drag.id, patch));
  };

  const onPointerUp = () => {
    dragRef.current = null;
    setGuides(null);
  };

  const unit = 1;
  const overlayKids: ReactNode[] = [];
  if (hovered) {
    const bb = bbox(hovered);
    overlayKids.push(
      <rect
        key="hov"
        x={bb.cx - bb.hw}
        y={bb.cy - bb.hh}
        width={bb.hw * 2}
        height={bb.hh * 2}
        fill="none"
        stroke="#3B41D1"
        strokeWidth={unit}
        opacity={0.5}
      />,
    );
  }
  if (guides?.v)
    overlayKids.push(<line key="gv" x1={100} y1={-20} x2={100} y2={220} stroke="#E0457B" strokeWidth={unit} />);
  if (guides?.h)
    overlayKids.push(<line key="gh" x1={-20} y1={100} x2={220} y2={100} stroke="#E0457B" strokeWidth={unit} />);
  if (selected) {
    const bb = bbox(selected);
    if (selected.type === 'ring') {
      overlayKids.push(
        <circle
          key="rg"
          cx={100 + (selected.x || 0)}
          cy={100 + (selected.y || 0)}
          r={selected.radius}
          fill="none"
          stroke="#3B41D1"
          strokeWidth={unit}
          strokeDasharray={`${3 * unit} ${3 * unit}`}
          opacity={0.6}
        />,
      );
    }
    overlayKids.push(
      <rect
        key="sel"
        x={bb.cx - bb.hw}
        y={bb.cy - bb.hh}
        width={bb.hw * 2}
        height={bb.hh * 2}
        fill="none"
        stroke="#3B41D1"
        strokeWidth={1.5 * unit}
        strokeDasharray={`${5 * unit} ${3 * unit}`}
      />,
    );
    const hs = 10 * unit;
    handles(selected).forEach(([x, y, cursor], i) => {
      overlayKids.push(
        <rect
          key={`h${i}`}
          data-handle={String(i)}
          x={x - hs / 2}
          y={y - hs / 2}
          width={hs}
          height={hs}
          rx={2 * unit}
          fill="#fff"
          stroke="#3B41D1"
          strokeWidth={1.5 * unit}
          style={{ pointerEvents: 'all', cursor }}
        />,
      );
    });
  }

  const mini = (size: number, dark: boolean) => (
    <div
      className="bs-size-chip"
      data-dark={dark ? '1' : '0'}
      style={{ width: size, height: size }}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: SVG from our badge renderer, not user HTML
      dangerouslySetInnerHTML={{ __html: renderBadgeStudioSvg(doc, `s${size}${dark ? 'd' : 'l'}`) }}
    />
  );

  return (
    <div className="bs-stage">
      <div className="bs-stage-canvas">
        <div
          ref={rootRef}
          className="bs-canvas"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onPointerLeave={() => {
            if (!dragRef.current) setHoverId(null);
          }}
        >
          {/* biome-ignore lint/security/noDangerouslySetInnerHtml: SVG from our badge renderer, not user HTML */}
          <div className="bs-canvas-svg" dangerouslySetInnerHTML={{ __html: svg }} />
          <svg className="bs-canvas-overlay" viewBox="0 0 200 200">
            {overlayKids}
          </svg>
        </div>
        <p className="bs-stage-hint">
          Click to select · Alt-click cycles layers · Drag to move · Arrows nudge · Delete removes
        </p>
        {showSizes && (
          <div className="bs-size-row">
            <span className="bs-size-label">On a profile</span>
            <div className="bs-size-group" data-dark="0">
              {mini(40, false)}
              {mini(24, false)}
            </div>
            <div className="bs-size-group" data-dark="1">
              {mini(40, true)}
              {mini(24, true)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

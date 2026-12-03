import { describe, expect, test } from 'bun:test';
import {
  applyBadgeTier,
  defaultBadgeStudioDoc,
  getBadgeLabelEffect,
  getBadgeLabelText,
  isBadgeStudioDoc,
  resolveBadgeStudioDoc,
  setBadgeLabelEffect,
  setBadgeLabelText,
  setBadgeShapeKind,
  setLayerLabelEffect,
} from '../badge-studio-model.js';
import { renderBadgeStudioSvg } from '../badge-studio-render.js';

describe('badge studio model', () => {
  test('default doc is studio v1 with shape + icon', () => {
    // setup: blank studio badge
    const doc = defaultBadgeStudioDoc('#326CE5');

    // call our method under test
    expect(isBadgeStudioDoc(doc)).toBe(true);

    // assertions: shape uses accent, icon present
    expect(doc.v).toBe(1);
    expect(doc.layers.some((layer) => layer.type === 'shape' && layer.c1 === '#326CE5')).toBe(true);
    expect(doc.layers.some((layer) => layer.type === 'icon')).toBe(true);
  });

  test('legacy seal badgeOptions migrate into studio layers', () => {
    // setup: old seal options
    const legacy = { base: '#1565C0', inner: '#42A5F5', ring: null, textColor: '#ffffff' };

    // call our method under test
    const doc = resolveBadgeStudioDoc(legacy, 'seal', '#FF9900');

    // assertions: studio doc with migrated colours
    expect(isBadgeStudioDoc(doc)).toBe(true);
    expect(doc.layers[0]?.type).toBe('shape');
    expect(doc.layers[0] && doc.layers[0].type === 'shape' && doc.layers[0].c1).toBe('#1565C0');
  });

  test('render produces svg markup', () => {
    // setup
    const doc = defaultBadgeStudioDoc();

    // call our method under test
    const svg = renderBadgeStudioSvg(doc, 't');

    // assertions
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('viewBox="0 0 200 200"');
    expect(svg).toContain('<path');
  });

  test('shape kind + gold tier update layers', () => {
    // setup
    let doc = defaultBadgeStudioDoc();

    // call our method under test
    doc = setBadgeShapeKind(doc, 'shield');
    doc = applyBadgeTier(doc, 'gold');

    // assertions
    const shape = doc.layers.find((layer) => layer.type === 'shape');
    expect(shape?.type === 'shape' && shape.kind).toBe('shield');
    expect(doc.tier).toBe('gold');
    expect(shape?.type === 'shape' && shape.fillType).toBe('linear');
  });

  test('merged label switches between straight and curved effects', () => {
    // setup
    let doc = defaultBadgeStudioDoc();
    doc = setBadgeLabelText(doc, 'FOUNDER');

    // call our method under test
    expect(getBadgeLabelEffect(doc)).toBe('none');
    doc = setBadgeLabelEffect(doc, 'full');

    // assertions: text carried onto ring; straight text removed
    expect(getBadgeLabelEffect(doc)).toBe('full');
    expect(getBadgeLabelText(doc)).toBe('FOUNDER');
    expect(doc.layers.some((layer) => layer.type === 'ring' && layer.position === 'full')).toBe(true);
    expect(doc.layers.some((layer) => layer.type === 'text')).toBe(false);

    doc = setBadgeLabelEffect(doc, 'none');
    expect(getBadgeLabelEffect(doc)).toBe('none');
    expect(getBadgeLabelText(doc)).toBe('FOUNDER');
    expect(doc.layers.some((layer) => layer.type === 'text')).toBe(true);
    expect(doc.layers.some((layer) => layer.type === 'ring')).toBe(false);
  });

  test('layer label effect keeps id when converting text to ring', () => {
    // setup
    let doc = defaultBadgeStudioDoc();
    doc = setBadgeLabelText(doc, 'What');
    const text = doc.layers.find((layer) => layer.type === 'text');
    expect(text).toBeDefined();

    // call our method under test
    doc = setLayerLabelEffect(doc, text!.id, 'top');

    // assertions: same id, now a ring
    const converted = doc.layers.find((layer) => layer.id === text!.id);
    expect(converted?.type).toBe('ring');
    expect(converted?.type === 'ring' && converted.position).toBe('top');
    expect(converted?.type === 'ring' && converted.text).toBe('What');
  });
});
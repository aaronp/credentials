import { describe, expect, test } from 'bun:test';
import { defaultBadgeStudioDoc, setBadgeShapeKind } from '../badge-studio-model.js';

describe('badge studio history helpers', () => {
  test('shape edits produce distinct docs for undo stack', () => {
    // setup
    const a = defaultBadgeStudioDoc();
    // call our method under test
    const b = setBadgeShapeKind(a, 'shield');
    // assertions: undo/redo needs distinct snapshots
    expect(JSON.stringify(a)).not.toBe(JSON.stringify(b));
    expect(b.layers.some((layer) => layer.type === 'shape' && layer.kind === 'shield')).toBe(true);
  });
});

import { describe, expect, test } from 'bun:test';
import { shareScale } from '../share/IssuedCredentialView.js';

const roomy = { width: 2000, height: 1000 };

describe('shareScale', () => {
  test('actual is always 1:1', () => {
    expect(shareScale({ layout: 'card', size: 'actual' }, false, { width: 300, height: 300 })).toBe(1);
  });

  test('large caps at 960px (card) and 640px (badge), and shrinks to fit narrow screens', () => {
    expect(shareScale({ layout: 'card', size: 'large' }, false, roomy)).toBe(960 / 640);
    expect(shareScale({ layout: 'card', size: 'large' }, true, roomy)).toBe(640 / 360);
    expect(shareScale({ layout: 'card', size: 'large' }, false, { width: 320, height: 800 })).toBe(0.5);
  });

  test('fill is limited by height on wide screens, leaving room for the framed chrome', () => {
    // card only: 1000px tall → width = 1000 * the card's 600/380 aspect
    expect(shareScale({ layout: 'card', size: 'fill' }, false, roomy)).toBeCloseTo((1000 * 600) / 380 / 640);
    // framed: 140px less height
    expect(shareScale({ layout: 'framed', size: 'fill' }, false, roomy)).toBeCloseTo((860 * 600) / 380 / 640);
    // narrow: width wins
    expect(shareScale({ layout: 'card', size: 'fill' }, false, { width: 640, height: 2000 })).toBe(1);
  });
});

import { describe, expect, test } from 'bun:test';
import { isLiveArtwork } from '../types.js';
import { liveArtworkDefaultOptions, resolveLiveArtworkSettings } from '../components/card/artwork/live/live-artwork-defaults.js';

describe('live artwork defaults', () => {
  test('isLiveArtwork recognizes live backgrounds including card effects', () => {
    expect(isLiveArtwork('nebula')).toBe(true);
    expect(isLiveArtwork('flux')).toBe(true);
    expect(isLiveArtwork('wheat')).toBe(true);
    expect(isLiveArtwork('tree')).toBe(true);
    expect(isLiveArtwork('matte')).toBe(false);
  });

  test('resolveLiveArtworkSettings defaults card-effect params', () => {
    // setup: wheat artwork with one override
    const options = { ...liveArtworkDefaultOptions('wheat'), params: { wind: 1.5 } };

    // call our method under test
    const settings = resolveLiveArtworkSettings('wheat', options);

    // assertions: override kept, sibling defaults present, 5-stop palette
    expect(settings.params.wind).toBe(1.5);
    expect(settings.params.horH).toBeCloseTo(0.44);
    expect(settings.colors).toHaveLength(5);
  });

  test('tree defaults use a light horizon stop (not a dark sky-only palette)', () => {
    // setup: fresh tree artwork defaults from the Spring palette
    const settings = resolveLiveArtworkSettings('tree', liveArtworkDefaultOptions('tree'));

    // call under test is resolve above; assertions: sky + horizon are distinct and horizon is light
    expect(settings.colors[0]).toBe('#5284D9');
    expect(settings.colors[1]).toBe('#C7E0FA');
    expect(settings.colors[2]).toBe('#47732E');
  });

  test('resolveLiveArtworkSettings merges stored params with defaults', () => {
    // setup: partial options for nebula
    const options = { ...liveArtworkDefaultOptions('nebula'), params: { density: 1.8 } };

    // call our method under test
    const settings = resolveLiveArtworkSettings('nebula', options);

    // assertions: palette intact, overridden param kept, other params defaulted
    expect(settings.colors).toHaveLength(3);
    expect(settings.params.density).toBe(1.8);
    expect(settings.params.warp).toBeGreaterThan(0);
  });

  test('resolveLiveArtworkSettings merges flux particle params', () => {
    const options = { ...liveArtworkDefaultOptions('flux'), params: { count: 2.0 } };
    const settings = resolveLiveArtworkSettings('flux', options);
    expect(settings.params.count).toBe(2.0);
    expect(settings.params.persist).toBeCloseTo(0.93);
    expect(settings.params.attract).toBeGreaterThan(0);
  });
});

import { describe, expect, test } from 'bun:test';
import { resolveCardPhotoSettings, cardPhotoResetAdjustments } from '../components/card/artwork/card-photo-settings.js';

describe('card photo settings', () => {
  test('fill mode is used for legacy photo artwork without overlay sizing', () => {
    const settings = resolveCardPhotoSettings({ imageUrl: 'data:image/jpeg;base64,abc' });
    expect(settings.widthPct).toBe(100);
    expect(settings.heightPct).toBe(100);
  });

  test('overlay mode keeps positioned photo defaults', () => {
    const settings = resolveCardPhotoSettings(
      { imageUrl: 'data:image/jpeg;base64,abc', widthPct: 32, heightPct: 44, x: 470, y: 190 },
      'overlay',
    );
    expect(settings.widthPct).toBe(32);
    expect(settings.clip).toBe('circle');
  });

  test('reset keeps image but restores adjustments', () => {
    const reset = cardPhotoResetAdjustments('overlay', {
      imageUrl: 'data:image/jpeg;base64,abc',
      imageName: 'photo.jpg',
      widthPct: 60,
      borderWidth: 4,
    });
    expect(reset.imageUrl).toBe('data:image/jpeg;base64,abc');
    expect(reset.imageName).toBe('photo.jpg');
    expect(reset.widthPct).toBe(32);
    expect(reset.borderWidth).toBe(0);
  });
});

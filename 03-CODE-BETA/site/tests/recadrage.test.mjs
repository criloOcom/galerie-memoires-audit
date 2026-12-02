import { describe, expect, test } from 'bun:test';
import { normaliserRecadrage } from '../src/scripts/musee/artwork-cache';

describe('recadrage 4 coins', () => {
  test('convertit le format du classeur en coins normalisés', () => {
    const crop = normaliserRecadrage({
      tl: { x: 0.1, y: 0.2 },
      tr: { x: 0.9, y: 0.2 },
      br: { x: 0.9, y: 0.8 },
      bl: { x: 0.1, y: 0.8 }
    });
    expect(crop).toEqual({
      tl: [0.1, 0.2],
      tr: [0.9, 0.2],
      br: [0.9, 0.8],
      bl: [0.1, 0.8]
    });
  });

  test('refuse un recadrage incomplet ou hors bornes', () => {
    expect(normaliserRecadrage(null)).toBeUndefined();
    expect(normaliserRecadrage({ tl: { x: 0, y: 0 } })).toBeUndefined();
    expect(
      normaliserRecadrage({
        tl: { x: -0.2, y: 0 },
        tr: { x: 1, y: 0 },
        br: { x: 1, y: 1 },
        bl: { x: 0, y: 1 }
      })
    ).toBeUndefined();
  });
});

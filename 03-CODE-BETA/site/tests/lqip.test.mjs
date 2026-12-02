import { describe, expect, test } from 'bun:test';
import { thumbUrlFor } from '../src/scripts/musee/artwork-cache';

describe('vignette LQIP', () => {
  test('media', () => {
    expect(thumbUrlFor('/media/abc.webp')).toBe('/media/lqip/abc.webp');
  });
  test('volumes', () => {
    expect(thumbUrlFor('/images/volumes/abc.webp')).toBe('/images/volumes/lqip/abc.webp');
  });
  test('externe ou inconnu', () => {
    expect(thumbUrlFor('https://exemple.fr/a.webp')).toBe('');
    expect(thumbUrlFor('/autre/a.webp')).toBe('');
  });
});

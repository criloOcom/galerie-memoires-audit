import { describe, expect, test } from 'bun:test';
import { detecterLigneMarqueurs, marqueurColonne } from '../src/sheet-layout.mjs';

function grid(rows) {
  return rows;
}

describe('détection de la ligne des marqueurs', () => {
  test('Mur : formules en ligne 5, marqueurs en ligne 6', () => {
    const values = grid([
      ['🔑', '📌'],
      ['MuR1a2B3', 'MuR2b3C4'],
      ['58fakR4G', '58fakR4G'],
      ['', ''],
      ['{{ID_Mur}}', '{{Mur_Nom}}'],
      ['-ID-', '-Txt-']
    ]);
    const detected = detecterLigneMarqueurs(values);
    expect(detected.index).toBe(5);
    expect(marqueurColonne(values, 'A')).toBe('-ID-');
    expect(marqueurColonne(values, 'B')).toBe('-TXT-');
  });

  test('Accrochage : formules en ligne 4, marqueurs en ligne 6', () => {
    const values = grid([
      ['🔑', '📌'],
      ['AcR1a2B3', 'MuR1a2B3'],
      ['58fakR4G', '58fakR4G'],
      ['{{ID_Accrochage}}', '{{ID_Mur}}'],
      ['', ''],
      ['-ID-', '-Txt-']
    ]);
    expect(detecterLigneMarqueurs(values).index).toBe(5);
    expect(marqueurColonne(values, 'B')).toBe('-TXT-');
  });

  test('Bibliothèque : marqueurs en ligne 5', () => {
    const values = grid([
      ['🔑', '📌'],
      ['A65A6ufc', '79y6FzqR'],
      ['58fakR4G', ''],
      ['', ''],
      ['-Txt-', '-Fx-'],
      []
    ]);
    expect(detecterLigneMarqueurs(values).index).toBe(4);
    expect(marqueurColonne(values, 'A')).toBe('-TXT-');
    expect(marqueurColonne(values, 'B')).toBe('-FX-');
  });

  test('aucun marqueur : refus', () => {
    expect(() => detecterLigneMarqueurs([['a'], ['b']])).toThrow(/Aucune ligne de marqueurs/);
  });
});

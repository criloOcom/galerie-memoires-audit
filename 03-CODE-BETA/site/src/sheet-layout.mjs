/**
 * Détection de la ligne des marqueurs de colonnes.
 *
 * Les classeurs du propriétaire n'ont pas tous le même décalage :
 * - Mur / Accrochage : formules {{...}} en ligne 4 ou 5, marqueurs en ligne 6 ;
 * - Bibliothèque : marqueurs en ligne 5.
 *
 * On ne suppose donc jamais une ligne fixe : on lit les six premières lignes
 * et on prend celle qui contient le plus de marqueurs -ID-, -Txt- ou -Fx-.
 * Seule la ligne 2 (ID unique) sert à identifier une colonne.
 */

const MARQUEUR = /^-(ID|TXT|FX)(-|$)/i;

export function detecterLigneMarqueurs(values) {
  const rows = Array.isArray(values) ? values.slice(0, 6) : [];
  let meilleure = { index: -1, nombre: 0, marqueurs: new Map() };
  for (let i = 0; i < rows.length; i++) {
    const row = Array.isArray(rows[i]) ? rows[i] : [];
    const marqueurs = new Map();
    let nombre = 0;
    row.forEach((value, col) => {
      const marqueur = String(value ?? '').trim().toUpperCase();
      if (MARQUEUR.test(marqueur)) {
        nombre += 1;
        marqueurs.set(col, marqueur);
      }
    });
    if (nombre > meilleure.nombre) {
      meilleure = { index: i, nombre, marqueurs };
    }
  }
  if (!meilleure.nombre) {
    throw new Error('Aucune ligne de marqueurs -ID-, -Txt- ou -Fx- dans les six premières lignes.');
  }
  return meilleure;
}

/** Marqueur d'une colonne (lettre A1) dans les six premières lignes. */
export function marqueurColonne(values, colLetter) {
  const { marqueurs } = detecterLigneMarqueurs(values);
  const index = String(colLetter)
    .toUpperCase()
    .split('')
    .reduce((acc, char) => acc * 26 + (char.charCodeAt(0) - 64), 0) - 1;
  return marqueurs.get(index) || '';
}

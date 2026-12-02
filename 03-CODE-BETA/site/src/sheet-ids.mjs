/**
 * Identifiants stables des onglets du classeur Galerie Mémoires.
 *
 * Le propriétaire renomme librement les onglets (Accrochage → 🪝, Où → 📍, etc.).
 * Le sheetId (gid) est immuable tant que la feuille n'est pas supprimée puis recréée.
 * Toute plage A1 doit donc être construite à partir du gid, jamais d'un nom en dur.
 *
 * Règle R4 d'AGENTS.md : onglets résolus par sheetId, jamais par nom.
 */

/** Classeur unique de production. */
export const SPREADSHEET_ID = '1oey5Ga-7ge0VUYm060RKvbRsXz4c35MXZDGl7vZctxQ';

/**
 * Rôles métier → sheetId. Ne jamais modifier un gid sans relire les métadonnées.
 * Source vérifiée le 29/11/2026 via sheets_get_spreadsheet.
 */
export const SHEET_GIDS = {
  oeuvre: 195575857,
  qui: 91113321,
  quoi: 1329257581,
  ou: 38302804,
  collection: 1367333638,
  batiment: 33692435,
  piece: 39835795,
  jonction: 72666822,
  mur: 1796732043,
  accrochage: 1855342408,
  volume: 1796683786,
  image: 1275960499,
  cles: 2041730220
};

/** Libellés de rôle pour les journaux (indépendants des titres de feuille). */
export const SHEET_ROLES = {
  accrochage: 'Accrochage',
  mur: 'Mur',
  batiment: 'Bâtiment',
  piece: 'Pièce',
  volume: 'Volume',
  jonction: 'Jonction',
  oeuvre: 'Œuvre',
  image: 'Image'
};

/**
 * Cite un titre de feuille pour une plage A1 : '🪝'!B39
 * L'apostrophe interne est doublée, jamais le titre transformé (emoji + sélecteur de variation).
 */
export function quoteSheet(title) {
  const text = String(title ?? '');
  if (!text) throw new Error('Titre de feuille vide.');
  return `'${text.replace(/'/g, "''")}'`;
}

/** Construit une plage A1 à partir d'un titre et d'une référence locale (B39, A:K). */
export function rangeIn(title, a1) {
  return `${quoteSheet(title)}!${a1}`;
}

/**
 * Extrait la table gid → titre depuis une réponse sheets_get_spreadsheet.
 * Accepte la charge brute de l'API ou l'enveloppe MCP (result.content[0].text).
 */
export function sheetTitlesFromMetadata(payload) {
  let data = payload;
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data);
    } catch {
      throw new Error('Métadonnées du classeur illisibles.');
    }
  }
  if (data?.result?.content?.[0]?.text) {
    try {
      data = JSON.parse(data.result.content[0].text);
    } catch {
      throw new Error('Métadonnées du classeur illisibles.');
    }
  }
  const sheets = data?.sheets || data?.result?.sheets || [];
  const map = new Map();
  for (const entry of sheets) {
    const props = entry?.properties || {};
    const gid = Number(props.sheetId);
    const title = props.title;
    if (Number.isFinite(gid) && typeof title === 'string') {
      map.set(gid, { title, hidden: Boolean(props.hidden) });
    }
  }
  if (!map.size) throw new Error('Aucune feuille dans les métadonnées du classeur.');
  return map;
}

/** Titre d'un rôle, ou erreur explicite. Aucun nom de secours. */
export function titleFor(titles, role) {
  const gid = SHEET_GIDS[role];
  if (!gid) throw new Error(`Rôle d'onglet inconnu : ${role}`);
  const entry = titles.get?.(gid) ?? titles[gid];
  const title = typeof entry === 'string' ? entry : entry?.title;
  if (!title) throw new Error(`Onglet introuvable pour le rôle ${role} (gid ${gid}).`);
  return title;
}

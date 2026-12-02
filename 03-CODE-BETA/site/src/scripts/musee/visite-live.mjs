/**
 * Snapshots vivants de la visite — superposition lecture seule.
 *
 * Le classeur reste maître. Ce module ne fait aucune écriture : il transforme
 * les lignes Mur / Accrochage / Jonction en objets du même format que les
 * fichiers BAT-001…004.json, puis les superpose au fichier figé.
 *
 * Règles :
 * - une ligne `actif = non` disparaît de la visite (archivage, pas suppression) ;
 * - si la lecture du classeur est vide ou incomplète, on renvoie le fichier figé ;
 * - les volumes, pièces, enduits, cadres et textures restent ceux du fichier figé ;
 * - aucune donnée n'est inventée : les champs absents gardent leur valeur figée.
 */

export const MUR_KEYS = {
  id: 'MuR1a2B3',
  nom: 'MuR2b3C4',
  salle: 'MuR3c4D5',
  orientation: 'MuR4d5E6',
  largeur: 'MuR5e6F7',
  hauteur: 'MuR6f7G8',
  cimaise: 'MuR7g8H9',
  arche: 'MuR8h9I0',
  enduit: 'MuR9i0J1',
  rendu: 'MuR0j1K2',
  texture: 'MuR1k2L3',
  emplacements: 'MuR2l3M4',
  ordre: 'MuR3m4N5',
  pieceId: 'PiE1a2B3',
  role: 'MuR6p7Q8',
  actif: 'MuR7q8R9',
  batimentId: 'BaT1iD00',
  betaLargeur: 'BET1W',
  betaHauteur: 'BET1H',
  betaCimaise: 'BET1C',
  betaArche: 'BET1A',
  betaEnduit: 'BET1E'
};

export const ACCROCHAGE_KEYS = {
  id: 'AcR1a2B3',
  mur: 'MuR1a2B3',
  oeuvre: 'Ac4R3cD5',
  emplacement: 'AcR4d5E6',
  x: 'AcR5e6F7',
  y: 'AcR6f7G8',
  largeur: 'AcR7g8H9',
  hauteur: 'AcR8h9I0',
  cadre: 'AcR9i0J1',
  actif: 'AcR0j1K2',
  betaX: 'BET1X',
  betaY: 'BET1Y'
};

export const VOLUME_KEYS = {
  id: 'VoL1a2B3',
  oeuvreId: 'VoL2oEuV',
  pieceId: 'VoL3pIeC',
  mode: 'VoL4mOdE',
  murOrient: 'VoL5oRiE',
  posX: 'VoL6pOsX',
  posZ: 'VoL7pOsZ',
  uCm: 'VoL8uCm0',
  hauteurCm: 'VoL9hAuT',
  urlPng: 'VoL0uRlP',
  actif: 'VoL1aCtI',
  hauteurPose: 'VoL2yBaS',
  batimentId: 'VoL3bAt0'
};

export const JONCTION_KEYS = {
  id: 'JoN1a2B3',
  murA: 'JoN2mUrA',
  murB: 'JoN3mUrB',
  type: 'JoN4tYpE',
  decalage: 'JoN5dEcA',
  largeur: 'JoN6lArG',
  hauteur: 'JoN7hAuT',
  libelle: 'JoN8lIbE',
  actif: 'JoN9aCtI',
  batimentId: 'BaT1iD00'
};

const ORIENTATIONS = new Set(['north', 'east', 'south', 'west']);

/** Trois états : actif explicite, inactif explicite, ou inconnu (vide/illisible). */
function statutLigne(value) {
  const v = text(value).toUpperCase();
  if (['TRUE', 'OUI', '1', 'VRAI'].includes(v)) return 'actif';
  if (['FALSE', 'NON', '0', 'FAUX'].includes(v)) return 'inactif';
  return 'inconnu';
}

function estActif(value) {
  return statutLigne(value) === 'actif';
}

function text(value) {
  return value == null ? '' : String(value).trim();
}

function nombre(value, fallback) {
  const raw = text(value).replace(',', '.').replace(/[^\d.-]/g, '');
  if (!raw) return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, Math.round(n)));
}

function photoHttps(value) {
  const url = text(value);
  return /^https:\/\//i.test(url) ? url : '';
}

/** Index des clés de la ligne 2 (première occurrence), comme la v95. */
export function indexKeys(values) {
  const keys = Array.isArray(values?.[1]) ? values[1] : [];
  const index = new Map();
  keys.forEach((key, i) => {
    const k = text(key);
    if (!k) return;
    if (index.has(k)) {
      throw new Error(`Clé dupliquée en ligne 2 : ${k}`);
    }
    index.set(k, i);
  });
  return index;
}

function reader(row, index, key) {
  const col = index.get(key);
  return col === undefined ? '' : text(row[col]);
}

/** Valeur bêta si elle est renseignée, sinon valeur historique. */
function surcharge(row, index, betaKey, historiqueKey, fallback = '') {
  const beta = reader(row, index, betaKey);
  return beta !== '' ? beta : reader(row, index, historiqueKey) || fallback;
}

export function parseMursStatut(values) {
  const index = indexKeys(values);
  const rows = Array.isArray(values) ? values.slice(4) : [];
  const out = [];
  const inactifs = new Set();
  const inconnus = new Set();
  for (const row of rows) {
    const id = reader(row, index, MUR_KEYS.id);
    if (!id || id.startsWith('-') || id.startsWith('{{')) continue;
    const statut = statutLigne(reader(row, index, MUR_KEYS.actif));
    if (statut === 'inconnu') {
      inconnus.add(id);
      continue;
    }
    if (statut === 'inactif') {
      inactifs.add(id);
      continue;
    }
    const largeur = clamp(nombre(surcharge(row, index, MUR_KEYS.betaLargeur, MUR_KEYS.largeur), 600), 200, 3000);
    let arche = clamp(nombre(surcharge(row, index, MUR_KEYS.betaArche, MUR_KEYS.arche), 0), 0, 2000);
    if (arche > largeur - 120) arche = 0;
    const orientation = reader(row, index, MUR_KEYS.orientation);
    const enduit = surcharge(row, index, MUR_KEYS.betaEnduit, MUR_KEYS.enduit, 'blanc-mat');
    out.push({
      id,
      nom: reader(row, index, MUR_KEYS.nom) || 'Mur',
      salle: reader(row, index, MUR_KEYS.salle) || 'Salle',
      pieceId: reader(row, index, MUR_KEYS.pieceId),
      role: reader(row, index, MUR_KEYS.role) || 'salle',
      orientation: ORIENTATIONS.has(orientation) ? orientation : 'north',
      largeur,
      hauteur: clamp(nombre(surcharge(row, index, MUR_KEYS.betaHauteur, MUR_KEYS.hauteur), 280), 200, 600),
      cimaise: clamp(nombre(surcharge(row, index, MUR_KEYS.betaCimaise, MUR_KEYS.cimaise), 160), 80, 260),
      arche,
      enduit,
      rendu: reader(row, index, MUR_KEYS.rendu) === 'photo' ? 'photo' : 'dessin',
      texture: photoHttps(reader(row, index, MUR_KEYS.texture)),
      emplacements: clamp(nombre(reader(row, index, MUR_KEYS.emplacements), 8), 1, 32),
      ordre: Math.max(0, Math.round(nombre(reader(row, index, MUR_KEYS.ordre), 0))),
      batimentId: reader(row, index, MUR_KEYS.batimentId)
    });
  }
  return { actifs: out, inactifs, inconnus };
}

export function parseMurs(values) {
  return parseMursStatut(values).actifs;
}

export function parseAccrochagesStatut(values) {
  const index = indexKeys(values);
  const rows = Array.isArray(values) ? values.slice(4) : [];
  const out = [];
  const inactifs = new Set();
  const inconnus = new Set();
  for (const row of rows) {
    const id = reader(row, index, ACCROCHAGE_KEYS.id);
    if (!id || id.startsWith('-') || id.startsWith('{{')) continue;
    const statut = statutLigne(reader(row, index, ACCROCHAGE_KEYS.actif));
    if (statut === 'inconnu') {
      inconnus.add(id);
      continue;
    }
    if (statut === 'inactif') {
      inactifs.add(id);
      continue;
    }
    const mur = reader(row, index, ACCROCHAGE_KEYS.mur);
    const oeuvre = reader(row, index, ACCROCHAGE_KEYS.oeuvre);
    if (!mur || !oeuvre) continue;
    out.push({
      id,
      mur,
      oeuvre,
      emplacement: Math.max(1, Math.round(nombre(reader(row, index, ACCROCHAGE_KEYS.emplacement), 1))),
      x: Math.max(0, Math.round(nombre(surcharge(row, index, ACCROCHAGE_KEYS.betaX, ACCROCHAGE_KEYS.x), 0))),
      y: Math.max(0, Math.round(nombre(surcharge(row, index, ACCROCHAGE_KEYS.betaY, ACCROCHAGE_KEYS.y), 160))),
      largeur: Math.max(1, Math.round(nombre(reader(row, index, ACCROCHAGE_KEYS.largeur), 50))),
      hauteur: Math.max(1, Math.round(nombre(reader(row, index, ACCROCHAGE_KEYS.hauteur), 40))),
      cadre: reader(row, index, ACCROCHAGE_KEYS.cadre) || 'ocre-galerie'
    });
  }
  return { actifs: out, inactifs, inconnus };
}

export function parseAccrochages(values) {
  return parseAccrochagesStatut(values).actifs;
}

export function parseVolumes(values) {
  const index = indexKeys(values);
  const rows = Array.isArray(values) ? values.slice(5) : [];
  const out = [];
  for (const row of rows) {
    const id = reader(row, index, VOLUME_KEYS.id);
    if (!id || id.startsWith('-') || id.startsWith('{{')) continue;
    if (!estActif(reader(row, index, VOLUME_KEYS.actif))) continue;
    const oeuvreId = reader(row, index, VOLUME_KEYS.oeuvreId);
    const pieceId = reader(row, index, VOLUME_KEYS.pieceId);
    if (!oeuvreId || !pieceId) continue;
    const pose = reader(row, index, VOLUME_KEYS.hauteurPose);
    out.push({
      id,
      oeuvreId,
      pieceId,
      mode: reader(row, index, VOLUME_KEYS.mode) || 'ilot',
      murOrient: reader(row, index, VOLUME_KEYS.murOrient),
      posX: Math.round(nombre(reader(row, index, VOLUME_KEYS.posX), 0)),
      posZ: Math.round(nombre(reader(row, index, VOLUME_KEYS.posZ), 0)),
      uCm: Math.round(nombre(reader(row, index, VOLUME_KEYS.uCm), 0)),
      hauteurCm: Math.max(1, Math.round(nombre(reader(row, index, VOLUME_KEYS.hauteurCm), 65))),
      urlPng: photoHttps(reader(row, index, VOLUME_KEYS.urlPng)),
      batimentId: reader(row, index, VOLUME_KEYS.batimentId),
      ...(pose !== '' ? { yBaseCm: Math.round(nombre(pose, 0)) } : {})
    });
  }
  return out;
}

export function parseJonctionsStatut(values) {
  const index = indexKeys(values);
  const rows = Array.isArray(values) ? values.slice(4) : [];
  const out = [];
  const inactifs = new Set();
  const inconnus = new Set();
  for (const row of rows) {
    const id = reader(row, index, JONCTION_KEYS.id);
    if (!id || id.startsWith('-') || id.startsWith('{{')) continue;
    const statut = statutLigne(reader(row, index, JONCTION_KEYS.actif));
    if (statut === 'inconnu') {
      inconnus.add(id);
      continue;
    }
    if (statut === 'inactif') {
      inactifs.add(id);
      continue;
    }
    const murA = reader(row, index, JONCTION_KEYS.murA);
    if (!murA) continue;
    const decalageRaw = reader(row, index, JONCTION_KEYS.decalage);
    out.push({
      id,
      murA,
      murB: reader(row, index, JONCTION_KEYS.murB),
      type: reader(row, index, JONCTION_KEYS.type) || 'arche',
      decalage: decalageRaw === '' ? -1 : Math.round(nombre(decalageRaw, -1)),
      largeur: Math.max(90, Math.round(nombre(reader(row, index, JONCTION_KEYS.largeur), 220))),
      hauteur: Math.max(190, Math.round(nombre(reader(row, index, JONCTION_KEYS.hauteur), 235))),
      libelle: reader(row, index, JONCTION_KEYS.libelle),
      batimentId: reader(row, index, JONCTION_KEYS.batimentId)
    });
  }
  return { actifs: out, inactifs, inconnus };
}

export function parseJonctions(values) {
  return parseJonctionsStatut(values).actifs;
}

/**
 * Superpose les lignes vivantes au fichier figé d'un bâtiment.
 * `base` est le JSON BAT-00x déjà chargé ; `live` contient les trois listes.
 */
export function mergeBat(base, live, batId) {
  if (!base || !Array.isArray(base.murs)) return base;
  // Bâtiment figé sans aucune ligne live correspondante (ex. BAT-005, hors classeur) :
  // on sert le figé tel quel, sans tenter la superposition.
  const aDesMursLive = (live?.murs || []).some((m) => String(m.batimentId) === batId);
  if (base.batimentId && !aDesMursLive) {
    return { ...base, snapshot: { source: 'fige', reason: 'bâtiment hors périmètre classeur', at: new Date().toISOString() } };
  }
  const pieces = new Set((base.pieces || []).map((p) => String(p.id)));
  const inconnus = live?.inconnus || {};
  const modele = (id) => String(id ?? '').startsWith('{{');
  const totalInconnus =
    (inconnus.murs || []).filter((id) => !modele(id)).length +
    (inconnus.accrochages || []).filter((id) => !modele(id)).length +
    (inconnus.jonctions || []).filter((id) => !modele(id)).length;
  if (totalInconnus > 0) {
    return { ...base, snapshot: { source: 'fige', reason: 'statuts inconnus dans le classeur', at: new Date().toISOString() } };
  }
  const liveMurs = Array.isArray(live?.murs) ? live.murs : [];
  const liveAccs = Array.isArray(live?.accrochages) ? live.accrochages : [];
  const liveJons = Array.isArray(live?.jonctions) ? live.jonctions : [];

  // Garde-fou : une lecture vide ou fortement amputée ne doit jamais vider la visite.
  if (!liveMurs.length || liveMurs.length < base.murs.length * 0.5) {
    return { ...base, snapshot: { source: 'fige', reason: 'lecture absente ou incomplète', at: new Date().toISOString() } };
  }

  const baseMurs = new Map(base.murs.map((m) => [String(m.id), m]));
  const murs = [];
  const vus = new Set();
  for (const liveMur of liveMurs) {
    const duBatiment = liveMur.batimentId === batId;
    const pieceConnue = liveMur.pieceId && pieces.has(String(liveMur.pieceId));
    if (!duBatiment && !pieceConnue) continue;
    const ancien = baseMurs.get(String(liveMur.id));
    vus.add(String(liveMur.id));
    murs.push({
      ...(ancien || {}),
      ...liveMur,
      batimentId: ancien?.batimentId || batId,
      rev: ancien?.rev || '',
      enduitScenographique: ancien?.enduitScenographique || liveMur.enduit
    });
  }
  if (!murs.length) return { ...base, snapshot: { source: 'fige', reason: 'aucun mur du bâtiment', at: new Date().toISOString() } };

  const inactifsMurs = new Set(Array.from(live?.inactifs?.murs || [], String));
  const manquantsMurs = base.murs.filter(
    (m) => !vus.has(String(m.id)) && !inactifsMurs.has(String(m.id))
  );
  if (manquantsMurs.length) {
    return { ...base, snapshot: { source: 'fige', reason: 'murs absents non expliqués', at: new Date().toISOString() } };
  }

  // Les murs du fichier figé qui ne sont plus actifs dans le classeur disparaissent.
  // (archivage : la ligne existe toujours, elle n'est simplement plus publiée)
  const idsMurs = new Set(murs.map((m) => String(m.id)));

  const baseAccs = new Map((base.accrochages || []).map((a) => [String(a.id), a]));
  const accrochages = liveAccs
    .filter((a) => idsMurs.has(String(a.mur)))
    .map((a) => ({ ...(baseAccs.get(String(a.id)) || {}), ...a }));

  // Garde-fou par liste : un onglet Accrochage vide ne doit jamais vider la visite.
  if (accrochages.length < (base.accrochages || []).length * 0.5) {
    return { ...base, snapshot: { source: 'fige', reason: 'accrochages absents ou incomplets', at: new Date().toISOString() } };
  }
  const vusAcc = new Set(accrochages.map((a) => String(a.id)));
  const inactifsAcc = new Set(Array.from(live?.inactifs?.accrochages || [], String));
  const manquantsAcc = (base.accrochages || []).filter(
    (a) =>
      !vusAcc.has(String(a.id)) &&
      !inactifsAcc.has(String(a.id)) &&
      !inactifsMurs.has(String(a.mur))
  );
  if (manquantsAcc.length) {
    return { ...base, snapshot: { source: 'fige', reason: 'accrochages absents non expliqués', at: new Date().toISOString() } };
  }

  const baseJons = new Map((base.jonctions || []).map((j) => [String(j.id), j]));
  const jonctions = liveJons
    .filter((j) => idsMurs.has(String(j.murA)) && (!j.murB || idsMurs.has(String(j.murB))))
    .map((j) => ({
      ...(baseJons.get(String(j.id)) || {}),
      ...j,
      batimentId: baseJons.get(String(j.id))?.batimentId || batId
    }));

  if ((base.jonctions || []).length > 0 && jonctions.length < (base.jonctions || []).length * 0.5) {
    return { ...base, snapshot: { source: 'fige', reason: 'jonctions absentes ou incomplètes', at: new Date().toISOString() } };
  }
  const vusJon = new Set(jonctions.map((j) => String(j.id)));
  const inactifsJon = new Set(Array.from(live?.inactifs?.jonctions || [], String));
  const manquantsJon = (base.jonctions || []).filter(
    (j) =>
      !vusJon.has(String(j.id)) &&
      !inactifsJon.has(String(j.id)) &&
      !inactifsMurs.has(String(j.murA)) &&
      (!j.murB || !inactifsMurs.has(String(j.murB)))
  );
  if (manquantsJon.length) {
    return { ...base, snapshot: { source: 'fige', reason: 'jonctions absentes non expliquées', at: new Date().toISOString() } };
  }

  const liveVols = Array.isArray(live?.volumes) ? live.volumes : [];
  const volumes = Array.isArray(base.volumes) ? base.volumes.slice() : [];
  if (liveVols.length >= base.volumes.length * 0.5) {
    const parId = new Map(liveVols.map((v) => [String(v.id), v]));
    for (let i = 0; i < volumes.length; i++) {
      const liveVol = parId.get(String(volumes[i].id));
      if (liveVol) volumes[i] = { ...volumes[i], ...liveVol };
    }
  }

  return {
    ...base,
    murs,
    accrochages,
    jonctions,
    volumes,
    snapshot: {
      source: 'classeur',
      at: new Date().toISOString(),
      counts: { murs: murs.length, accrochages: accrochages.length, jonctions: jonctions.length }
    }
  };
}

/** Validation de parité : compare deux BAT et renvoie les écarts par champ. */
export function comparerBat(attendu, obtenu) {
  const ecarts = [];
  const byId = (list) => new Map((list || []).map((x) => [String(x.id), x]));
  for (const [nom, cle] of [
    ['murs', 'murs'],
    ['accrochages', 'accrochages'],
    ['jonctions', 'jonctions']
  ]) {
    const a = byId(attendu?.[cle]);
    const b = byId(obtenu?.[cle]);
    for (const [id, objet] of a) {
      if (!b.has(id)) {
        ecarts.push({ liste: nom, id, champ: '*', attendu: 'présent', obtenu: 'absent' });
        continue;
      }
      for (const champ of Object.keys(objet)) {
        const va = JSON.stringify(objet[champ]);
        const vb = JSON.stringify(b.get(id)[champ]);
        if (va !== vb) ecarts.push({ liste: nom, id, champ, attendu: objet[champ], obtenu: b.get(id)[champ] });
      }
    }
    for (const id of b.keys()) {
      if (!a.has(id)) ecarts.push({ liste: nom, id, champ: '*', attendu: 'absent', obtenu: 'présent' });
    }
  }
  return ecarts;
}

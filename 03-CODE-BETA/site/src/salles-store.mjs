/**
 * Plan de salle — affichage depuis plan.json (import build).
 * Écritures : gid accrochage colonne B (MuR1a2B3) · gid mur colonne Q (MuR7q8R9) via relais injecté.
 * Les titres d'onglets sont résolus à l'exécution : aucun nom en dur (Règle R4).
 * Pas de DELETE, pas d’écriture de PK. plan.json n’est pas la source d’écriture.
 */
import planSeed from './data/salles/plan.json' with { type: 'json' };
import { appendJournalEntries, markLatestJournalCancelled } from './journal-store.mjs';
import { SHEET_GIDS } from './sheet-ids.mjs';

export const SALLES_IDS = {
  murPk: 'MuR1a2B3',
  murActif: 'MuR7q8R9',
  murRole: 'MuR6p7Q8',
  accroPk: 'AcR1a2B3',
  accroMur: 'MuR1a2B3',
  accroOeuvre: 'Ac4R3cD5',
  accroActif: 'AcR0j1K2'
};

export const BETA_COLUMNS = {
  accrochageX: { gid: SHEET_GIDS.accrochage, key: 'BET1X' },
  accrochageY: { gid: SHEET_GIDS.accrochage, key: 'BET1Y' },
  murLargeur: { gid: SHEET_GIDS.mur, key: 'BET1W' },
  murHauteur: { gid: SHEET_GIDS.mur, key: 'BET1H' },
  murCimaise: { gid: SHEET_GIDS.mur, key: 'BET1C' },
  murArche: { gid: SHEET_GIDS.mur, key: 'BET1A' },
  murEnduit: { gid: SHEET_GIDS.mur, key: 'BET1E' }
};

export const ENDUITS_AUTORISES = [
  'blanc-mat',
  'platre-ivoire',
  'ocre-terracotta',
  'bleu-nuit',
  'pierre-calcaire',
  'beton-cire',
  'vert-empire',
  'bordeaux-musee',
  'charbon-confluences',
  'sienne-confluences',
  'tabac-moroni'
];

export const WRITABLE_COLUMNS = [
  { sheet: 'accrochage', gid: SHEET_GIDS.accrochage, col: 'B', id: SALLES_IDS.accroMur, role: 'FK mur — déplacement' },
  { sheet: 'mur', gid: SHEET_GIDS.mur, col: 'Q', id: SALLES_IDS.murActif, role: 'Actif TRUE/FALSE — archivage' },
  { sheet: 'accrochage', gid: SHEET_GIDS.accrochage, col: 'résolue', key: BETA_COLUMNS.accrochageX.key, id: BETA_COLUMNS.accrochageX.key, role: 'Position X bêta (cm)' },
  { sheet: 'accrochage', gid: SHEET_GIDS.accrochage, col: 'résolue', key: BETA_COLUMNS.accrochageY.key, id: BETA_COLUMNS.accrochageY.key, role: 'Position Y bêta (cm)' },
  { sheet: 'mur', gid: SHEET_GIDS.mur, col: 'résolue', key: BETA_COLUMNS.murLargeur.key, id: BETA_COLUMNS.murLargeur.key, role: 'Largeur bêta (cm)' },
  { sheet: 'mur', gid: SHEET_GIDS.mur, col: 'résolue', key: BETA_COLUMNS.murHauteur.key, id: BETA_COLUMNS.murHauteur.key, role: 'Hauteur bêta (cm)' },
  { sheet: 'mur', gid: SHEET_GIDS.mur, col: 'résolue', key: BETA_COLUMNS.murCimaise.key, id: BETA_COLUMNS.murCimaise.key, role: 'Cimaise bêta (cm)' },
  { sheet: 'mur', gid: SHEET_GIDS.mur, col: 'résolue', key: BETA_COLUMNS.murArche.key, id: BETA_COLUMNS.murArche.key, role: 'Arche bêta (cm)' },
  { sheet: 'mur', gid: SHEET_GIDS.mur, col: 'résolue', key: BETA_COLUMNS.murEnduit.key, id: BETA_COLUMNS.murEnduit.key, role: 'Enduit bêta' }
];

function clonePlan(doc) {
  return structuredClone(doc);
}

/** Snapshot d’affichage (réexport Sheets). Mutations locales après écriture réussie. */
let planState = clonePlan(planSeed);

function asBool(value) {
  if (value === true || value === false) return value;
  const t = String(value ?? '')
    .trim()
    .toUpperCase();
  if (t === 'TRUE' || t === '1' || t === 'OUI') return true;
  if (t === 'FALSE' || t === '0' || t === 'NON' || t === '') return false;
  return Boolean(value);
}

function actifToken(value) {
  return asBool(value) ? 'TRUE' : 'FALSE';
}

function readPlan() {
  const doc = planState;
  if (!doc || !Array.isArray(doc.murs) || !Array.isArray(doc.accrochages)) {
    throw new Error('Plan de salles illisible.');
  }
  return doc;
}

function requireSheets(sheets) {
  if (
    !sheets ||
    typeof sheets.readCell !== 'function' ||
    typeof sheets.writeCell !== 'function' ||
    typeof sheets.columnFor !== 'function'
  ) {
    return { status: 502, error: 'Relais classeur incomplet : résolution des colonnes par la ligne 2 requise.' };
  }
  return null;
}

/** Résout la lettre d'une colonne par son ID de ligne 2. Jamais par libellé. */
async function colonne(sheets, gid, key) {
  if (!sheets || typeof sheets.columnFor !== 'function') {
    throw new Error('Relais sans résolution de colonnes par la ligne 2.');
  }
  return String(await sheets.columnFor(gid, key));
}

function entier(value, fallback = NaN) {
  const raw = String(value ?? '').trim();
  if (!raw) return fallback;
  const n = Number(raw.replace(',', '.').replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? Math.round(n) : fallback;
}

async function lireCle(sheets, gid, key, row) {
  const col = await colonne(sheets, gid, key);
  return String(await sheets.readCell(gid, `${col}${row}`)).trim();
}

async function ecrireCle(sheets, gid, key, row, value) {
  const col = await colonne(sheets, gid, key);
  await sheets.writeCell(gid, `${col}${row}`, String(value));
}

async function restaurerCellules(sheets, cellules) {
  let ok = true;
  for (const c of cellules) {
    try {
      await ecrireCle(sheets, c.gid, c.key, c.row, c.ancienne);
      const relu = await lireCle(sheets, c.gid, c.key, c.row);
      if (String(relu) !== String(c.ancienne)) ok = false;
    } catch {
      ok = false;
    }
  }
  return ok;
}

/** Valeur bêta si renseignée, sinon valeur historique. */
async function valeurBetaOuHisto(sheets, beta, histKey, row) {
  const b = await lireCle(sheets, beta.gid, beta.key, row);
  if (b !== '') return { valeur: b, source: 'beta', ancienneBeta: b };
  const h = await lireCle(sheets, beta.gid, histKey, row);
  return { valeur: h, source: 'historique', ancienneBeta: '' };
}

function activeAccroCount(doc, murId) {
  return doc.accrochages.filter(
    (a) => String(a.murId) === String(murId) && asBool(a.actif)
  ).length;
}

function findActiveAccroElsewhere(doc, oeuvreId, exceptAccroId) {
  return doc.accrochages.find(
    (a) =>
      String(a.oeuvreId) === String(oeuvreId) &&
      asBool(a.actif) &&
      String(a.id) !== String(exceptAccroId)
  );
}

/** Arbre lecture pour l’écran (depuis plan.json embarqué). */
export async function getSallesPlan(worksIndex = new Map()) {
  const doc = readPlan();
  const batiments = [...(doc.batiments || [])].sort((a, b) => (a.ordre || 0) - (b.ordre || 0));
  const pieces = [...(doc.pieces || [])].sort((a, b) => (a.ordre || 0) - (b.ordre || 0));
  const murs = [...(doc.murs || [])].sort(
    (a, b) => (a.ordre || 0) - (b.ordre || 0) || String(a.nom).localeCompare(String(b.nom), 'fr')
  );
  const accrochages = [...(doc.accrochages || [])].sort(
    (a, b) => Number(a.emplacement || 0) - Number(b.emplacement || 0)
  );

  return {
    ok: true,
    mode: doc.mode || 'export-sheets',
    measured_at: doc.measured_at || null,
    measured_at_label: doc.measured_at_label || null,
    writableColumns: WRITABLE_COLUMNS,
    counts: {
      batiments: batiments.length,
      pieces: pieces.length,
      murs: murs.length,
      accrochages: accrochages.length,
      volumes: Array.isArray(doc.volumes) ? doc.volumes.length : 0,
      jonctions: Array.isArray(doc.jonctions) ? doc.jonctions.length : 0
    },
    batiments: batiments.map((b) => ({
      id: b.id,
      nom: b.nom,
      actif: asBool(b.actif),
      ordre: b.ordre || 0,
      row: b.row
    })),
    pieces: pieces.map((p) => ({
      id: p.id,
      nom: p.nom,
      batimentId: p.batimentId,
      actif: asBool(p.actif),
      ordre: p.ordre || 0,
      row: p.row,
      mursCount: murs.filter((m) => m.pieceId === p.id).length
    })),
    murs: murs.map((m) => {
      const actifs = activeAccroCount(doc, m.id);
      const capacity = Number(m.emplacements) || 0;
      return {
        id: m.id,
        nom: m.nom,
        orientation: m.orientation || '',
        emplacements: capacity,
        ordre: m.ordre || 0,
        pieceId: m.pieceId,
        batimentId: m.batimentId,
        role: m.role || '',
        actif: asBool(m.actif),
        row: m.row,
        accrochesActives: actifs,
        plein: capacity > 0 ? actifs >= capacity : false
      };
    }),
    accrochages: accrochages.map((a) => {
      const work = worksIndex.get(String(a.oeuvreId)) || null;
      return {
        id: a.id,
        murId: a.murId,
        oeuvreId: a.oeuvreId,
        emplacement: a.emplacement || '',
        actif: asBool(a.actif),
        row: a.row,
        titre: work?.title || 'Titre indisponible',
        image: work?.image || '',
        slug: work?.slug || ''
      };
    }),
    volumes: doc.volumes || [],
    jonctions: doc.jonctions || []
  };
}

/**
 * Déplace un accrochage : écrit la colonne B du gid accrochage, après prélecture anti-conflit.
 * @param {object} sheets { readCell(gid, a1), writeCell(gid, a1, value) } — titres résolus par gid
 */
export async function moveAccrochage(accroId, targetMurId, actor = 'admin', sheets = null, opts = {}) {
  const denied = requireSheets(sheets);
  if (denied) return denied;

  const id = String(accroId || '').trim();
  const target = String(targetMurId || '').trim();
  if (!id) return { status: 400, error: 'Identifiant d’accrochage manquant.' };
  if (!target) return { status: 400, error: 'Mur de destination manquant.' };

  const doc = readPlan();
  const accro = doc.accrochages.find((a) => String(a.id) === id);
  if (!accro) return { status: 404, error: 'Accrochage introuvable.' };
  if (!accro.row) return { status: 502, error: 'Ligne Accrochage inconnue dans le plan exporté.' };

  // Le plan mémoire est propre à chaque isolate : on le resynchronise sur la cellule
  // avant de décider, sinon un autre isolate croit encore l'œuvre à sa position d'origine.
  const colAccroMur = await colonne(sheets, SHEET_GIDS.accrochage, SALLES_IDS.accroMur);
  const liveSource = await lireCle(sheets, SHEET_GIDS.accrochage, SALLES_IDS.accroMur, accro.row);
  if (liveSource) accro.murId = liveSource;

  // Concurrence optimiste : seulement si l'appelant annonce la position qu'il croit.
  if (opts.expectedMurId != null) {
    const attendu = String(opts.expectedMurId).trim();
    if (liveSource !== attendu) {
      return {
        status: 409,
        error: 'conflit : le classeur a changé',
        conflit: true,
        champ: SALLES_IDS.accroMur,
        attendu,
        actuel: liveSource
      };
    }
  }

  if (liveSource === target) {
    return { status: 400, error: 'L’œuvre est déjà accrochée sur ce mur.' };
  }

  const sourceMurId = liveSource || String(accro.murId);
  const sourceMur = doc.murs.find((m) => String(m.id) === sourceMurId);
  const destMur = doc.murs.find((m) => String(m.id) === target);
  if (!sourceMur) return { status: 404, error: 'Mur source introuvable.' };
  if (!destMur) return { status: 404, error: 'Mur de destination introuvable.' };

  if (!asBool(sourceMur.actif)) {
    return { status: 400, error: 'Déplacement impossible depuis un mur archivé.' };
  }
  if (!asBool(accro.actif)) {
    return { status: 400, error: 'Cet accrochage est inactif. Déplacement refusé.' };
  }
  if (!asBool(destMur.actif)) {
    return { status: 400, error: 'Ce mur est archivé. Réactivez-le avant d’y accrocher une œuvre.' };
  }
  if (sourceMurId === target) {
    return { status: 400, error: 'L’œuvre est déjà accrochée sur ce mur.' };
  }

  const elsewhere = findActiveAccroElsewhere(doc, accro.oeuvreId, id);
  if (elsewhere && String(elsewhere.murId) !== String(sourceMurId)) {
    return {
      status: 409,
      error:
        'Cette œuvre est déjà accrochée ailleurs. Le déplacement a été refusé pour éviter un double accrochage.'
    };
  }

  // Exclure l’accrochage en cours : le plan mémoire peut encore pointer l’ancienne position.
  const alreadyOnTarget = doc.accrochages.find(
    (a) =>
      String(a.id) !== id &&
      String(a.murId) === target &&
      String(a.oeuvreId) === String(accro.oeuvreId) &&
      asBool(a.actif)
  );
  if (alreadyOnTarget) {
    return { status: 409, error: 'L’œuvre est déjà accrochée sur ce mur.' };
  }

  const capacity = Number(destMur.emplacements) || 0;
  if (capacity <= 0) {
    return { status: 400, error: 'Capacité du mur non renseignée. Déplacement impossible.' };
  }
  const usedOnTarget = doc.accrochages.filter(
    (a) => String(a.id) !== id && String(a.murId) === target && asBool(a.actif)
  ).length;
  if (usedOnTarget >= capacity) {
    return {
      status: 400,
      error: `Ce mur est plein (${capacity} places). Choisissez un autre mur ou libérez une place.`
    };
  }

  // Vérifier mur cible encore actif dans le classeur
  if (destMur.row) {
    const destActif = await lireCle(sheets, SHEET_GIDS.mur, SALLES_IDS.murActif, destMur.row);
    if (!asBool(destActif)) {
      return { status: 400, error: 'Ce mur est archivé. Réactivez-le avant d’y accrocher une œuvre.' };
    }
  }

  const ancienne = String(accro.murId);
  const journalId = `salle-accro-${id}`;
  let journal;
  try {
    journal = await appendJournalEntries(journalId, [
      {
        qui: actor,
        quand: new Date().toISOString(),
        champ: SALLES_IDS.accroMur,
        ancienne,
        nouvelle: target,
        onglet: 'Accrochage',
        pk: id,
        oeuvreId: accro.oeuvreId,
        row: accro.row
      }
    ]);
  } catch {
    return {
      status: 503,
      error: 'Journal indisponible. Aucune écriture dans le classeur.'
    };
  }

  const ancienneCellule = liveSource || ancienne;
  try {
    await ecrireCle(sheets, SHEET_GIDS.accrochage, SALLES_IDS.accroMur, accro.row, target);
    const verify = await lireCle(sheets, SHEET_GIDS.accrochage, SALLES_IDS.accroMur, accro.row);
    if (verify !== target) {
      const restaure = await restaurerCellules(sheets, [
        { gid: SHEET_GIDS.accrochage, key: SALLES_IDS.accroMur, row: accro.row, ancienne: ancienneCellule }
      ]);
      try {
        await markLatestJournalCancelled(journalId, 'relecture incohérente');
      } catch {
        /* la restauration est déjà faite ; la trace sera au mieux */
      }
      return {
        status: 502,
        rollback: restaure ? 'ok' : 'unverified',
        error: restaure
          ? 'Écriture Accrochage refusée : ancienne valeur restaurée.'
          : 'Écriture Accrochage refusée et restauration non prouvée : état à vérifier.'
      };
    }
  } catch {
    const restaure = await restaurerCellules(sheets, [
      { gid: SHEET_GIDS.accrochage, key: SALLES_IDS.accroMur, row: accro.row, ancienne: ancienneCellule }
    ]);
    try {
      await markLatestJournalCancelled(journalId, 'écriture classeur refusée');
    } catch {
      /* best effort */
    }
    return {
      status: 502,
      rollback: restaure ? 'ok' : 'unverified',
      error: restaure
        ? 'Écriture Accrochage refusée : ancienne valeur restaurée.'
        : 'Écriture Accrochage refusée et restauration non prouvée : état à vérifier.'
    };
  }

  // Rafraîchir le plan mémoire seulement après écriture classeur réussie (#32).
  accro.murId = target;

  return {
    status: 200,
    body: {
      ok: true,
      mode: 'sheets',
      accrochageId: id,
      oeuvreId: accro.oeuvreId,
      fromMurId: ancienne,
      toMurId: target,
      toMurNom: destMur.nom,
      row: accro.row,
      writes: [{ sheet: 'accrochage', gid: SHEET_GIDS.accrochage, col: colAccroMur, id: SALLES_IDS.accroMur, row: accro.row, value: target }],
      journalPath: journal.path,
      journalCount: journal.entries.length
    }
  };
}

/**
 * Archive / réactive un mur : écrit la colonne Q du gid mur, après prélecture anti-conflit.
 */
export async function setMurActif(murId, actif, actor = 'admin', sheets = null, opts = {}) {
  const denied = requireSheets(sheets);
  if (denied) return denied;

  const id = String(murId || '').trim();
  if (!id) return { status: 400, error: 'Identifiant de mur manquant.' };
  const next = asBool(actif);
  const nouvelle = actifToken(next);

  const doc = readPlan();
  const mur = doc.murs.find((m) => String(m.id) === id);
  if (!mur) return { status: 404, error: 'Mur introuvable.' };
  if (!mur.row) return { status: 502, error: 'Ligne Mur inconnue dans le plan exporté.' };

  const expected = String(opts.expectedActif ?? actifToken(mur.actif)).trim().toUpperCase();
  const colMurActif = await colonne(sheets, SHEET_GIDS.mur, SALLES_IDS.murActif);
  const live = String(await lireCle(sheets, SHEET_GIDS.mur, SALLES_IDS.murActif, mur.row)).toUpperCase();
  const liveNorm = actifToken(live);
  const expectedNorm = actifToken(expected);
  if (liveNorm !== expectedNorm) {
    return {
      status: 409,
      error: 'conflit : le classeur a changé',
      conflit: true,
      champ: SALLES_IDS.murActif,
      attendu: expectedNorm,
      actuel: liveNorm
    };
  }

  if (liveNorm === nouvelle) {
    return {
      status: 200,
      body: { ok: true, unchanged: true, murId: id, actif: next, writes: [] }
    };
  }

  const ancienne = liveNorm;
  const journalId = `salle-mur-${id}`;
  let journal;
  try {
    journal = await appendJournalEntries(journalId, [
      {
        qui: actor,
        quand: new Date().toISOString(),
        champ: SALLES_IDS.murActif,
        ancienne,
        nouvelle,
        onglet: 'Mur',
        pk: id,
        row: mur.row
      }
    ]);
  } catch {
    return {
      status: 503,
      error: 'Journal indisponible. Aucune écriture dans le classeur.'
    };
  }

  try {
    await ecrireCle(sheets, SHEET_GIDS.mur, SALLES_IDS.murActif, mur.row, nouvelle);
    const verify = actifToken(await lireCle(sheets, SHEET_GIDS.mur, SALLES_IDS.murActif, mur.row));
    if (verify !== nouvelle) {
      await markLatestJournalCancelled(journalId, 'relecture incohérente');
      return { status: 502, error: 'Écriture Mur refusée : relecture incohérente.' };
    }
  } catch {
    try {
      await markLatestJournalCancelled(journalId, 'écriture classeur refusée');
    } catch {
      /* best effort */
    }
    return { status: 502, error: 'Écriture Mur refusée.' };
  }

  mur.actif = next;
  if (!next) mur.role = 'archive';
  else if (mur.role === 'archive') mur.role = 'mur';

  return {
    status: 200,
    body: {
      ok: true,
      mode: 'sheets',
      murId: id,
      nom: mur.nom,
      actif: next,
      archived: !next,
      row: mur.row,
      writes: [{ sheet: 'mur', gid: SHEET_GIDS.mur, col: colMurActif, id: SALLES_IDS.murActif, row: mur.row, value: nouvelle }],
      journalPath: journal.path,
      journalCount: journal.entries.length,
      accrochesActives: activeAccroCount(doc, id)
    }
  };
}

export async function __replacePlanForTests(doc) {
  planState = clonePlan(doc);
  return planState;
}

export function __seedPlan() {
  return clonePlan(planSeed);
}


/**
 * Efface les colonnes bêta d'un accrochage : la visite retombe sur la position
 * historique, sans toucher à celle-ci. Utile pour annuler un réglage.
 */
export async function resetAccrochagePosition(accroId, actor = 'admin', sheets = null) {
  const denied = requireSheets(sheets);
  if (denied) return denied;
  const id = String(accroId || '').trim();
  if (!id) return { status: 400, error: 'Identifiant d’accrochage manquant.' };
  const doc = readPlan();
  const accro = doc.accrochages.find((a) => String(a.id) === id);
  if (!accro || !accro.row) return { status: 404, error: 'Accrochage introuvable.' };

  const [bx, by] = await Promise.all([
    lireCle(sheets, BETA_COLUMNS.accrochageX.gid, BETA_COLUMNS.accrochageX.key, accro.row),
    lireCle(sheets, BETA_COLUMNS.accrochageY.gid, BETA_COLUMNS.accrochageY.key, accro.row)
  ]);
  if (bx === '' && by === '') {
    return { status: 200, body: { ok: true, unchanged: true, accrochageId: id } };
  }

  const journalId = `salle-pos-${id}`;
  let journal;
  try {
    journal = await appendJournalEntries(journalId, [
      { qui: actor, quand: new Date().toISOString(), champ: BETA_COLUMNS.accrochageX.key, ancienne: bx, nouvelle: '', onglet: 'Accrochage', pk: id, row: accro.row },
      { qui: actor, quand: new Date().toISOString(), champ: BETA_COLUMNS.accrochageY.key, ancienne: by, nouvelle: '', onglet: 'Accrochage', pk: id, row: accro.row }
    ]);
  } catch {
    return { status: 503, error: 'Journal indisponible. Aucune écriture dans le classeur.' };
  }

  try {
    await ecrireCle(sheets, BETA_COLUMNS.accrochageX.gid, BETA_COLUMNS.accrochageX.key, accro.row, '');
    await ecrireCle(sheets, BETA_COLUMNS.accrochageY.gid, BETA_COLUMNS.accrochageY.key, accro.row, '');
    const [lx, ly] = await Promise.all([
      lireCle(sheets, BETA_COLUMNS.accrochageX.gid, BETA_COLUMNS.accrochageX.key, accro.row),
      lireCle(sheets, BETA_COLUMNS.accrochageY.gid, BETA_COLUMNS.accrochageY.key, accro.row)
    ]);
    if (lx !== '' || ly !== '') throw new Error('relecture incohérente');
  } catch {
    const restaure = await restaurerCellules(sheets, [
      { ...BETA_COLUMNS.accrochageX, row: accro.row, ancienne: bx },
      { ...BETA_COLUMNS.accrochageY, row: accro.row, ancienne: by }
    ]);
    try { await markLatestJournalCancelled(journalId, 'effacement refusé'); } catch {}
    return {
      status: 502,
      rollback: restaure ? 'ok' : 'unverified',
      error: restaure
        ? 'Effacement de la position refusé. Aucune modification conservée.'
        : 'Effacement refusé et restauration non prouvée : état à vérifier.'
    };
  }

  delete accro.x;
  delete accro.y;
  return { status: 200, body: { ok: true, reset: true, accrochageId: id, journalPath: journal.path } };
}

/**
 * Déplace une œuvre le long de son mur, dans les colonnes dédiées BET1X/BET1Y.
 * Ne touche jamais aux colonnes historiques. Journal, relecture, rollback.
 */
export async function setAccrochagePosition(accroId, xValue, yValue, actor = 'admin', sheets = null, opts = {}) {
  const denied = requireSheets(sheets);
  if (denied) return denied;
  const id = String(accroId || '').trim();
  if (!id) return { status: 400, error: 'Identifiant d’accrochage manquant.' };
  const x = entier(xValue);
  const y = entier(yValue);
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return { status: 400, error: 'Position x/y invalide.' };
  }
  if (x < 0 || y < 0) return { status: 400, error: 'La position doit être positive.' };

  const doc = readPlan();
  const accro = doc.accrochages.find((a) => String(a.id) === id);
  if (!accro) return { status: 404, error: 'Accrochage introuvable.' };
  if (!accro.row) return { status: 502, error: 'Ligne Accrochage inconnue.' };
  if (!asBool(accro.actif)) return { status: 400, error: 'Cet accrochage est inactif. Position refusée.' };

  const mur = doc.murs.find((m) => String(m.id) === String(accro.murId));
  if (!mur || !mur.row) return { status: 404, error: 'Mur de l’accrochage introuvable.' };
  if (!asBool(mur.actif)) return { status: 400, error: 'Ce mur est archivé. Position refusée.' };

  const [cx, cy, largeurAcc, hauteurAcc, largeurMurV, hauteurMurV, cimaiseMurV] = await Promise.all([
    valeurBetaOuHisto(sheets, BETA_COLUMNS.accrochageX, 'AcR5e6F7', accro.row),
    valeurBetaOuHisto(sheets, BETA_COLUMNS.accrochageY, 'AcR6f7G8', accro.row),
    lireCle(sheets, SHEET_GIDS.accrochage, 'AcR7g8H9', accro.row),
    lireCle(sheets, SHEET_GIDS.accrochage, 'AcR8h9I0', accro.row),
    valeurBetaOuHisto(sheets, BETA_COLUMNS.murLargeur, 'MuR5e6F7', mur.row),
    valeurBetaOuHisto(sheets, BETA_COLUMNS.murHauteur, 'MuR6f7G8', mur.row),
    valeurBetaOuHisto(sheets, BETA_COLUMNS.murCimaise, 'MuR7g8H9', mur.row)
  ]);
  const largeurMur = largeurMurV.valeur;
  const hauteurMur = hauteurMurV.valeur;
  const cimaiseMur = cimaiseMurV.valeur;

  const wAcc = Math.max(1, entier(largeurAcc, 50));
  const hAcc = Math.max(1, entier(hauteurAcc, 40));
  const wMur = Math.max(200, entier(largeurMur, 600));
  const hMur = Math.max(200, entier(hauteurMur, 280));
  const cimaise = Math.max(80, entier(cimaiseMur, 160));

  if (x + wAcc > wMur) {
    return { status: 400, error: `Position X hors mur : ${x} + ${wAcc} cm dépasse ${wMur} cm.` };
  }
  if (y - hAcc / 2 < 0 || y + hAcc / 2 > hMur - 10) {
    return { status: 400, error: `Position Y hors mur : l’œuvre dépasse la hauteur de ${hMur} cm.` };
  }
  if (y - hAcc / 2 < 40) {
    return { status: 400, error: 'L’œuvre serait sous la plinthe (moins de 40 cm du sol).' };
  }

  // Chevauchement avec une autre œuvre active du même mur.
  const autres = (doc.accrochages || []).filter(
    (a) => String(a.id) !== id && String(a.murId) === String(accro.murId) && asBool(a.actif)
  );
  const chevauche = autres.find((a) => {
    const ax = entier(a.x, NaN);
    const ay = entier(a.y, NaN);
    if (!Number.isFinite(ax) || !Number.isFinite(ay)) return false;
    const aw = Math.max(1, entier(a.largeur, 50));
    const ah = Math.max(1, entier(a.hauteur, 40));
    return (
      x < ax + aw &&
      x + wAcc > ax &&
      y - hAcc / 2 < ay + ah / 2 &&
      y + hAcc / 2 > ay - ah / 2
    );
  });
  if (chevauche) {
    const nom = chevauche.titre || chevauche.oeuvreId || chevauche.id;
    return {
      status: 409,
      overlap: true,
      error: `Cette position chevauche « ${nom} » sur le même mur. Choisissez une autre place.`
    };
  }

  const xActuel = entier(cx.valeur, NaN);
  const yActuel = entier(cy.valeur, NaN);
  if (opts.expectedX != null && entier(opts.expectedX) !== xActuel) {
    return { status: 409, error: 'Conflit : la position X a changé.', conflit: true, champ: 'BET1X', actuel: xActuel };
  }
  if (opts.expectedY != null && entier(opts.expectedY) !== yActuel) {
    return { status: 409, error: 'Conflit : la position Y a changé.', conflit: true, champ: 'BET1Y', actuel: yActuel };
  }
  if (x === xActuel && y === yActuel) {
    return { status: 200, body: { ok: true, unchanged: true, accrochageId: id, x, y } };
  }

  const changements = [];
  if (x !== xActuel) changements.push({ beta: BETA_COLUMNS.accrochageX, ancienne: cx.ancienneBeta, nouvelle: x, champ: BETA_COLUMNS.accrochageX.key });
  if (y !== yActuel) changements.push({ beta: BETA_COLUMNS.accrochageY, ancienne: cy.ancienneBeta, nouvelle: y, champ: BETA_COLUMNS.accrochageY.key });

  const journalId = `salle-pos-${id}`;
  let journal;
  try {
    journal = await appendJournalEntries(
      journalId,
      changements.map((c) => ({
        qui: actor,
        quand: new Date().toISOString(),
        champ: c.champ,
        ancienne: c.ancienne,
        nouvelle: String(c.nouvelle),
        onglet: 'Accrochage',
        pk: id,
        oeuvreId: accro.oeuvreId,
        row: accro.row
      }))
    );
  } catch {
    return { status: 503, error: 'Journal indisponible. Aucune écriture dans le classeur.' };
  }

  const ecrites = [];
  try {
    for (const c of changements) {
      // Inscrire la cellule AVANT l'écriture : si l'appel expire alors que
      // Sheets a appliqué la valeur, elle doit quand même être restaurée.
      ecrites.push(c);
      await ecrireCle(sheets, c.beta.gid, c.beta.key, accro.row, c.nouvelle);
    }
    for (const c of ecrites) {
      const relu = entier(await lireCle(sheets, c.beta.gid, c.beta.key, accro.row), NaN);
      if (relu !== c.nouvelle) throw new Error('relecture incohérente');
    }
  } catch {
    const restaure = await restaurerCellules(
      sheets,
      ecrites.map((c) => ({ ...c.beta, row: accro.row, ancienne: c.ancienne }))
    );
    try {
      await markLatestJournalCancelled(journalId, 'écriture ou relecture refusée');
    } catch {
      /* trace au mieux */
    }
    return {
      status: 502,
      rollback: restaure ? 'ok' : 'unverified',
      error: restaure
        ? 'Écriture de la position refusée. Aucune modification conservée.'
        : 'Écriture refusée et restauration non prouvée : état à vérifier.'
    };
  }

  accro.x = x;
  accro.y = y;
  return {
    status: 200,
    body: {
      ok: true,
      mode: 'sheets',
      accrochageId: id,
      x,
      y,
      writes: ecrites.map((c) => ({ sheet: 'accrochage', col: c.beta.key, row: accro.row, value: c.nouvelle })),
      journalPath: journal.path
    }
  };
}

/** Modifie la géométrie ou la finition d'un mur dans les colonnes dédiées BET1*. */
export async function setMurChamps(murId, champs = {}, actor = 'admin', sheets = null, opts = {}) {
  const denied = requireSheets(sheets);
  if (denied) return denied;
  const id = String(murId || '').trim();
  if (!id) return { status: 400, error: 'Identifiant de mur manquant.' };

  const doc = readPlan();
  const mur = doc.murs.find((m) => String(m.id) === id);
  if (!mur || !mur.row) return { status: 404, error: 'Mur introuvable.' };
  if (!asBool(mur.actif)) return { status: 400, error: 'Ce mur est archivé. Modification refusée.' };

  const mapping = {
    largeur: { beta: BETA_COLUMNS.murLargeur, hist: 'MuR5e6F7', min: 200, max: 3000 },
    hauteur: { beta: BETA_COLUMNS.murHauteur, hist: 'MuR6f7G8', min: 200, max: 600 },
    cimaise: { beta: BETA_COLUMNS.murCimaise, hist: 'MuR7g8H9', min: 80, max: 260 },
    arche: { beta: BETA_COLUMNS.murArche, hist: 'MuR8h9I0', min: 0, max: 2000 },
    enduit: { beta: BETA_COLUMNS.murEnduit, hist: 'MuR9i0J1', min: 0, max: 0 }
  };
  const cles = Object.keys(champs).filter((k) => mapping[k] && champs[k] !== undefined);
  if (!cles.length) return { status: 400, error: 'Aucun champ de mur à modifier.' };

  const actuels = {};
  for (const cle of Object.keys(mapping)) {
    actuels[cle] = await valeurBetaOuHisto(sheets, mapping[cle].beta, mapping[cle].hist, mur.row);
  }

  const futurs = {};
  for (const cle of cles) {
    if (cle === 'enduit') {
      const value = String(champs[cle] ?? '').trim();
      if (!ENDUITS_AUTORISES.includes(value)) return { status: 400, error: 'Enduit inconnu.' };
      futurs[cle] = value;
      continue;
    }
    const value = entier(champs[cle]);
    if (!Number.isFinite(value) || value < mapping[cle].min || value > mapping[cle].max) {
      return { status: 400, error: `${cle} hors bornes (${mapping[cle].min}–${mapping[cle].max}).` };
    }
    futurs[cle] = value;
  }

  const largeur = futurs.largeur ?? entier(actuels.largeur?.valeur, 600);
  const hauteur = futurs.hauteur ?? entier(actuels.hauteur?.valeur, 280);
  const cimaise = futurs.cimaise ?? entier(actuels.cimaise?.valeur, 160);
  let arche = futurs.arche ?? entier(actuels.arche?.valeur, 0);
  if (cimaise > hauteur - 40) return { status: 400, error: 'La cimaise doit rester sous la hauteur du mur.' };
  if (arche > largeur - 120) arche = 0;
  if ('arche' in futurs) futurs.arche = arche;

  for (const [cle, meta] of Object.entries(opts.expected || {})) {
    if (!mapping[cle]) continue;
    const actuel = actuels[cle]?.valeur ?? '';
    const identique =
      cle === 'enduit'
        ? String(meta ?? '').trim() === String(actuel).trim()
        : entier(meta, NaN) === entier(actuel, NaN);
    if (!identique) {
      return { status: 409, error: `Conflit : ${cle} a changé.`, conflit: true, champ: mapping[cle].beta.key, actuel };
    }
  }

  const changements = [];
  for (const cle of cles) {
    const actuel = actuels[cle];
    const nouvelle = futurs[cle];
    const effective = cle === 'enduit' ? actuel.valeur : entier(actuel.valeur, NaN);
    if (String(effective) === String(nouvelle)) continue;
    // ancienneBeta = contenu réel de la cellule ; valeur = valeur effective
    // (bêta si remplie, sinon historique). Le rollback doit remettre le réel.
    changements.push({ cle, beta: mapping[cle].beta, ancienne: actuel.ancienneBeta, nouvelle, champ: mapping[cle].beta.key });
  }
  if (!changements.length) return { status: 200, body: { ok: true, unchanged: true, murId: id } };

  const journalId = `salle-mur-${id}`;
  let journal;
  try {
    journal = await appendJournalEntries(
      journalId,
      changements.map((c) => ({
        qui: actor,
        quand: new Date().toISOString(),
        champ: c.champ,
        ancienne: c.ancienne,
        nouvelle: String(c.nouvelle),
        onglet: 'Mur',
        pk: id,
        row: mur.row
      }))
    );
  } catch {
    return { status: 503, error: 'Journal indisponible. Aucune écriture dans le classeur.' };
  }

  const ecrites = [];
  try {
    for (const c of changements) {
      ecrites.push(c);
      await ecrireCle(sheets, c.beta.gid, c.beta.key, mur.row, c.nouvelle);
    }
    for (const c of ecrites) {
      const relu = await lireCle(sheets, c.beta.gid, c.beta.key, mur.row);
      if (String(relu) !== String(c.nouvelle)) throw new Error('relecture incohérente');
    }
  } catch {
    const restaure = await restaurerCellules(
      sheets,
      ecrites.map((c) => ({ ...c.beta, row: mur.row, ancienne: c.ancienne }))
    );
    try {
      await markLatestJournalCancelled(journalId, 'écriture ou relecture refusée');
    } catch {
      /* trace au mieux */
    }
    return {
      status: 502,
      rollback: restaure ? 'ok' : 'unverified',
      error: restaure
        ? 'Écriture du mur refusée. Aucune modification conservée.'
        : 'Écriture refusée et restauration non prouvée : état à vérifier.'
    };
  }

  Object.assign(mur, futurs);
  return {
    status: 200,
    body: {
      ok: true,
      mode: 'sheets',
      murId: id,
      champs: Object.fromEntries(changements.map((c) => [c.cle, c.nouvelle])),
      writes: ecrites.map((c) => ({ sheet: 'mur', col: c.beta.key, row: mur.row, value: c.nouvelle })),
      journalPath: journal.path
    }
  };
}

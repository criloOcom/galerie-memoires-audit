/**
 * Preuve : moveAccrochage / setMurActif appellent bien le relais d’écriture (mock).
 * Aucune écriture classeur réelle.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { bindJournalKv, deleteJournalFile } from '../src/journal-store.mjs';
import {
  __replacePlanForTests,
  __seedPlan,
  moveAccrochage,
  resetAccrochagePosition,
  setAccrochagePosition,
  setMurActif,
  setMurChamps,
  SALLES_IDS
} from '../src/salles-store.mjs';
import { SHEET_GIDS } from '../src/sheet-ids.mjs';

function key(gid, a1) {
  return `${gid}!${a1}`;
}

const COLONNES = {
  [SHEET_GIDS.accrochage]: {
    MuR1a2B3: 'B',
    AcR5e6F7: 'E',
    AcR6f7G8: 'F',
    AcR7g8H9: 'G',
    AcR8h9I0: 'H',
    AcR9i0J1: 'I',
    AcR0j1K2: 'J',
    BET1X: 'L',
    BET1Y: 'M'
  },
  [SHEET_GIDS.mur]: {
    MuR5e6F7: 'E',
    MuR6f7G8: 'F',
    MuR7g8H9: 'G',
    MuR8h9I0: 'H',
    MuR9i0J1: 'I',
    MuR7q8R9: 'Q',
    BET1W: 'S',
    BET1H: 'T',
    BET1C: 'U',
    BET1A: 'V',
    BET1E: 'W'
  }
};

function makeMockSheets(initial = {}) {
  const cells = new Map(Object.entries(initial));
  const calls = [];
  return {
    calls,
    cells,
    async columnFor(gid, key) {
      const col = COLONNES[Number(gid)]?.[String(key)];
      if (!col) throw new Error(`colonne ${key} inconnue`);
      return col;
    },
    async readCell(gid, a1) {
      const k = key(gid, a1);
      calls.push({ op: 'read', gid, a1 });
      return cells.has(k) ? cells.get(k) : '';
    },
    async writeCell(gid, a1, value) {
      const k = key(gid, a1);
      calls.push({ op: 'write', gid, a1, value });
      cells.set(k, value);
    }
  };
}

/** Accrochage actif sur mur actif, œuvre sans autre accrochage actif. */
function pickMovable(seed) {
  return seed.accrochages.find((a) => {
    if (!a.actif || !a.row) return false;
    const mur = seed.murs.find((m) => m.id === a.murId);
    if (!mur?.actif) return false;
    const others = seed.accrochages.filter(
      (x) => x.actif && x.oeuvreId === a.oeuvreId && x.id !== a.id
    );
    return others.length === 0;
  });
}

function pickDest(seed, fromMurId) {
  return seed.murs.find((m) => {
    if (!m.actif || m.id === fromMurId || !m.row) return false;
    const used = seed.accrochages.filter((a) => a.murId === m.id && a.actif).length;
    return (m.emplacements || 0) > used;
  });
}

test('moveAccrochage échoue sans relais (pas d’écriture silencieuse mémoire)', async () => {
  const seed = __seedPlan();
  await __replacePlanForTests(seed);
  const active = seed.accrochages.find((a) => a.actif && a.murId && a.row);
  const dest = seed.murs.find((m) => m.actif && m.id !== active.murId && (m.emplacements || 0) > 0);
  assert.ok(active && dest);
  const result = await moveAccrochage(active.id, dest.id, 'test');
  assert.equal(result.status, 502);
  assert.match(result.error, /Relais classeur/i);
});

test('moveAccrochage écrit la colonne B du gid accrochage', async () => {
  const seed = __seedPlan();
  await __replacePlanForTests(structuredClone(seed));

  const active = pickMovable(seed);
  assert.ok(active, 'accrochage déplaçable');
  const dest = pickDest(seed, active.murId);
  assert.ok(dest, 'mur cible disponible');

  const accroCell = key(SHEET_GIDS.accrochage, `B${active.row}`);
  const sheets = makeMockSheets({
    [accroCell]: active.murId,
    [key(SHEET_GIDS.mur, `Q${dest.row}`)]: 'TRUE'
  });

  const result = await moveAccrochage(active.id, dest.id, 'preuve', sheets, {
    expectedMurId: active.murId
  });
  assert.equal(result.status, 200, JSON.stringify(result));
  assert.equal(result.body.mode, 'sheets');
  assert.ok(result.body.writes?.length >= 1);
  assert.equal(result.body.writes[0].id, SALLES_IDS.accroMur);

  const writes = sheets.calls.filter((c) => c.op === 'write');
  assert.ok(writes.length >= 1, 'au moins une écriture');
  assert.equal(writes[0].gid, SHEET_GIDS.accrochage);
  assert.equal(writes[0].a1, `B${active.row}`);
  assert.equal(writes[0].value, dest.id);

  const reads = sheets.calls.filter((c) => c.op === 'read');
  assert.ok(
    reads.some((c) => c.gid === SHEET_GIDS.accrochage && c.a1 === `B${active.row}`),
    'prélecture accrochage par gid'
  );
});

test('setMurActif écrit la colonne Q du gid mur', async () => {
  const seed = __seedPlan();
  await __replacePlanForTests(structuredClone(seed));
  const mur = seed.murs.find((m) => m.actif && m.row);
  assert.ok(mur);
  const murCell = key(SHEET_GIDS.mur, `Q${mur.row}`);
  const sheets = makeMockSheets({ [murCell]: 'TRUE' });

  const result = await setMurActif(mur.id, false, 'preuve', sheets, { expectedActif: 'TRUE' });
  assert.equal(result.status, 200, result.error);
  const writes = sheets.calls.filter((c) => c.op === 'write');
  assert.equal(writes.length, 1);
  assert.equal(writes[0].gid, SHEET_GIDS.mur);
  assert.equal(writes[0].a1, `Q${mur.row}`);
  assert.equal(writes[0].value, 'FALSE');
});

test('conflit si la cellule accrochage a changé entre-temps', async () => {
  const seed = __seedPlan();
  await __replacePlanForTests(structuredClone(seed));
  const active = pickMovable(seed);
  const dest = pickDest(seed, active.murId);
  assert.ok(active && dest);
  const sheets = makeMockSheets({
    [key(SHEET_GIDS.accrochage, `B${active.row}`)]: 'MUR-AUTRE',
    [key(SHEET_GIDS.mur, `Q${dest.row}`)]: 'TRUE'
  });

  const result = await moveAccrochage(active.id, dest.id, 'preuve', sheets, {
    expectedMurId: active.murId
  });
  assert.equal(result.status, 409, result.error);
  assert.equal(result.conflit, true);
  assert.equal(sheets.calls.filter((c) => c.op === 'write').length, 0);
});

test('journal en échec → aucune écriture classeur (#31)', async () => {
  const seed = __seedPlan();
  await __replacePlanForTests(structuredClone(seed));
  const active = pickMovable(seed);
  const dest = pickDest(seed, active.murId);
  assert.ok(active && dest);

  bindJournalKv({
    async get() {
      return null;
    },
    async put() {
      throw new Error('KV journal refusé');
    }
  });

  const accroCell = key(SHEET_GIDS.accrochage, `B${active.row}`);
  const sheets = makeMockSheets({
    [accroCell]: active.murId,
    [key(SHEET_GIDS.mur, `Q${dest.row}`)]: 'TRUE'
  });

  try {
    const result = await moveAccrochage(active.id, dest.id, 'preuve', sheets, {
      expectedMurId: active.murId
    });
    assert.equal(result.status, 503, result.error);
    assert.match(result.error, /Journal indisponible/i);
    assert.equal(sheets.calls.filter((c) => c.op === 'write').length, 0);
  } finally {
    bindJournalKv(null);
  }

  // Mémoire intacte : un second essai avec journal OK doit réussir depuis le mur source.
  const retry = makeMockSheets({
    [key(SHEET_GIDS.accrochage, `B${active.row}`)]: active.murId,
    [key(SHEET_GIDS.mur, `Q${dest.row}`)]: 'TRUE'
  });
  const again = await moveAccrochage(active.id, dest.id, 'preuve', retry, {
    expectedMurId: active.murId
  });
  assert.equal(again.status, 200, again.error);
  await deleteJournalFile(`salle-accro-${active.id}`);
});

test('déplacement puis retour → autorisé (#32)', async () => {
  const seed = __seedPlan();
  await __replacePlanForTests(structuredClone(seed));
  const active = pickMovable(seed);
  assert.ok(active, 'accrochage déplaçable');
  const fromMurId = active.murId;
  const dest = pickDest(seed, fromMurId);
  assert.ok(dest, 'mur cible disponible');

  const sheets = makeMockSheets({
    [key(SHEET_GIDS.accrochage, `B${active.row}`)]: fromMurId,
    [key(SHEET_GIDS.mur, `Q${dest.row}`)]: 'TRUE',
    [key(SHEET_GIDS.mur, `Q${seed.murs.find((m) => m.id === fromMurId).row}`)]: 'TRUE'
  });

  const aller = await moveAccrochage(active.id, dest.id, 'preuve', sheets, {
    expectedMurId: fromMurId
  });
  assert.equal(aller.status, 200, aller.error);
  assert.equal(aller.body.toMurId, dest.id);

  // Cellule mock déjà à dest ; expectedMurId = dest pour le retour
  const retour = await moveAccrochage(active.id, fromMurId, 'preuve', sheets, {
    expectedMurId: dest.id
  });
  assert.equal(retour.status, 200, retour.error || JSON.stringify(retour));
  assert.equal(retour.body.toMurId, fromMurId);
  assert.equal(retour.body.fromMurId, dest.id);

  const writes = sheets.calls.filter((c) => c.op === 'write');
  assert.equal(writes.length, 2);
  assert.equal(writes[0].value, dest.id);
  assert.equal(writes[1].value, fromMurId);

  await deleteJournalFile(`salle-accro-${active.id}`);
});

test('plan périmé (autre isolate) : le retour reste autorisé', async () => {
  const seed = __seedPlan();
  await __replacePlanForTests(structuredClone(seed));
  const active = pickMovable(seed);
  const dest = pickDest(seed, active.murId);
  assert.ok(active && dest);

  const sheets = makeMockSheets({
    [key(SHEET_GIDS.accrochage, `B${active.row}`)]: active.murId,
    [key(SHEET_GIDS.mur, `Q${dest.row}`)]: 'TRUE',
    [key(SHEET_GIDS.mur, `Q${seed.murs.find((m) => m.id === active.murId).row}`)]: 'TRUE'
  });

  const aller = await moveAccrochage(active.id, dest.id, 'test', sheets, {
    expectedMurId: active.murId
  });
  assert.equal(aller.status, 200, aller.error);

  // Un autre isolate recharge le plan depuis l'export : il croit encore l'œuvre à l'origine.
  await __replacePlanForTests(structuredClone(seed));

  const retour = await moveAccrochage(active.id, active.murId, 'test', sheets);
  assert.equal(retour.status, 200, retour.error || JSON.stringify(retour));
  assert.equal(retour.body.toMurId, active.murId);

  await deleteJournalFile(`salle-accro-${active.id}`);
});

test.after(async () => {
  bindJournalKv(null);
  await __replacePlanForTests(__seedPlan());
});

test('setAccrochagePosition écrit L/M (colonnes dédiées), jamais E/F', async () => {
  const seed = __seedPlan();
  await __replacePlanForTests(structuredClone(seed));
  const accro = seed.accrochages.find((a) => a.actif && a.row && a.murId);
  const mur = seed.murs.find((m) => m.id === accro.murId && m.actif && m.row);
  assert.ok(accro && mur);

  const sheets = makeMockSheets({
    [key(SHEET_GIDS.accrochage, `B${accro.row}`)]: accro.murId,
    [key(SHEET_GIDS.accrochage, `E${accro.row}`)]: '120',
    [key(SHEET_GIDS.accrochage, `F${accro.row}`)]: '160',
    [key(SHEET_GIDS.accrochage, `G${accro.row}`)]: '60',
    [key(SHEET_GIDS.accrochage, `H${accro.row}`)]: '40',
    [key(SHEET_GIDS.accrochage, `J${accro.row}`)]: 'TRUE',
    [key(SHEET_GIDS.mur, `E${mur.row}`)]: '1200',
    [key(SHEET_GIDS.mur, `F${mur.row}`)]: '330',
    [key(SHEET_GIDS.mur, `G${mur.row}`)]: '158',
    [key(SHEET_GIDS.mur, `Q${mur.row}`)]: 'TRUE'
  });

  const result = await setAccrochagePosition(accro.id, 300, 170, 'preuve', sheets, {
    expectedX: 120,
    expectedY: 160
  });
  assert.equal(result.status, 200, JSON.stringify(result));
  const writes = sheets.calls.filter((c) => c.op === 'write');
  assert.equal(writes[0].a1, `L${accro.row}`);
  assert.equal(String(writes[0].value), '300');
  assert.equal(writes[1].a1, `M${accro.row}`);
  assert.equal(String(writes[1].value), '170');
  assert.equal(writes.some((c) => c.a1 === `E${accro.row}` || c.a1 === `F${accro.row}`), false);
});

test('setAccrochagePosition refuse hors mur et conflit sans écrire', async () => {
  const seed = __seedPlan();
  await __replacePlanForTests(structuredClone(seed));
  const accro = seed.accrochages.find((a) => a.actif && a.row && a.murId);
  const mur = seed.murs.find((m) => m.id === accro.murId && m.actif && m.row);
  const sheets = makeMockSheets({
    [key(SHEET_GIDS.accrochage, `E${accro.row}`)]: '100',
    [key(SHEET_GIDS.accrochage, `F${accro.row}`)]: '160',
    [key(SHEET_GIDS.accrochage, `G${accro.row}`)]: '40',
    [key(SHEET_GIDS.accrochage, `H${accro.row}`)]: '40',
    [key(SHEET_GIDS.accrochage, `J${accro.row}`)]: 'TRUE',
    [key(SHEET_GIDS.mur, `E${mur.row}`)]: '1200',
    [key(SHEET_GIDS.mur, `F${mur.row}`)]: '330',
    [key(SHEET_GIDS.mur, `G${mur.row}`)]: '158',
    [key(SHEET_GIDS.mur, `Q${mur.row}`)]: 'TRUE'
  });

  const hors = await setAccrochagePosition(accro.id, 5000, 160, 'preuve', sheets);
  assert.equal(hors.status, 400);
  assert.equal(sheets.calls.filter((c) => c.op === 'write').length, 0);

  const conflit = await setAccrochagePosition(accro.id, 200, 160, 'preuve', sheets, {
    expectedX: 999
  });
  assert.equal(conflit.status, 409);
  assert.equal(sheets.calls.filter((c) => c.op === 'write').length, 0);
});

test('setMurChamps écrit S/T/U/V/W et refuse la cimaise hors hauteur', async () => {
  const seed = __seedPlan();
  await __replacePlanForTests(structuredClone(seed));
  const mur = seed.murs.find((m) => m.actif && m.row);
  assert.ok(mur);
  const sheets = makeMockSheets({
    [key(SHEET_GIDS.mur, `E${mur.row}`)]: '1200',
    [key(SHEET_GIDS.mur, `F${mur.row}`)]: '330',
    [key(SHEET_GIDS.mur, `G${mur.row}`)]: '158',
    [key(SHEET_GIDS.mur, `H${mur.row}`)]: '0',
    [key(SHEET_GIDS.mur, `I${mur.row}`)]: 'blanc-mat',
    [key(SHEET_GIDS.mur, `Q${mur.row}`)]: 'TRUE'
  });

  const result = await setMurChamps(mur.id, { largeur: 1250, enduit: 'bleu-nuit' }, 'preuve', sheets, {
    expected: { largeur: 1200, hauteur: 330, cimaise: 158, arche: 0, enduit: 'blanc-mat' }
  });
  assert.equal(result.status, 200, JSON.stringify(result));
  const writes = sheets.calls.filter((c) => c.op === 'write');
  assert.deepEqual(writes.map((w) => w.a1).sort(), [`S${mur.row}`, `W${mur.row}`].sort());
  assert.equal(String(writes.find((w) => w.a1 === `S${mur.row}`).value), '1250');
  assert.equal(writes.find((w) => w.a1 === `W${mur.row}`).value, 'bleu-nuit');

  const avant = sheets.calls.filter((c) => c.op === 'write').length;
  const conflitEnduit = await setMurChamps(mur.id, { enduit: 'bleu-nuit' }, 'preuve', sheets, {
    expected: { enduit: 'vert-empire' }
  });
  assert.equal(conflitEnduit.status, 409);

  const invalide = await setMurChamps(mur.id, { cimaise: 300 }, 'preuve', sheets);
  assert.equal(invalide.status, 400);
  assert.equal(sheets.calls.filter((c) => c.op === 'write').length, avant);
});

test('resetAccrochagePosition efface L/M et laisse la position historique', async () => {
  const seed = __seedPlan();
  await __replacePlanForTests(structuredClone(seed));
  const accro = seed.accrochages.find((a) => a.actif && a.row && a.murId);
  assert.ok(accro);
  const sheets = makeMockSheets({
    [key(SHEET_GIDS.accrochage, `L${accro.row}`)]: '300',
    [key(SHEET_GIDS.accrochage, `M${accro.row}`)]: '170'
  });
  const result = await resetAccrochagePosition(accro.id, 'preuve', sheets);
  assert.equal(result.status, 200, JSON.stringify(result));
  assert.equal(sheets.cells.get(key(SHEET_GIDS.accrochage, `L${accro.row}`)), '');
  assert.equal(sheets.cells.get(key(SHEET_GIDS.accrochage, `M${accro.row}`)), '');
  const writes = sheets.calls.filter((c) => c.op === 'write');
  assert.deepEqual(writes.map((w) => w.a1).sort(), [`L${accro.row}`, `M${accro.row}`].sort());
});


test('moveAccrochage restaure l’ancienne valeur si la relecture diverge', async () => {
  const seed = __seedPlan();
  await __replacePlanForTests(structuredClone(seed));
  const active = pickMovable(seed);
  const dest = pickDest(seed, active.murId);
  assert.ok(active && dest);

  let valeur = active.murId;
  let ecritures = 0;
  const sheets = {
    calls: [],
    async columnFor(gid, key) {
      const col = COLONNES[Number(gid)]?.[String(key)];
      if (!col) throw new Error('colonne inconnue');
      return col;
    },
    async readCell(gid, a1) {
      if (Number(gid) === SHEET_GIDS.accrochage && a1 === `B${active.row}`) {
        return ecritures === 1 ? 'MUR-BIDON' : valeur;
      }
      if (Number(gid) === SHEET_GIDS.mur && a1.startsWith('Q')) return 'TRUE';
      return '';
    },
    async writeCell(gid, a1, v) {
      if (Number(gid) === SHEET_GIDS.accrochage && a1 === `B${active.row}`) {
        valeur = String(v);
        ecritures += 1;
      }
    }
  };
  const result = await moveAccrochage(active.id, dest.id, 'preuve', sheets);
  assert.equal(result.status, 502);
  assert.equal(result.rollback, 'ok');
  assert.equal(valeur, active.murId);
  assert.equal(ecritures, 2);
});

test('une écriture appliquée puis perdue est restaurée (timeout ambigu)', async () => {
  const seed = __seedPlan();
  await __replacePlanForTests(structuredClone(seed));
  const accro = seed.accrochages.find((a) => a.actif && a.row && a.murId);
  const mur = seed.murs.find((m) => m.id === accro.murId && m.actif && m.row);
  const cells = new Map([
    [key(SHEET_GIDS.accrochage, `E${accro.row}`), '120'],
    [key(SHEET_GIDS.accrochage, `F${accro.row}`), '160'],
    [key(SHEET_GIDS.accrochage, `G${accro.row}`), '40'],
    [key(SHEET_GIDS.accrochage, `H${accro.row}`), '40'],
    [key(SHEET_GIDS.accrochage, `J${accro.row}`), 'TRUE'],
    [key(SHEET_GIDS.mur, `E${mur.row}`), '1200'],
    [key(SHEET_GIDS.mur, `F${mur.row}`), '330'],
    [key(SHEET_GIDS.mur, `G${mur.row}`), '158'],
    [key(SHEET_GIDS.mur, `Q${mur.row}`), 'TRUE']
  ]);
  let premier = true;
  const sheets = {
    async columnFor(gid, keyName) {
      const col = COLONNES[Number(gid)]?.[String(keyName)];
      if (!col) throw new Error('colonne inconnue');
      return col;
    },
    async readCell(gid, a1) {
      return cells.get(key(gid, a1)) ?? '';
    },
    async writeCell(gid, a1, value) {
      cells.set(key(gid, a1), String(value));
      if (a1 === `L${accro.row}` && premier) {
        premier = false;
        throw new Error('timeout après application');
      }
    }
  };
  assert.equal(cells.get(key(SHEET_GIDS.accrochage, `E${accro.row}`)), '120', 'valeur historique 120 présente');
  assert.equal(cells.get(key(SHEET_GIDS.accrochage, `L${accro.row}`)), undefined, 'cellule bêta vide au départ');
  const result = await setAccrochagePosition(accro.id, 300, 160, 'preuve', sheets);
  assert.equal(result.status, 502);
  assert.equal(result.rollback, 'ok');
  assert.equal(cells.get(key(SHEET_GIDS.accrochage, `L${accro.row}`)), '', 'la cellule bêta redevient vide');
});


test('setMurChamps restaure une cellule bêta initialement vide', async () => {
  const seed = __seedPlan();
  await __replacePlanForTests(structuredClone(seed));
  const mur = seed.murs.find((m) => m.actif && m.row);
  const cells = new Map([
    [key(SHEET_GIDS.mur, `E${mur.row}`), '1200'],
    [key(SHEET_GIDS.mur, `F${mur.row}`), '330'],
    [key(SHEET_GIDS.mur, `G${mur.row}`), '158'],
    [key(SHEET_GIDS.mur, `H${mur.row}`), '0'],
    [key(SHEET_GIDS.mur, `I${mur.row}`), 'blanc-mat'],
    [key(SHEET_GIDS.mur, `Q${mur.row}`), 'TRUE']
  ]);
  let premier = true;
  const sheets = {
    async columnFor(gid, keyName) {
      const col = COLONNES[Number(gid)]?.[String(keyName)];
      if (!col) throw new Error('colonne inconnue');
      return col;
    },
    async readCell(gid, a1) { return cells.get(key(gid, a1)) ?? ''; },
    async writeCell(gid, a1, value) {
      cells.set(key(gid, a1), String(value));
      if (a1 === `S${mur.row}` && premier) {
        premier = false;
        throw new Error('timeout après application');
      }
    }
  };
  const result = await setMurChamps(mur.id, { largeur: 1250 }, 'preuve', sheets);
  assert.equal(result.status, 502);
  assert.equal(result.rollback, 'ok');
  assert.equal(cells.get(key(SHEET_GIDS.mur, `S${mur.row}`)), '');
});

test('setMurChamps restaure toutes les cellules après échec sur la seconde', async () => {
  const seed = __seedPlan();
  await __replacePlanForTests(structuredClone(seed));
  const mur = seed.murs.find((m) => m.actif && m.row);
  const cells = new Map([
    [key(SHEET_GIDS.mur, `E${mur.row}`), '1200'],
    [key(SHEET_GIDS.mur, `F${mur.row}`), '330'],
    [key(SHEET_GIDS.mur, `G${mur.row}`), '158'],
    [key(SHEET_GIDS.mur, `H${mur.row}`), '0'],
    [key(SHEET_GIDS.mur, `I${mur.row}`), 'blanc-mat'],
    [key(SHEET_GIDS.mur, `Q${mur.row}`), 'TRUE']
  ]);
  let echecW = true;
  const sheets = {
    async columnFor(gid, keyName) {
      const col = COLONNES[Number(gid)]?.[String(keyName)];
      if (!col) throw new Error('colonne inconnue');
      return col;
    },
    async readCell(gid, a1) { return cells.get(key(gid, a1)) ?? ''; },
    async writeCell(gid, a1, value) {
      cells.set(key(gid, a1), String(value));
      if (a1 === `W${mur.row}` && echecW) {
        echecW = false;
        throw new Error('timeout sur la seconde');
      }
    }
  };
  const result = await setMurChamps(mur.id, { largeur: 1250, enduit: 'bleu-nuit' }, 'preuve', sheets);
  assert.equal(result.status, 502);
  assert.equal(result.rollback, 'ok');
  assert.equal(cells.get(key(SHEET_GIDS.mur, `S${mur.row}`)), '');
  assert.equal(cells.get(key(SHEET_GIDS.mur, `W${mur.row}`)), '');
});

test('setAccrochagePosition refuse un chevauchement sans écrire', async () => {
  const plan = {
    batiments: [{ id: 'BAT-001', nom: 'Test', actif: true }],
    pieces: [{ id: 'SAL-T', nom: 'Salle test', batimentId: 'BAT-001', actif: true }],
    murs: [{
      id: 'MUR-T', nom: 'Mur test', pieceId: 'SAL-T', batimentId: 'BAT-001',
      orientation: 'north', role: 'test', actif: true, row: 7,
      largeur: 600, hauteur: 300, cimaise: 160, arche: 0, enduit: 'blanc-mat'
    }],
    accrochages: [
      { id: 'ACC-T1', murId: 'MUR-T', oeuvreId: 'OEUVRE-T1', actif: true, row: 7,
        x: 100, y: 160, largeur: 80, hauteur: 60, titre: 'Tableau A' },
      { id: 'ACC-T2', murId: 'MUR-T', oeuvreId: 'OEUVRE-T2', actif: true, row: 8,
        x: 250, y: 160, largeur: 80, hauteur: 60, titre: 'Tableau B' }
    ]
  };
  await __replacePlanForTests(plan);
  try {
    const sheets = makeMockSheets({
      [key(SHEET_GIDS.mur, 'E7')]: '600',
      [key(SHEET_GIDS.mur, 'F7')]: '300',
      [key(SHEET_GIDS.mur, 'G7')]: '160',
      [key(SHEET_GIDS.accrochage, 'G7')]: '80',
      [key(SHEET_GIDS.accrochage, 'H7')]: '60'
    });
    const result = await setAccrochagePosition('ACC-T1', 250, 160, 'test', sheets);
    assert.equal(result.status, 409, JSON.stringify(result));
    assert.equal(result.overlap, true);
    assert.match(result.error, /chevauche/i);
    assert.equal(sheets.calls.filter((c) => c.op === 'write').length, 0);
  } finally {
    await __replacePlanForTests(__seedPlan());
  }
});
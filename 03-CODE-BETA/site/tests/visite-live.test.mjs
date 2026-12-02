import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  ACCROCHAGE_KEYS,
  JONCTION_KEYS,
  MUR_KEYS,
  mergeBat,
  parseAccrochages,
  parseJonctions,
  parseMurs,
  parseMursStatut
} from '../src/visite-live.mjs';

const base = JSON.parse(
  readFileSync(join(import.meta.dir, '../public/visite-data/murs/BAT-001.json'), 'utf8')
);

/** Construit une grille factice : ligne 2 = clés, données à partir de la ligne 5. */
function grille(keys, rows) {
  const names = Object.keys(keys);
  const width = names.length;
  const keyRow = names.map((name) => keys[name]);
  const values = [new Array(width).fill(''), keyRow, new Array(width).fill(''), new Array(width).fill('')];
  for (const row of rows) {
    const line = new Array(width).fill('');
    for (const [name, value] of Object.entries(row)) {
      const i = names.indexOf(name);
      if (i >= 0) line[i] = value;
    }
    values.push(line);
  }
  return values;
}

function lignesMurs() {
  return base.murs.map((m) => ({
    id: m.id,
    nom: m.nom,
    salle: m.salle,
    orientation: m.orientation,
    largeur: m.largeur,
    hauteur: m.hauteur,
    cimaise: m.cimaise,
    arche: m.arche,
    enduit: m.enduit,
    rendu: m.rendu,
    texture: m.texture,
    emplacements: m.emplacements,
    ordre: m.ordre,
    pieceId: m.pieceId,
    role: m.role,
    actif: 'TRUE',
    batimentId: m.batimentId
  }));
}

function lignesAccrochages() {
  return base.accrochages.map((a) => ({
    id: a.id,
    mur: a.mur,
    oeuvre: a.oeuvre,
    emplacement: a.emplacement,
    x: a.x,
    y: a.y,
    largeur: a.largeur,
    hauteur: a.hauteur,
    cadre: a.cadre,
    actif: 'TRUE'
  }));
}

function lignesJonctions() {
  return base.jonctions.map((j) => ({
    id: j.id,
    murA: j.murA,
    murB: j.murB,
    type: j.type,
    decalage: j.decalage,
    largeur: j.largeur,
    hauteur: j.hauteur,
    libelle: j.libelle,
    actif: 'TRUE',
    batimentId: j.batimentId
  }));
}

function live() {
  return {
    murs: parseMurs(grille(MUR_KEYS, lignesMurs())),
    accrochages: parseAccrochages(grille(ACCROCHAGE_KEYS, lignesAccrochages())),
    jonctions: parseJonctions(grille(JONCTION_KEYS, lignesJonctions()))
  };
}

describe('snapshot vivant de la visite', () => {
  test('parité : une lecture inchangée reproduit exactement le fichier figé', () => {
    const fusion = mergeBat(base, live(), 'BAT-001');
    expect(fusion.murs).toEqual(base.murs);
    expect(fusion.accrochages).toEqual(base.accrochages);
    expect(fusion.jonctions).toEqual(base.jonctions);
    expect(fusion.pieces).toEqual(base.pieces);
    expect(fusion.volumes).toEqual(base.volumes);
    expect(fusion.snapshot.source).toBe('classeur');
  });

  test('une modification de cimaise et d’enduit est publiée', () => {
    const l = live();
    const mur = l.murs.find((m) => m.id === 'MUR-0005');
    mur.cimaise = 172;
    mur.enduit = 'bleu-nuit';
    const fusion = mergeBat(base, l, 'BAT-001');
    const publie = fusion.murs.find((m) => m.id === 'MUR-0005');
    expect(publie.cimaise).toBe(172);
    expect(publie.enduit).toBe('bleu-nuit');
    expect(publie.batimentId).toBe('BAT-001');
    expect(publie.rev).toBe(base.murs.find((m) => m.id === 'MUR-0005').rev);
  });

  test('un déplacement x/y est publié', () => {
    const l = live();
    const acc = l.accrochages[0];
    acc.x = 321;
    acc.y = 145;
    const fusion = mergeBat(base, l, 'BAT-001');
    const publie = fusion.accrochages.find((a) => a.id === acc.id);
    expect(publie.x).toBe(321);
    expect(publie.y).toBe(145);
  });

  test('un mur archivé et ses accrochages disparaissent de la visite', () => {
    const l = live();
    const mur = 'MUR-0005';
    l.murs = l.murs.filter((m) => m.id !== mur);
    l.inactifs = { murs: new Set([mur]), accrochages: new Set(), jonctions: new Set() };
    const fusion = mergeBat(base, l, 'BAT-001');
    expect(fusion.murs.some((m) => m.id === mur)).toBe(false);
    expect(fusion.accrochages.every((a) => a.mur !== mur)).toBe(true);
    expect(fusion.jonctions.every((j) => j.murA !== mur && j.murB !== mur)).toBe(true);
  });

  test('un statut vide est inconnu et ne vaut pas archivage', () => {
    const rows = lignesMurs();
    rows[0].actif = '';
    const statut = parseMursStatut(grille(MUR_KEYS, rows));
    expect(statut.actifs.some((m) => m.id === rows[0].id)).toBe(false);
    expect(statut.inactifs.has(rows[0].id)).toBe(false);
    expect(statut.inconnus.has(rows[0].id)).toBe(true);
  });

  test('une clé dupliquée en ligne 2 est refusée', () => {
    const g = grille(MUR_KEYS, []);
    g[1][1] = g[1][0];
    expect(() => parseMurs(g)).toThrow(/dupliquée/i);
  });

  test('un statut inconnu dans la fusion provoque le repli', () => {
    const l = live();
    l.inconnus = { murs: ['MUR-INCONNU'], accrochages: [], jonctions: [] };
    const fusion = mergeBat(base, l, 'BAT-001');
    expect(fusion.snapshot.source).toBe('fige');
  });

  test('une lecture active incomplète sans statut inactif est refusée', () => {
    const l = live();
    l.murs = l.murs.slice(0, Math.ceil(base.murs.length * 0.9));
    l.inactifs = { murs: [], accrochages: [], jonctions: [] };
    const fusion = mergeBat(base, l, 'BAT-001');
    expect(fusion.snapshot.source).toBe('fige');
    expect(fusion.murs).toEqual(base.murs);
  });

  test('un onglet Accrochage vide ne vide jamais les œuvres', () => {
    const l = live();
    l.accrochages = [];
    const fusion = mergeBat(base, l, 'BAT-001');
    expect(fusion.accrochages).toEqual(base.accrochages);
    expect(fusion.snapshot.source).toBe('fige');
  });

  test('un onglet Jonction vide ne supprime jamais les passages', () => {
    const l = live();
    l.jonctions = [];
    const fusion = mergeBat(base, l, 'BAT-001');
    expect(fusion.jonctions).toEqual(base.jonctions);
    expect(fusion.snapshot.source).toBe('fige');
  });

  test('la hauteur de pose des volumes est publiée', () => {
    const l = live();
    l.volumes = base.volumes.map((v) => ({ id: v.id, yBaseCm: 123, mode: v.mode }));
    const fusion = mergeBat(base, l, 'BAT-001');
    const volume = fusion.volumes.find((v) => v.id === base.volumes[0].id);
    expect(volume.yBaseCm).toBe(123);
    expect(volume.oeuvreId).toBe(base.volumes[0].oeuvreId);
  });

  test('un onglet Volume vide ne casse pas les murs', () => {
    const l = live();
    l.volumes = [];
    const fusion = mergeBat(base, l, 'BAT-001');
    expect(fusion.murs).toEqual(base.murs);
    expect(fusion.volumes).toEqual(base.volumes);
  });

  test('une lecture vide ne vide jamais la visite', () => {
    const fusion = mergeBat(base, { murs: [], accrochages: [], jonctions: [] }, 'BAT-001');
    expect(fusion.murs).toEqual(base.murs);
    expect(fusion.accrochages).toEqual(base.accrochages);
    expect(fusion.snapshot.source).toBe('fige');
  });

  test('une lecture amputée de plus de la moitié est refusée', () => {
    const l = live();
    l.murs = l.murs.slice(0, Math.floor(base.murs.length / 2) - 1);
    const fusion = mergeBat(base, l, 'BAT-001');
    expect(fusion.murs).toEqual(base.murs);
    expect(fusion.snapshot.source).toBe('fige');
  });

  test('un bâtiment ne reçoit pas les murs d’un autre bâtiment', () => {
    const l = live();
    l.murs.push({ ...l.murs[0], id: 'MUR-9999', pieceId: 'SAL-999', batimentId: 'BAT-002' });
    const fusion = mergeBat(base, l, 'BAT-001');
    expect(fusion.murs.some((m) => m.id === 'MUR-9999')).toBe(false);
  });

  test('les colonnes bêta priment sur les colonnes historiques', () => {
    const mursRows = lignesMurs();
    mursRows[0].betaCimaise = '190';
    mursRows[0].betaEnduit = 'vert-empire';
    const murs = parseMurs(grille(MUR_KEYS, mursRows));
    expect(murs[0].cimaise).toBe(190);
    expect(murs[0].enduit).toBe('vert-empire');

    const accRows = lignesAccrochages();
    accRows[0].betaX = '222';
    accRows[0].betaY = '144';
    const accs = parseAccrochages(grille(ACCROCHAGE_KEYS, accRows));
    expect(accs[0].x).toBe(222);
    expect(accs[0].y).toBe(144);
  });

  test('les valeurs hors bornes sont ramenées dans le mur', () => {
    const rows = lignesMurs();
    rows[0].largeur = 50;
    rows[0].hauteur = 900;
    rows[0].cimaise = 400;
    rows[0].arche = 5000;
    const murs = parseMurs(grille(MUR_KEYS, rows));
    const publie = murs.find((m) => m.id === rows[0].id);
    expect(publie.largeur).toBe(200);
    expect(publie.hauteur).toBe(600);
    expect(publie.cimaise).toBe(260);
    expect(publie.arche).toBe(0);
  });

  test('une ligne modèle {{ID_Mur}} ne bloque pas la fusion', () => {
    const modele = {
      id: '{{ID_Mur}}',
      nom: '{{Mur_Nom}}',
      actif: '{{Mur_Statut-On/Off}}'
    };
    const rows = [modele, ...lignesMurs()];
    const statut = parseMursStatut(grille(MUR_KEYS, rows));
    expect(statut.inconnus.size).toBe(0);
    expect(statut.actifs.some((m) => m.id === 'MUR-0005')).toBe(true);
    const l = live();
    l.murs = parseMurs(grille(MUR_KEYS, rows));
    const fusion = mergeBat(base, l, 'BAT-001');
    expect(fusion.snapshot.source).toBe('classeur');
  });
});

  test('un bâtiment figé hors périmètre classeur (BAT-005) reste servi tel quel', () => {
    const bat005 = { batimentId: 'BAT-005', murs: [{ id: 'MUR-5001', batimentId: 'BAT-005' }], accrochages: [], jonctions: [] };
    const l = live(); // murs live de BAT-001 uniquement
    const fusion = mergeBat(bat005, l, 'BAT-005');
    expect(fusion.snapshot.source).toBe('fige');
    expect(fusion.murs).toEqual(bat005.murs);
    // et BAT-001 continue de fusionner normalement
    const f1 = mergeBat(base, l, 'BAT-001');
    expect(f1.snapshot.source).toBe('classeur');
  });

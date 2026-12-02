/**
 * Tests déterministes — Lot 4 (#87) : les 817 volumes de BAT-001.json.
 *
 * La bêta ne plaçait aucun volume : `BAT-001.json` en porte 817 et
 * `architecture.ts` ne s'en servait que pour savoir quelles œuvres ont une
 * image détourée. On porte le placement de la v95 (`construireVolumesSalle`,
 * l. 2656-2829) : socle ou vitrine, tablette de masque, position, orientation.
 *
 * Écart assumé : la v95 fixait `yBase = 1,18` pour tous les masques. La donnée
 * porte `yBaseCm` et SAL-042 empile cinq rangs ; à 1,18 m les 232 masques se
 * superposeraient. On lit `yBaseCm`, borné sous le plafond.
 */
import { describe, test, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  MASQUE_LIFT,
  MASQUE_Y_BASE_DEFAUT,
  CLOISON,
  CLOISON_FACE,
  CLOISON_Y_BASE,
  SOCLE_ILOT,
  SOCLE_STATUE,
  SOCLE_TABOURET,
  SOCLE_VITRINE,
  compterVolumes,
  estSalleVolume,
  sallesAvecCloison,
  hauteurObjet,
  largeurObjet,
  placerVolumes,
  rotationMasque
} from '../src/scripts/musee/volumes';

const RACINE = join(import.meta.dir, '..');
const BAT = JSON.parse(
  readFileSync(join(RACINE, 'public', 'visite-data', 'murs', 'BAT-001.json'), 'utf8')
);

/** Salles reconstruites depuis `pieces`, comme le fait `buildBat001World`. */
const roomsById = {};
for (const p of BAT.pieces) {
  const wM = p.largeur / 100;
  const dM = p.profondeur / 100;
  const xM = p.posX / 100;
  const zM = p.posZ / 100;
  roomsById[p.id] = {
    id: p.id,
    nom: p.nom,
    xM,
    zM,
    wM,
    dM,
    hM: p.hauteur / 100,
    minX: xM - wM / 2,
    maxX: xM + wM / 2,
    minZ: zM - dM / 2,
    maxZ: zM + dM / 2,
    estCouloir: false
  };
}

const PLACEMENTS = placerVolumes(BAT.volumes, roomsById);

describe('placerVolumes — corpus complet', () => {
  test('les 817 volumes de BAT-001 sont tous placés', () => {
    expect(BAT.volumes.length).toBe(817);
    expect(PLACEMENTS.length).toBe(817);
  });

  test('répartition par famille, conforme à la donnée', () => {
    const c = compterVolumes(PLACEMENTS);
    expect(c['vitrine']).toBe(353);
    expect(c['masque-console']).toBe(232);
    expect(c['masque-mur-masque']).toBe(232);
    expect(c['socle']).toBeUndefined();
  });

  test('chaque volume porte son image locale', () => {
    for (const p of PLACEMENTS) {
      expect(p.url).toBe(`/images/volumes/${p.oeuvreId}.webp`);
    }
    // 817 volumes pour 585 œuvres distinctes (certaines sont accrochées
    // dans plusieurs salles) ; 588 fichiers webp existent, 3 non référencés.
    expect(new Set(PLACEMENTS.map((p) => p.url)).size).toBe(585);
  });

  test('aucun volume perdu : les identifiants sont uniques', () => {
    expect(new Set(PLACEMENTS.map((p) => p.id)).size).toBe(817);
  });

  test('déterministe : deux appels donnent le même résultat', () => {
    expect(placerVolumes(BAT.volumes, roomsById)).toEqual(PLACEMENTS);
  });

  test('une pièce inconnue est ignorée, jamais inventée', () => {
    const orphelin = { ...BAT.volumes[0], pieceId: 'SAL-999' };
    expect(placerVolumes([orphelin], roomsById).length).toBe(0);
  });
});

describe('placerVolumes — vitrines et socles', () => {
  const vitrines = PLACEMENTS.filter((p) => p.vitrine);

  test('353 vitrines, toutes sur socle', () => {
    expect(vitrines.length).toBe(353);
    for (const v of vitrines) {
      expect(v.surMur).toBe(false);
      expect(v.yBase).toBe(0);
      // 346 statues sur socle haut, 7 tabourets sur socle bas.
      expect(v.socleH).toBe(v.kind === 'tabouret' ? SOCLE_TABOURET.h : SOCLE_VITRINE.h);
      expect(v.topY).toBe(v.socleH);
    }
  });

  test('les vitrines restent dans leur salle', () => {
    for (const v of vitrines) {
      const r = roomsById[v.roomId];
      expect(v.x).toBeGreaterThan(r.minX);
      expect(v.x).toBeLessThan(r.maxX);
      expect(v.z).toBeGreaterThan(r.minZ);
      expect(v.z).toBeLessThan(r.maxZ);
    }
  });

  test('les vitrines ne sont pas au centre de la salle (banquette)', () => {
    for (const v of vitrines) {
      const r = roomsById[v.roomId];
      const auCentre = Math.abs(v.x - r.xM) < 0.5 && Math.abs(v.z - r.zM) < 0.5;
      expect(auCentre).toBe(false);
    }
  });

  test('les 7 tabourets ont leur socle bas et large', () => {
    const tabourets = PLACEMENTS.filter((p) => p.kind === 'tabouret');
    expect(tabourets.length).toBe(7);
    for (const t of tabourets) {
      expect(t.socleH).toBe(SOCLE_TABOURET.h);
      expect(t.socleW).toBeGreaterThanOrEqual(SOCLE_TABOURET.w);
    }
  });

  test('les statues hors vitrine prennent le socle étroit', () => {
    const nues = PLACEMENTS.filter((p) => !p.surMur && !p.vitrine && p.kind === 'statue');
    for (const s of nues) expect(s.socleW).toBe(SOCLE_STATUE.w);
  });
});

describe('placerVolumes — masques muraux', () => {
  const masques = PLACEMENTS.filter((p) => p.surMur);

  test('464 masques, tous sur un mur', () => {
    expect(masques.length).toBe(464);
    for (const m of masques) {
      const r = roomsById[m.roomId];
      const surMurX = Math.abs(m.x - r.minX) < 1e-6 || Math.abs(m.x - r.maxX) < 1e-6;
      const surMurZ = Math.abs(m.z - r.minZ) < 1e-6 || Math.abs(m.z - r.maxZ) < 1e-6;
      expect(surMurX || surMurZ).toBe(true);
    }
  });

  test('le sommet de chaque masque reste sous le plafond', () => {
    for (const m of masques) {
      const r = roomsById[m.roomId];
      const sommet = m.yBase + MASQUE_LIFT + m.hObjM;
      expect(sommet).toBeLessThanOrEqual(r.hM + 1e-9);
    }
  });

  test('aucun masque ne se superpose à un autre dans la même salle', () => {
    const vus = new Set();
    for (const m of masques) {
      const cle = `${m.roomId}|${m.x.toFixed(3)}|${m.z.toFixed(3)}|${m.yBase.toFixed(3)}`;
      expect(vus.has(cle)).toBe(false);
      vus.add(cle);
    }
  });

  test('SAL-042 : 232 masques sur cinq rangs', () => {
    const s42 = masques.filter((m) => m.roomId === 'SAL-042');
    expect(s42.length).toBe(232);
    // Les rangs sont des bandes de 50 cm : yBaseCm va de 62 à 74 pour le
    // premier rang, 112 à 124 pour le second, etc.
    const rangs = [...new Set(s42.map((m) => Math.round(m.yBase / 0.5)))].sort((a, b) => a - b);
    expect(rangs.length).toBe(5);
    for (let i = 1; i < rangs.length; i++) {
      expect(rangs[i] - rangs[i - 1]).toBe(1);
    }
  });

  test('SAL-042 : les masques sont répartis sur les quatre murs', () => {
    const s42 = masques.filter((m) => m.roomId === 'SAL-042');
    const r = roomsById['SAL-042'];
    const murs = new Set();
    for (const m of s42) {
      if (Math.abs(m.z - r.minZ) < 1e-6) murs.add('north');
      else if (Math.abs(m.z - r.maxZ) < 1e-6) murs.add('south');
      else if (Math.abs(m.x - r.minX) < 1e-6) murs.add('west');
      else if (Math.abs(m.x - r.maxX) < 1e-6) murs.add('east');
    }
    expect(murs.size).toBe(4);
  });

  test('la rotation du groupe tourne le +Z local vers la pièce', () => {
    expect(rotationMasque('north')).toBe(0);
    expect(rotationMasque('south')).toBeCloseTo(Math.PI, 9);
    expect(rotationMasque('east')).toBeCloseTo(-Math.PI / 2, 9);
    expect(rotationMasque('west')).toBeCloseTo(Math.PI / 2, 9);
  });

  test('un masque sans hauteur de donnée retombe sur 1,18 m', () => {
    const sans = { ...BAT.volumes.find((v) => v.mode === 'console'), yBaseCm: undefined };
    const [p] = placerVolumes([sans], roomsById);
    expect(p.yBase).toBeCloseTo(MASQUE_Y_BASE_DEFAUT, 6);
  });
});

describe('bornes de la v95', () => {
  test('hauteur d’objet bornée à 0,32 – 0,95 m', () => {
    expect(hauteurObjet(10)).toBe(0.32);
    expect(hauteurObjet(500)).toBe(0.95);
    expect(hauteurObjet(62)).toBeCloseTo(0.62, 6);
  });

  test('largeur d’objet bornée à 0,18 – 0,85 m', () => {
    expect(largeurObjet(0.32)).toBeGreaterThanOrEqual(0.18);
    expect(largeurObjet(0.95)).toBeLessThanOrEqual(0.85);
  });

  test('les hauteurs réelles du corpus tiennent dans les bornes', () => {
    for (const p of PLACEMENTS) {
      expect(p.hObjM).toBeGreaterThanOrEqual(0.32);
      expect(p.hObjM).toBeLessThanOrEqual(0.95);
      expect(p.wObjM).toBeGreaterThanOrEqual(0.18);
      expect(p.wObjM).toBeLessThanOrEqual(0.85);
    }
  });
});

describe('placerVolumes — îlot à gradins', () => {
  test('un volume ilot reçoit une base large et basse', () => {
    const modele = {
      id: 'VOL-ILOT-TEST',
      oeuvreId: 'OEUVRE-ILOT',
      pieceId: 'SAL-001',
      type: 'statue',
      mode: 'ilot',
      posX: 200,
      posZ: 200,
      uCm: 0,
      murOrient: '',
      hauteurCm: 40,
      urlPng: ''
    };
    const [p] = placerVolumes([modele], roomsById);
    expect(p.mode).toBe('ilot');
    expect(p.vitrine).toBe(false);
    expect(p.surMur).toBe(false);
    expect(p.socleH).toBe(SOCLE_ILOT.h);
    expect(p.topY).toBe(SOCLE_ILOT.h);
    expect(p.socleW).toBeGreaterThanOrEqual(SOCLE_ILOT.w);
  });
});

describe('placerVolumes — cloisons autoportantes v95', () => {
  const modele = (over = {}) => ({
    id: 'VOL-CLOISON-1',
    oeuvreId: 'OEUVRE-CLOISON',
    pieceId: 'SAL-025',
    type: 'masque',
    mode: 'cloison',
    posX: 0,
    posZ: 0,
    uCm: 120,
    murOrient: 'south',
    hauteurCm: 40,
    urlPng: '',
    ...over
  });

  test('un masque cloison est placé sur la face sud à +0,115 m du centre', () => {
    const [p] = placerVolumes([modele()], roomsById);
    const r = roomsById['SAL-025'];
    expect(p.surCloison).toBe(true);
    expect(p.mode).toBe('cloison');
    expect(p.x).toBeCloseTo(r.xM + 1.2, 5);
    expect(p.z).toBeCloseTo(r.zM + CLOISON_FACE, 5);
    expect(p.rotationY).toBe(0);
    expect(p.yBase).toBeCloseTo(CLOISON_Y_BASE, 5);
  });

  test('face nord : décalage négatif et rotation de 180°', () => {
    const [p] = placerVolumes([modele({ murOrient: 'north', uCm: -80 })], roomsById);
    const r = roomsById['SAL-025'];
    expect(p.z).toBeCloseTo(r.zM - CLOISON_FACE, 5);
    expect(p.x).toBeCloseTo(r.xM - 0.8, 5);
    expect(p.rotationY).toBeCloseTo(Math.PI, 5);
  });

  test('yBaseCm prioritaire, borné sous le plafond', () => {
    const [p] = placerVolumes([modele({ yBaseCm: 90 })], roomsById);
    expect(p.yBase).toBeCloseTo(0.9, 5);
    const [haut] = placerVolumes([modele({ yBaseCm: 9999 })], roomsById);
    const r = roomsById['SAL-025'];
    expect(haut.yBase).toBeLessThanOrEqual(r.hM);
  });

  test('sallesAvecCloison ne rend que les salles concernées', () => {
    const placements = placerVolumes(
      [modele(), modele({ id: 'VOL-CLOISON-2', pieceId: 'SAL-026', murOrient: 'north' }), ...BAT.volumes],
      roomsById
    );
    const salles = sallesAvecCloison(placements);
    expect(salles).toContain('SAL-025');
    expect(salles).toContain('SAL-026');
    expect(salles.length).toBe(2);
    expect(compterVolumes(placements)['cloison']).toBe(2);
  });

  test('aucune cloison sans masque cloison (donnée live actuelle : 0)', () => {
    expect(sallesAvecCloison(PLACEMENTS)).toEqual([]);
    expect(compterVolumes(PLACEMENTS)['cloison']).toBeUndefined();
  });

  test('dimensions v95 constantes', () => {
    expect(CLOISON).toEqual({ w: 3.2, h: 2.48, d: 0.22 });
    expect(CLOISON_FACE).toBeCloseTo(0.115, 5);
    expect(CLOISON_Y_BASE).toBeCloseTo(1.18, 5);
  });
});

describe('collision cloison autoportante', () => {
  test('on ne traverse pas la cloison en marchant', async () => {
    const { resolveCollisions } = await import('../src/scripts/musee/navigation.ts');
    const cx = 0, cz = 0;
    const hw = CLOISON.w / 2;
    const hd = CLOISON.d / 2;
    const collisions = [
      { x1: cx - hw, z1: cz - hd, x2: cx + hw, z2: cz - hd },
      { x1: cx + hw, z1: cz - hd, x2: cx + hw, z2: cz + hd },
      { x1: cx + hw, z1: cz + hd, x2: cx - hw, z2: cz + hd },
      { x1: cx - hw, z1: cz + hd, x2: cx - hw, z2: cz - hd }
    ];
    let pos = { x: cx, z: cz + 3.0 };
    for (let i = 0; i < 60; i++) {
      const r = resolveCollisions(pos.x, pos.z - 0.2, collisions, []);
      pos = { x: r.x, z: r.z };
    }
    expect(pos.z).toBeGreaterThan(cz - hd);
  });
});

describe('estSalleVolume — règle v95', () => {
  test('catégorie Art Africain / Sculptures Contemporaines', () => {
    expect(estSalleVolume({ id: 'X-1', categorie: 'Art Africain' })).toBe(true);
    expect(estSalleVolume({ id: 'X-1', categorie: 'Sculptures Contemporaines' })).toBe(true);
    expect(estSalleVolume({ id: 'SAL-002', categorie: 'Maîtres Contemporains' })).toBe(false);
  });

  test('ethnies renseigné', () => {
    expect(estSalleVolume({ id: 'ROT-004', categorie: '', ethnies: 'Baoulé' })).toBe(true);
    expect(estSalleVolume({ id: 'ROT-001', categorie: 'Accueil', ethnies: '' })).toBe(false);
  });

  test('plage d’ids SAL-025…SAL-041', () => {
    expect(estSalleVolume({ id: 'SAL-025' })).toBe(true);
    expect(estSalleVolume({ id: 'SAL-041' })).toBe(true);
    expect(estSalleVolume({ id: 'SAL-042' })).toBe(false);
    expect(estSalleVolume({ id: 'SAL-024' })).toBe(false);
  });

  test('comptage réel des salles éligibles par bâtiment', () => {
    const attendu = { 'BAT-001': 18, 'BAT-002': 4, 'BAT-003': 2, 'BAT-004': 4 };
    for (const [bat, n] of Object.entries(attendu)) {
      const data = JSON.parse(
        readFileSync(join(RACINE, 'public', 'visite-data', 'murs', `${bat}.json`), 'utf8')
      );
      const elig = (data.pieces || []).filter((p) =>
        estSalleVolume({ id: p.id, categorie: p.categorie, ethnies: p.ethnies })
      );
      expect(elig.length).toBe(n);
    }
  });

  test('les salles non éligibles ne reçoivent pas de cloison', () => {
    const nonEligibles = BAT.pieces.filter(
      (p) => !estSalleVolume({ id: p.id, categorie: p.categorie, ethnies: p.ethnies })
    );
    expect(nonEligibles.length).toBe(BAT.pieces.length - 18);
    for (const p of nonEligibles) {
      expect(p.id < 'SAL-025' || p.id > 'SAL-041').toBe(true);
    }
  });
});

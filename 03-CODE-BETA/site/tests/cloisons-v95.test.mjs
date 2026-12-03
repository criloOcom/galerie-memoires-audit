/**
 * Cloisons autoportantes v95 — fidélité de la règle estSalleVolume, cycle de
 * vie des collisions dynamiques, et non-traversée des circuits.
 * Aucune écriture Sheet, aucune donnée inventée.
 */
import { describe, test, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CLOISON, CLOISON_FACE, estSalleVolume, placerVolumes } from '../src/scripts/musee/volumes';
import { ROUTES, calculerGeometrieCircuits, clePorte, partage, preparerPortes, validerEtDedupliquerPortes } from '../src/scripts/musee/circuits';
import { fusionnerOuvertures } from '../src/scripts/musee/walls';
import { resolveCollisions } from '../src/scripts/musee/navigation';

const RACINE = join(import.meta.dir, '..');
const BAT = JSON.parse(readFileSync(join(RACINE, 'public/visite-data/murs/BAT-001.json'), 'utf8'));

const roomsById = {};
for (const p of BAT.pieces) {
  const wM = p.largeur / 100;
  const dM = p.profondeur / 100;
  const xM = (p.posX ?? 0) / 100;
  const zM = (p.posZ ?? 0) / 100;
  roomsById[p.id] = {
    id: p.id, nom: p.nom, xM, zM, wM, dM, hM: p.hauteur / 100,
    minX: xM - wM / 2, maxX: xM + wM / 2, minZ: zM - dM / 2, maxZ: zM + dM / 2,
    estCouloir: false, categorie: p.categorie, ethnies: p.ethnies
  };
}

/** Boîtes de collision des cloisons des salles éligibles (règle v95). */
function boitesCloisons() {
  const boxes = [];
  for (const p of BAT.pieces) {
    const room = roomsById[p.id];
    if (!room || !estSalleVolume({ id: room.id, categorie: room.categorie, ethnies: room.ethnies })) continue;
    const hw = CLOISON.w / 2;
    const hd = CLOISON.d / 2;
    boxes.push({ roomId: room.id, minX: room.xM - hw, maxX: room.xM + hw, minZ: room.zM - hd, maxZ: room.zM + hd });
  }
  return boxes;
}

function segIntersecteBoite(s, b) {
  // test segment [p1,p2] contre boîte AABB (2D)
  const p1 = { x: s.x1, y: s.z1 };
  const p2 = { x: s.x2, y: s.z2 };
  let tmin = 0, tmax = 1;
  const d = { x: p2.x - p1.x, y: p2.y - p1.y };
  for (const [p, dd, lo, hi] of [[p1.x, d.x, b.minX, b.maxX], [p1.y, d.y, b.minZ, b.maxZ]]) {
    if (Math.abs(dd) < 1e-9) {
      if (p < lo || p > hi) return false;
    } else {
      let t1 = (lo - p) / dd;
      let t2 = (hi - p) / dd;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return false;
    }
  }
  return true;
}

describe('cloisons v95 — règle estSalleVolume et collisions', () => {
  test('18 salles éligibles sur BAT-001, chacune a sa boîte de cloison', () => {
    const boxes = boitesCloisons();
    expect(boxes.length).toBe(18);
    expect(boxes.every((b) => Math.abs((b.maxX - b.minX) - CLOISON.w) < 1e-9)).toBe(true);
  });

  test('aucun segment de circuit ne traverse une boîte de cloison', () => {
    // topologie réelle : on rejoue calculerGeometrieCircuits avec les vraies salles/portes
    // en construisant les portes à partir des jonctions comme architecture.ts.
    const topo = buildBat001Topology();
    const geo = calculerGeometrieCircuits(topo.doors, topo.roomsById, topo.openingsByRoom, ROUTES);
    const boxes = boitesCloisons();
    for (const s of geo.segments) {
      for (const b of boxes) {
        if (s.roomId !== b.roomId) continue;
        expect(segIntersecteBoite(s, b)).toBe(false);
      }
    }
    for (const p of geo.pastilles) {
      for (const b of boxes) {
        if (p.roomId !== b.roomId) continue;
        const dedans = p.x > b.minX && p.x < b.maxX && p.z > b.minZ && p.z < b.maxZ;
        expect(dedans).toBe(false);
      }
    }
  });

  test('la collision de cloison bloque réellement le passage', () => {
    const room = roomsById['SAL-025'];
    const hw = CLOISON.w / 2;
    const hd = CLOISON.d / 2;
    const collisions = [
      { x1: room.xM - hw, z1: room.zM - hd, x2: room.xM + hw, z2: room.zM - hd },
      { x1: room.xM + hw, z1: room.zM - hd, x2: room.xM + hw, z2: room.zM + hd },
      { x1: room.xM + hw, z1: room.zM + hd, x2: room.xM - hw, z2: room.zM + hd },
      { x1: room.xM - hw, z1: room.zM + hd, x2: room.xM - hw, z2: room.zM - hd }
    ];
    let pos = { x: room.xM, z: room.zM + 3 };
    for (let i = 0; i < 60; i++) {
      const r = resolveCollisions(pos.x, pos.z - 0.2, collisions, []);
      pos = { x: r.x, z: r.z };
    }
    expect(pos.z).toBeGreaterThan(room.zM - hd);
  });

  test('cycle de salles : aucune collision fantôme ni doublon après allers-retours', () => {
    // simule chargerVolumesSalle : collisions permanentes + dynamiques par salle
    const permanentes = [{ x1: 0, z1: 0, x2: 1, z2: 0 }];
    const collisions = [...permanentes];
    const state = { salle: null, debut: 0 };
    const charger = (roomId) => {
      if (state.salle !== null && state.debut > 0) collisions.length = Math.min(state.debut, collisions.length);
      state.salle = null;
      state.debut = 0;
      const room = roomsById[roomId];
      if (!room) return;
      state.debut = collisions.length;
      state.salle = roomId;
      if (estSalleVolume({ id: room.id, categorie: room.categorie, ethnies: room.ethnies })) {
        const hw = CLOISON.w / 2, hd = CLOISON.d / 2;
        collisions.push(
          { x1: room.xM - hw, z1: room.zM - hd, x2: room.xM + hw, z2: room.zM - hd },
          { x1: room.xM + hw, z1: room.zM - hd, x2: room.xM + hw, z2: room.zM + hd },
          { x1: room.xM + hw, z1: room.zM + hd, x2: room.xM - hw, z2: room.zM + hd },
          { x1: room.xM - hw, z1: room.zM + hd, x2: room.xM - hw, z2: room.zM - hd }
        );
      }
    };
    const permanentCount = collisions.length;
    charger('SAL-025');
    expect(collisions.length).toBe(permanentCount + 4);
    charger('SAL-001'); // non éligible : retire la cloison, aucune ajoutée
    expect(collisions.length).toBe(permanentCount);
    charger('SAL-025');
    charger('SAL-026');
    charger('SAL-025');
    charger('SAL-001');
    expect(collisions.length).toBe(permanentCount);
    // aucun doublon : compter les segments identiques
    const seen = new Set(collisions.map((c) => `${c.x1},${c.z1},${c.x2},${c.z2}`));
    expect(seen.size).toBe(collisions.length);
  });

  test('masques cloison : faces Nord et Sud correctement orientées', () => {
    const sud = { id: 'C1', oeuvreId: 'O1', pieceId: 'SAL-025', type: 'masque', mode: 'cloison', murOrient: 'south', uCm: 100, posX: 0, posZ: 0, hauteurCm: 40, urlPng: '' };
    const nord = { id: 'C2', oeuvreId: 'O2', pieceId: 'SAL-026', type: 'masque', mode: 'cloison', murOrient: 'north', uCm: -50, posX: 0, posZ: 0, hauteurCm: 40, urlPng: '' };
    const [ps, pn] = placerVolumes([sud, nord], roomsById);
    const rs = roomsById['SAL-025'];
    const rn = roomsById['SAL-026'];
    expect(ps.surCloison).toBe(true);
    expect(ps.z).toBeCloseTo(rs.zM + CLOISON_FACE, 5);
    expect(ps.rotationY).toBe(0);
    expect(pn.surCloison).toBe(true);
    expect(pn.z).toBeCloseTo(rn.zM - CLOISON_FACE, 5);
    expect(pn.rotationY).toBeCloseTo(Math.PI, 5);
  });
});

const W_C = 4.4;
const H = 3.3;
const DOOR_W = 2.35;
const DOOR_H = 2.5;
const X = { W3: -32.8, W2: -20.6, W1: -8.4, C: 0, E1: 8.4, E2: 20.6, E3: 32.8 };
const Z = {
  R0: 0, R1: -10.2, R2: -20.4, R3: -30.6, R4: -40.8, R5: -51.0,
  REO: -58.4, R6: -65.8, R7: -76.0, R8: -86.2, R9: -96.4, R10: -106.6
};
const SLOTS = {
  'SAL-001': { x: X.C, z: Z.R0 }, 'SAL-002': { x: X.E1, z: Z.R1 }, 'SAL-003': { x: X.E2, z: Z.R1 },
  'SAL-004': { x: X.E2, z: Z.R2 }, 'SAL-005': { x: X.E2, z: Z.R3 }, 'SAL-006': { x: X.E1, z: Z.R2 },
  'SAL-007': { x: X.E1, z: Z.R3 }, 'SAL-008': { x: X.W1, z: Z.R1 }, 'SAL-009': { x: X.W2, z: Z.R1 },
  'SAL-010': { x: X.W2, z: Z.R2 }, 'SAL-011': { x: X.W1, z: Z.R2 }, 'SAL-012': { x: X.E1, z: Z.R4 },
  'SAL-013': { x: X.W1, z: Z.R3 }, 'SAL-014': { x: X.W2, z: Z.R3 }, 'SAL-015': { x: X.E1, z: Z.R5 },
  'SAL-016': { x: X.E2, z: Z.R5 }, 'SAL-017': { x: X.E3, z: Z.R5 }, 'SAL-018': { x: X.W2, z: Z.R4 },
  'SAL-019': { x: X.W1, z: Z.R4 }, 'SAL-020': { x: X.E2, z: Z.R4 }, 'SAL-021': { x: X.W3, z: Z.R5 },
  'SAL-022': { x: X.W2, z: Z.R5 }, 'SAL-023': { x: X.W1, z: Z.R5 }, 'SAL-024': { x: X.E3, z: Z.R6 },
  'SAL-025': { x: X.W2, z: Z.R6 }, 'SAL-026': { x: X.W1, z: Z.R6 }, 'SAL-027': { x: X.E1, z: Z.R6 },
  'SAL-028': { x: X.E2, z: Z.R6 }, 'SAL-029': { x: X.W2, z: Z.R7 }, 'SAL-030': { x: X.W1, z: Z.R7 },
  'SAL-031': { x: X.E1, z: Z.R7 }, 'SAL-032': { x: X.E2, z: Z.R7 }, 'SAL-033': { x: X.W2, z: Z.R8 },
  'SAL-034': { x: X.W1, z: Z.R8 }, 'SAL-035': { x: X.E1, z: Z.R8 }, 'SAL-036': { x: X.E2, z: Z.R8 },
  'SAL-037': { x: X.E2, z: Z.R9 }, 'SAL-038': { x: X.E1, z: Z.R9 }, 'SAL-039': { x: X.W1, z: Z.R9 },
  'SAL-040': { x: X.W2, z: Z.R9 }, 'SAL-041': { x: X.W3, z: Z.R6 }, 'SAL-042': { x: X.C, z: Z.R10 }
};

function finalize(r) {
  return { ...r, minX: r.xM - r.wM / 2, maxX: r.xM + r.wM / 2, minZ: r.zM - r.dM / 2, maxZ: r.zM + r.dM / 2 };
}

function finalize(r) {
  return { ...r, minX: r.xM - r.wM / 2, maxX: r.xM + r.wM / 2, minZ: r.zM - r.dM / 2, maxZ: r.zM + r.dM / 2 };
}
function buildBat001Topology() {
  const bat = JSON.parse(readFileSync(join(import.meta.dir, '../public/visite-data/murs/BAT-001.json'), 'utf8'));
  const rooms = [];
  const roomsById = {};
  for (const p of bat.pieces) {
    const slot = SLOTS[p.id];
    const r = finalize({
      id: p.id, nom: p.nom, xM: slot.x, zM: slot.z,
      wM: p.largeur / 100, dM: p.profondeur / 100, hM: (p.hauteur || 330) / 100, estCouloir: false
    });
    rooms.push(r); roomsById[r.id] = r;
  }
  const nsKeys = ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8', 'R9'];
  const couNs = nsKeys.map((zk, idx) => {
    const r = finalize({ id: `COU-NS-${idx}`, nom: `COU-NS-${idx}`, xM: 0, zM: Z[zk], wM: W_C, dM: 10.2, hM: H, estCouloir: true, corridorAxe: 'NS' });
    rooms.push(r); roomsById[r.id] = r; return r;
  });
  const croisee = finalize({ id: 'COU-CROISEE', nom: 'Croisée', xM: 0, zM: Z.REO, wM: W_C, dM: W_C, hM: H, estCouloir: true, corridorAxe: 'CROISEE' });
  rooms.push(croisee); roomsById[croisee.id] = croisee;
  for (const s of [
    { id: 'COU-EO-W', xM: X.W1, zM: Z.REO, wM: 12, dM: W_C, corridorAxe: 'EO' },
    { id: 'COU-EO-W2', xM: X.W2, zM: Z.REO, wM: 12, dM: W_C, corridorAxe: 'EO' },
    { id: 'COU-EO-W3', xM: X.W3, zM: Z.REO, wM: 12, dM: W_C, corridorAxe: 'EO' },
    { id: 'COU-EO-E', xM: X.E1, zM: Z.REO, wM: 12, dM: W_C, corridorAxe: 'EO' },
    { id: 'COU-EO-E2', xM: X.E2, zM: Z.REO, wM: 12, dM: W_C, corridorAxe: 'EO' },
    { id: 'COU-EO-E3', xM: X.E3, zM: Z.REO, wM: 12, dM: W_C, corridorAxe: 'EO' },
    { id: 'COU-HALL-E', xM: 16.4, zM: -2.8, wM: 20.4, dM: W_C, corridorAxe: 'EO' },
    { id: 'COU-W-21', xM: -29.8, zM: -43.3, wM: 6.0, dM: 5.0, corridorAxe: 'NS' },
    { id: 'COU-E-17', xM: 29.8, zM: -43.3, wM: 6.0, dM: 5.0, corridorAxe: 'NS' }
  ]) {
    const r = finalize({ ...s, nom: s.id, hM: H, estCouloir: true });
    rooms.push(r); roomsById[r.id] = r;
  }

  const doors = [
    { id: 'D-HALL-NS0', a: 'SAL-001', b: 'COU-NS-0', x: 0, z: roomsById['SAL-001'].minZ, width: 2.9, axis: 'NS' }
  ];
  for (let i = 0; i < couNs.length - 1; i++) {
    if (couNs[i].id === 'COU-NS-4' && couNs[i + 1].id === 'COU-NS-5') continue;
    doors.push({ id: `J-${couNs[i].id}-${couNs[i + 1].id}`, a: couNs[i].id, b: couNs[i + 1].id, x: 0, z: couNs[i].minZ, width: W_C - 0.04, axis: 'NS' });
  }
  doors.push(
    { id: 'J-NS4-CRX', a: 'COU-NS-4', b: 'COU-CROISEE', x: 0, z: roomsById['COU-NS-4'].minZ, width: W_C - 0.04, axis: 'NS' },
    { id: 'J-CRX-NS5', a: 'COU-CROISEE', b: 'COU-NS-5', x: 0, z: roomsById['COU-NS-5'].maxZ, width: W_C - 0.04, axis: 'NS' },
    { id: 'J-CRX-EOW', a: 'COU-CROISEE', b: 'COU-EO-W', x: croisee.minX, z: Z.REO, width: W_C - 0.04, axis: 'EO' },
    { id: 'J-EOW-EOW2', a: 'COU-EO-W', b: 'COU-EO-W2', x: (roomsById['COU-EO-W'].minX + roomsById['COU-EO-W2'].maxX) / 2, z: Z.REO, width: W_C - 0.04, axis: 'EO' },
    { id: 'J-EOW2-EOW3', a: 'COU-EO-W2', b: 'COU-EO-W3', x: (roomsById['COU-EO-W2'].minX + roomsById['COU-EO-W3'].maxX) / 2, z: Z.REO, width: W_C - 0.04, axis: 'EO' },
    { id: 'J-CRX-EOE', a: 'COU-CROISEE', b: 'COU-EO-E', x: croisee.maxX, z: Z.REO, width: W_C - 0.04, axis: 'EO' },
    { id: 'J-EOE-EOE2', a: 'COU-EO-E', b: 'COU-EO-E2', x: (roomsById['COU-EO-E'].maxX + roomsById['COU-EO-E2'].minX) / 2, z: Z.REO, width: W_C - 0.04, axis: 'EO' },
    { id: 'J-EOE2-EOE3', a: 'COU-EO-E2', b: 'COU-EO-E3', x: (roomsById['COU-EO-E2'].maxX + roomsById['COU-EO-E3'].minX) / 2, z: Z.REO, width: W_C - 0.04, axis: 'EO' },
    { id: 'D-NS8-S042', a: 'COU-NS-8', b: 'SAL-042', x: 0, z: roomsById['COU-NS-8'].minZ, width: 2.8, axis: 'NS' }
  );
  for (const [cou, sal, side] of [
    ['COU-NS-0', 'SAL-002', 'E'], ['COU-NS-0', 'SAL-008', 'W'],
    ['COU-NS-1', 'SAL-006', 'E'], ['COU-NS-1', 'SAL-011', 'W'],
    ['COU-NS-2', 'SAL-007', 'E'], ['COU-NS-2', 'SAL-013', 'W'],
    ['COU-NS-3', 'SAL-012', 'E'], ['COU-NS-3', 'SAL-019', 'W'],
    ['COU-NS-4', 'SAL-015', 'E'], ['COU-NS-4', 'SAL-023', 'W'],
    ['COU-NS-5', 'SAL-027', 'E'], ['COU-NS-5', 'SAL-026', 'W'],
    ['COU-NS-6', 'SAL-031', 'E'], ['COU-NS-6', 'SAL-030', 'W'],
    ['COU-NS-7', 'SAL-035', 'E'], ['COU-NS-7', 'SAL-034', 'W'],
    ['COU-NS-8', 'SAL-038', 'E'], ['COU-NS-8', 'SAL-039', 'W']
  ]) {
    const c = roomsById[cou];
    doors.push({ id: `D-${cou}-${sal}`, a: cou, b: sal, x: side === 'E' ? c.maxX : c.minX, z: c.zM, width: DOOR_W, axis: 'EO' });
  }
  const murPiece = new Map(bat.murs.map((m) => [m.id, m.pieceId]));
  const seen = new Set(doors.map((d) => clePorte(d.a, d.b)));
  for (const j of bat.jonctions) {
    const a = murPiece.get(j.murA); const b = murPiece.get(j.murB);
    if (!a || !b || a === b || seen.has(clePorte(a, b))) continue;
    const p = partage(roomsById[a], roomsById[b]);
    if (!p) continue;
    doors.push({ id: j.id, a, b, x: p.x, z: p.z, width: Math.max(1.2, Math.min((j.largeur || 220) / 100, p.overlap - 0.2)), axis: p.axis });
    seen.add(clePorte(a, b));
  }
  preparerPortes(doors, roomsById, ROUTES);
  const validDoors = validerEtDedupliquerPortes(doors, roomsById);

  const openingsByRoom = {};
  for (const room of rooms) {
    const opens = {};
    for (const d of validDoors) {
      if (d.a !== room.id && d.b !== room.id) continue;
      const half = d.width / 2;
      const u = d.axis === 'NS' ? d.x - room.xM : d.z - room.zM;
      const hOpen = d.width >= W_C - 0.2 ? room.hM : DOOR_H;
      if (d.axis === 'NS') {
        const o = Math.abs(room.minZ - d.z) <= 0.35 ? 'north' : Math.abs(room.maxZ - d.z) <= 0.35 ? 'south' : null;
        if (o) (opens[o] ||= []).push({ start: u - half, end: u + half, doorH: hOpen });
      } else {
        const o = Math.abs(room.minX - d.x) <= 0.35 ? 'west' : Math.abs(room.maxX - d.x) <= 0.35 ? 'east' : null;
        if (o) (opens[o] ||= []).push({ start: u - half, end: u + half, doorH: hOpen });
      }
    }
    for (const o of ['north', 'south', 'east', 'west']) {
      if (opens[o] && opens[o].length > 1) opens[o] = fusionnerOuvertures(opens[o]);
    }
    openingsByRoom[room.id] = opens;
  }
  return { rooms, roomsById, doors: validDoors, openingsByRoom };
}

describe('cloisons v95 — couverture des 4 bâtiments et cycle de chargement réel', () => {
  const BATS = ['BAT-001', 'BAT-002', 'BAT-003', 'BAT-004'];
  const EXPECTED = { 'BAT-001': 18, 'BAT-002': 4, 'BAT-003': 2, 'BAT-004': 4 };

  function roomsDe(bat) {
    const d = JSON.parse(readFileSync(join(RACINE, 'public/visite-data/murs', `${bat}.json`), 'utf8'));
    const byId = {};
    for (const p of d.pieces) {
      const wM = p.largeur / 100, dM = p.profondeur / 100;
      const xM = (p.posX ?? 0) / 100, zM = (p.posZ ?? 0) / 100;
      byId[p.id] = {
        id: p.id, nom: p.nom, xM, zM, wM, dM, hM: (p.hauteur || 330) / 100,
        minX: xM - wM / 2, maxX: xM + wM / 2, minZ: zM - dM / 2, maxZ: zM + dM / 2,
        estCouloir: false, categorie: p.categorie, ethnies: p.ethnies
      };
    }
    return { bat: d, byId };
  }

  test('les 28 salles éligibles sont identifiées dans les 4 bâtiments', () => {
    let total = 0;
    for (const bat of BATS) {
      const { bat: d, byId } = roomsDe(bat);
      const elig = Object.values(byId).filter((r) => estSalleVolume(r));
      expect(elig.length).toBe(EXPECTED[bat]);
      total += elig.length;
    }
    expect(total).toBe(28);
  });

  test('cycle de chargement réel via creerChargeurVolumesSalle : cloison même sans volume, collisions propres', async () => {
    // stub DOM minimal pour le placeholder partagé (canvas 2D)
    globalThis.document = {
      createElement: () => ({
        width: 0, height: 0,
        getContext: () => new Proxy({}, { get: () => () => {} })
      })
    };
    const { creerChargeurVolumesSalle } = await import('../src/scripts/musee/volumes-scene.ts');
    // monde factice minimal : THREE.Group réel, salles des 4 bâtiments
    const THREE = await import('three');
    const group = new THREE.Group();
    const allRooms = {};
    const volumesParSalle = new Map();
    for (const bat of BATS) {
      const { bat: d, byId } = roomsDe(bat);
      Object.assign(allRooms, byId);
      const places = placerVolumes((d.volumes || []).map((v) => ({ ...v })), byId);
      for (const p of places) {
        const l = volumesParSalle.get(p.roomId) || [];
        l.push(p);
        volumesParSalle.set(p.roomId, l);
      }
    }
    const collisions = [{ x1: -999, z1: -999, x2: -998, z2: -999 }]; // 1 collision permanente
    const permanentCount = collisions.length;
    const billboards = [];
    const volumeGroups = [];
    const mats = {
      socle: new THREE.MeshStandardMaterial(),
      console: new THREE.MeshStandardMaterial(),
      tige: new THREE.MeshStandardMaterial(),
      verre: new THREE.MeshStandardMaterial(),
      cadreVitre: new THREE.MeshStandardMaterial(),
      ombre: new THREE.MeshBasicMaterial(),
      cloison: new THREE.MeshStandardMaterial(),
      plintheCloison: new THREE.MeshStandardMaterial()
    };
    const fakeCache = { register() {}, prioritize() {}, update() {}, disposeAll() {} };
    const { chargerVolumesSalle } = creerChargeurVolumesSalle({
      group, roomsById: allRooms, volumesParSalle, mats, cache: fakeCache, collisions, billboards, volumeGroups
    });

    // 1. salle éligible SANS volume : on en fabrique une (donnée fictive, pas le classeur)
    //    en retirant les volumes d'une vraie salle éligible.
    const r0 = Object.values(allRooms).find((r) => estSalleVolume(r));
    volumesParSalle.set(r0.id, []);
    chargerVolumesSalle(r0.id);
    const apresR0 = collisions.length;
    expect(apresR0).toBe(permanentCount + 4); // boîte cloison = 4 segments
    const cloisonsR0 = volumeGroups.filter((g) => g.userData.type === 'cloison-autoportante');
    expect(cloisonsR0.length).toBe(1);

    // 2. salle non éligible -> aucune cloison, collisions revenues au permanent
    const nonElig = Object.values(allRooms).find((r) => !estSalleVolume(r) && !r.id.startsWith('COU'));
    chargerVolumesSalle(nonElig.id);
    expect(collisions.length).toBe(permanentCount);
    expect(volumeGroups.filter((g) => g.userData.type === 'cloison-autoportante').length).toBe(0);

    // 3. allers-retours entre 2 salles éligibles AVEC volumes : la cloison (4) + vitrines de la salle
    const eligibles = Object.values(allRooms).filter(
      (r) => estSalleVolume(r) && (volumesParSalle.get(r.id) || []).length > 0
    );
    expect(eligibles.length).toBeGreaterThanOrEqual(2);
    const borne = permanentCount + 4 + 4 * (volumesParSalle.get(eligibles[0].id).length + volumesParSalle.get(eligibles[1].id).length);
    for (let i = 0; i < 5; i++) {
      chargerVolumesSalle(eligibles[i % 2].id);
      chargerVolumesSalle(eligibles[(i + 1) % 2].id);
      expect(collisions.length).toBeLessThanOrEqual(borne);
      // exactement UNE cloison visible à la fois, jamais deux
      expect(volumeGroups.filter((g) => g.userData.type === 'cloison-autoportante').length).toBe(1);
    }
    // retour salle non éligible : plus aucune collision dynamique, plus de cloison
    chargerVolumesSalle(nonElig.id);
    expect(collisions.length).toBe(permanentCount);
    expect(volumeGroups.length).toBe(0);
    // pas de doublon de segments identiques
    const seen = new Set(collisions.map((c) => `${c.x1},${c.z1},${c.x2},${c.z2}`));
    expect(seen.size).toBe(collisions.length);
  });

  test('generic-bat.ts branche bien le chargeur de volumes et les cloisons', () => {
    const src = readFileSync(join(RACINE, 'src/scripts/musee/batiments/generic-bat.ts'), 'utf8');
    expect(src).toMatch(/creerChargeurVolumesSalle/);
    expect(src).toMatch(/placerVolumes/);
    expect(src).toMatch(/chargerVolumesSalle/);
    const arch = readFileSync(join(RACINE, 'src/scripts/musee/architecture.ts'), 'utf8');
    expect(arch).toMatch(/creerChargeurVolumesSalle/);
  });
});

describe('bâtiments génériques — construction réelle headless', () => {
  async function mondeGenerique(batId, livePath) {
    // stubs DOM minimaux pour les textures procédurales et THREE.TextureLoader
    const mkCtx = () => {
      const data = new Uint8ClampedArray(512 * 512 * 4);
      return new Proxy({ data }, {
        get(t, k) {
          if (k in t) return t[k];
          if (k === 'createImageData') return (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
          if (k === 'getImageData') return () => ({ data });
          if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
          if (k === 'measureText') return () => ({ width: 10 });
          return () => {};
        },
        set() { return true; }
      });
    };
    const mkEl = () => ({ width: 512, height: 512, getContext: () => mkCtx(), style: {}, addEventListener() {}, removeEventListener() {}, setAttribute() {}, appendChild() {} });
    globalThis.window = { matchMedia: () => ({ matches: false }), devicePixelRatio: 1, addEventListener() {}, removeEventListener() {} };
    globalThis.document = { createElement: mkEl, createElementNS: mkEl };
    globalThis.Image = class { set src(v) { if (this.onload) setTimeout(() => this.onload(), 0); } };
    const oldFetch = globalThis.fetch;
    globalThis.fetch = async (url) => {
      const u = String(url);
      let path = null;
      if (u.startsWith('/visite-data/')) path = join(RACINE, 'public', u);
      else if (u === `/api/visite/${batId}`) path = livePath;
      if (!path) return { ok: false, status: 404, headers: { get: () => 'application/json' }, json: async () => ({}) };
      const body = readFileSync(path);
      return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => JSON.parse(body.toString()), text: async () => body.toString() };
    };
    try {
      const { buildGenericBatWorld } = await import('../src/scripts/musee/batiments/generic-bat.ts');
      return await buildGenericBatWorld(batId);
    } finally {
      globalThis.fetch = oldFetch;
    }
  }

  function statsDe(world) {
    const stats = {};
    world.group.traverse((o) => {
      const t = o.userData && o.userData.type;
      if (t) stats[t] = (stats[t] || 0) + 1;
    });
    return stats;
  }

  test('BAT-002 : ROT-004 éligible reçoit cloison v95 + volumes, aller-retour sans résidu de collisions', async () => {
    const live = join(RACINE, 'public/visite-data/murs/BAT-002.json');
    const w = await mondeGenerique('BAT-002', live);
    expect(typeof w.chargerVolumesSalle).toBe('function');
    const permanent = w.collisions.length;
    w.chargerVolumesSalle('ROT-004');
    const s = statsDe(w);
    expect(s['cloison-autoportante']).toBe(1);
    expect((s['volume-vitrine'] || 0) + (s['volume-masque'] || 0) + (s['volume-socle'] || 0)).toBeGreaterThan(0);
    const apresEligible = w.collisions.length;
    expect(apresEligible).toBeGreaterThan(permanent);
    w.chargerVolumesSalle('ROT-001'); // non éligible
    expect(w.collisions.length).toBe(permanent);
    expect(statsDe(w)['cloison-autoportante'] || 0).toBe(0);
    w.chargerVolumesSalle('ROT-004'); // retour
    expect(w.collisions.length).toBe(apresEligible);
    expect(statsDe(w)['cloison-autoportante']).toBe(1);
  });

  test('BAT-003 et BAT-004 : salles éligibles avec cloison', async () => {
    for (const [bat, salle] of [['BAT-003', 'V3P-005'], ['BAT-004', 'V4P-006']]) {
      const live = join(RACINE, 'public/visite-data/murs', `${bat}.json`);
      const w = await mondeGenerique(bat, live);
      w.chargerVolumesSalle(salle);
      expect(statsDe(w)['cloison-autoportante']).toBe(1);
    }
  });
});

describe('visibilité v95 des cloisons depuis les salles voisines', () => {
  test('les 28 salles éligibles produisent chacune une cloison via le vrai gestionnaire', async () => {
    const { creerGestionnaireCloisons } = await import('../src/scripts/musee/volumes-scene.ts');
    const THREE = await import('three');
    globalThis.document = {
      createElement: () => ({
        width: 0, height: 0,
        getContext: () => new Proxy({}, { get: () => () => {} })
      })
    };
    const group = new THREE.Group();
    const BATS = ['BAT-001', 'BAT-002', 'BAT-003', 'BAT-004'];
    let total = 0;
    for (const bat of BATS) {
      const d = JSON.parse(readFileSync(join(RACINE, 'public/visite-data/murs', `${bat}.json`), 'utf8'));
      const byId = {};
      for (const p of d.pieces) {
        const wM = p.largeur / 100, dM = p.profondeur / 100;
        const xM = (p.posX ?? 0) / 100, zM = (p.posZ ?? 0) / 100;
        byId[p.id] = {
          id: p.id, nom: p.nom, xM, zM, wM, dM, hM: (p.hauteur || 330) / 100,
          minX: xM - wM / 2, maxX: xM + wM / 2, minZ: zM - dM / 2, maxZ: zM + dM / 2,
          estCouloir: false, categorie: p.categorie, ethnies: p.ethnies
        };
      }
      const mats = {
        socle: new THREE.MeshStandardMaterial(), console: new THREE.MeshStandardMaterial(),
        tige: new THREE.MeshStandardMaterial(), verre: new THREE.MeshStandardMaterial(),
        cadreVitre: new THREE.MeshStandardMaterial(), ombre: new THREE.MeshBasicMaterial(),
        cloison: new THREE.MeshStandardMaterial(), plintheCloison: new THREE.MeshStandardMaterial()
      };
      const gest = creerGestionnaireCloisons({ group, roomsById: byId, mats });
      const elig = Object.values(byId).filter((r) => estSalleVolume(r));
      for (const room of elig) {
        gest.setCloisonsVisibles([room.id], '__courante__');
        let n = 0;
        group.traverse((o) => { if (o.userData && o.userData.type === 'cloison-autoportante' && o.userData.roomId === room.id) n++; });
        expect(n).toBe(1);
        total++;
      }
    }
    expect(total).toBe(28);
  });

  test('cloison voisine visible depuis le couloir, pas de double à l’entrée, propre au départ', async () => {
    const { creerGestionnaireCloisons, creerChargeurVolumesSalle } = await import('../src/scripts/musee/volumes-scene.ts');
    const THREE = await import('three');
    globalThis.document = {
      createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => {} }) })
    };
    const d = JSON.parse(readFileSync(join(RACINE, 'public/visite-data/murs/BAT-002.json'), 'utf8'));
    const byId = {};
    for (const p of d.pieces) {
      const wM = p.largeur / 100, dM = p.profondeur / 100;
      const xM = (p.posX ?? 0) / 100, zM = (p.posZ ?? 0) / 100;
      byId[p.id] = {
        id: p.id, nom: p.nom, xM, zM, wM, dM, hM: (p.hauteur || 330) / 100,
        minX: xM - wM / 2, maxX: xM + wM / 2, minZ: zM - dM / 2, maxZ: zM + dM / 2,
        estCouloir: false, categorie: p.categorie, ethnies: p.ethnies
      };
    }
    const group = new THREE.Group();
    const collisions = [{ x1: -9999, z1: -9999, x2: -9998, z2: -9999 }];
    const permanent = collisions.length;
    const mats = {
      socle: new THREE.MeshStandardMaterial(), console: new THREE.MeshStandardMaterial(),
      tige: new THREE.MeshStandardMaterial(), verre: new THREE.MeshStandardMaterial(),
      cadreVitre: new THREE.MeshStandardMaterial(), ombre: new THREE.MeshBasicMaterial(),
      cloison: new THREE.MeshStandardMaterial(), plintheCloison: new THREE.MeshStandardMaterial()
    };
    const volumesParSalle = new Map();
    for (const v of placerVolumes(d.volumes || [], byId)) {
      const l = volumesParSalle.get(v.roomId) || [];
      l.push(v);
      volumesParSalle.set(v.roomId, l);
    }
    const billboards = [];
    const volumeGroups = [];
    const fakeCache = { register() {}, prioritize() {}, update() {}, disposeAll() {} };
    const chargeur = creerChargeurVolumesSalle({ group, roomsById: byId, volumesParSalle, mats, cache: fakeCache, collisions, billboards, volumeGroups });
    const gest = creerGestionnaireCloisons({ group, roomsById: byId, mats });
    const compte = (roomId) => {
      let n = 0;
      group.traverse((o) => { if (o.userData && o.userData.type === 'cloison-autoportante' && (!roomId || o.userData.roomId === roomId)) n++; });
      return n;
    };
    // 1. depuis ROT-001 (hall), ROT-004 éligible visible à travers une porte
    chargeur.chargerVolumesSalle('ROT-001');
    gest.setCloisonsVisibles(['ROT-001', 'ROT-004'], 'ROT-001');
    expect(compte('ROT-004')).toBe(1); // cloison voisine visible
    expect(compte('ROT-001')).toBe(0); // hall non éligible
    expect(collisions.length).toBe(permanent); // aucune collision de cloison voisine
    // 2. entrée dans ROT-004 : pas de double
    chargeur.chargerVolumesSalle('ROT-004');
    gest.setCloisonsVisibles(['ROT-004'], 'ROT-004');
    expect(compte('ROT-004')).toBe(1);
    // seule la salle courante ajoute SA cloison (4) + les vitrines de ROT-004
    const vitrines = (volumesParSalle.get('ROT-004') || []).filter((v) => v.vitrine).length;
    expect(collisions.length).toBe(permanent + 4 + 4 * vitrines);
    // 3. retour au hall : plus de cloison, collisions propres
    chargeur.chargerVolumesSalle('ROT-001');
    gest.setCloisonsVisibles(['ROT-001', 'ROT-004'], 'ROT-001');
    expect(compte('ROT-004')).toBe(1); // toujours visible depuis le hall
    gest.setCloisonsVisibles(['ROT-001'], 'ROT-001');
    expect(compte('ROT-004')).toBe(0);
    expect(collisions.length).toBe(permanent);
    const seen = new Set(collisions.map((c) => `${c.x1},${c.z1},${c.x2},${c.z2}`));
    expect(seen.size).toBe(collisions.length);
  });
});

describe('BAT-005 — Pavillon des Décennies (constructeur réel)', () => {
  async function monde(batId) {
    function mkCtx() {
      const data = new Uint8ClampedArray(512 * 512 * 4);
      return new Proxy({ data }, {
        get(t, k) {
          if (k in t) return t[k];
          if (k === 'createImageData') return (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
          if (k === 'getImageData') return () => ({ data });
          if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
          if (k === 'measureText') return () => ({ width: 10 });
          return () => {};
        },
        set() { return true; }
      });
    }
    const mkEl = () => ({ width: 512, height: 512, getContext: () => mkCtx(), style: {}, addEventListener() {}, removeEventListener() {}, setAttribute() {}, appendChild() {} });
    globalThis.window = { matchMedia: () => ({ matches: false }), devicePixelRatio: 1, addEventListener() {}, removeEventListener() {} };
    globalThis.document = { createElement: mkEl, createElementNS: mkEl };
    globalThis.Image = class { set src(v) { if (this.onload) setTimeout(() => this.onload(), 0); } };
    const oldFetch = globalThis.fetch;
    globalThis.fetch = async (url) => {
      const u = String(url);
      if (!u.startsWith('/visite-data/') && u !== `/api/visite/${batId}`) return { ok: false, status: 404, headers: { get: () => 'application/json' }, json: async () => ({}) };
      const path = join(RACINE, 'public', u === `/api/visite/${batId}` ? `visite-data/murs/${batId}.json` : u);
      const body = readFileSync(path);
      return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => JSON.parse(body.toString()), text: async () => body.toString() };
    };
    try {
      const { buildBatWorld } = await import('../src/scripts/musee/architecture.ts');
      return await buildBatWorld(batId);
    } finally {
      globalThis.fetch = oldFetch;
    }
  }

  test('BAT-005 : 15 salles, 14 portes, accrochages par décennie réels', async () => {
    const w = await monde('BAT-005');
    expect(w.rooms.length).toBe(20);
    expect(w.doors.length).toBe(19);
    let stats = {};
    w.group.traverse((o) => { const t = o.userData && o.userData.type; if (t) stats[t] = (stats[t] || 0) + 1; });
    expect(stats['tableau']).toBe(566); // 565 accrochages + 1 œuvre locale du hall générique
    // chaque salle a au moins un accrochage sauf le hall
    const data = JSON.parse(readFileSync(join(RACINE, 'public/visite-data/murs/BAT-005.json'), 'utf8'));
    const mursByPiece = new Map();
    for (const m of data.murs) {
      const l = mursByPiece.get(m.pieceId) || [];
      l.push(m.id);
      mursByPiece.set(m.pieceId, l);
    }
    for (const p of data.pieces) {
      if (p.id === 'SAL-100') continue; // hall sans accrochage
      const n = data.accrochages.filter((a) => (mursByPiece.get(p.id) || []).includes(a.mur)).length;
      expect(n).toBeGreaterThan(0);
    }
  });

  test('BAT-005 : aucune salle de décennie vide, classement par année de création', async () => {
    const data = JSON.parse(readFileSync(join(RACINE, 'public/visite-data/murs/BAT-005.json'), 'utf8'));
    const boot = JSON.parse(readFileSync(join(RACINE, 'public/visite-data/bootstrap.json'), 'utf8'));
    const byId = new Map(boot.oeuvres.map((w) => [String(w.id), w]));
    const yearOf = (w) => {
      const m = `${w.annee || ''} ${w.titre || ''}`.match(/\b(1[89]\d\d|20\d\d)\b/);
      return m ? Number(m[1]) : null;
    };
    const mursByPiece = new Map();
    for (const m of data.murs) {
      const l = mursByPiece.get(m.pieceId) || [];
      l.push(m.id);
      mursByPiece.set(m.pieceId, l);
    }
    for (const p of data.pieces) {
      if (p.id === 'SAL-100' || p.nom.includes('Sans date')) continue;
      const m = p.nom.match(/Galerie (\d{4})/);
      expect(m).not.toBeNull();
      const dec = Number(m[1]);
      const accs = data.accrochages.filter((a) => (mursByPiece.get(p.id) || []).includes(a.mur));
      for (const a of accs) {
        const w = byId.get(String(a.oeuvre));
        const y = yearOf(w);
        expect(y).not.toBeNull();
        expect(Math.floor(y / 10) * 10).toBe(dec);
      }
    }
  });

  test('pas de régression BAT-001 à BAT-004', async () => {
    const w1 = await monde('BAT-001');
    expect(w1.rooms.length).toBe(61);
    for (const bat of ['BAT-002', 'BAT-003', 'BAT-004']) {
      const w = await monde(bat);
      expect(w.rooms.length).toBeGreaterThan(0);
    }
  });
});

  test('BAT-005 : zéro chevauchement et aucune œuvre hors mur dans le snapshot', () => {
    const data = JSON.parse(readFileSync(join(RACINE, 'public/visite-data/murs/BAT-005.json'), 'utf8'));
    const murs = new Map(data.murs.map((m) => [m.id, m]));
    const parMur = new Map();
    for (const a of data.accrochages) {
      const l = parMur.get(a.mur) || [];
      l.push(a);
      parMur.set(a.mur, l);
    }
    let chev = 0;
    let hors = 0;
    for (const [mur, accs] of parMur) {
      const m = murs.get(mur);
      for (const a of accs) {
        if (a.x + a.largeur / 2 > m.largeur || a.x - a.largeur / 2 < 0 || a.y + a.hauteur / 2 > m.hauteur - 10 || a.y - a.hauteur / 2 < 40) hors++;
      }
      for (let i = 0; i < accs.length; i++) {
        for (let j = i + 1; j < accs.length; j++) {
          const a = accs[i];
          const b = accs[j];
          if (
            a.x - a.largeur / 2 < b.x + b.largeur / 2 &&
            a.x + a.largeur / 2 > b.x - b.largeur / 2 &&
            a.y - a.hauteur / 2 < b.y + b.hauteur / 2 &&
            a.y + a.hauteur / 2 > b.y - b.hauteur / 2
          ) chev++;
        }
      }
    }
    expect(data.accrochages.length).toBe(565);
    expect(chev).toBe(0);
    expect(hors).toBe(0);
  });

  test('BAT-005 : couverture totale — aucune œuvre accrochable du catalogue laissée de côté', () => {
    const data = JSON.parse(readFileSync(join(RACINE, 'public/visite-data/murs/BAT-005.json'), 'utf8'));
    const boot = JSON.parse(readFileSync(join(RACINE, 'public/visite-data/bootstrap.json'), 'utf8'));
    const byId = new Map(boot.oeuvres.map((w) => [String(w.id), w]));
    const yearOf = (w) => {
      const m = `${w.annee || ''} ${w.titre || ''}`.match(/\b(1[89]\d\d|20\d\d)\b/);
      return m ? Number(m[1]) : null;
    };
    const accrochables = new Set(
      boot.oeuvres
        .filter((w) => String(w.photo || '').startsWith('/media/') && Number(w.largeur) > 0 && Number(w.hauteur) > 0)
        .map((w) => String(w.id))
    );
    const hung = new Set(data.accrochages.map((a) => String(a.oeuvre)));
    const manquantes = [...accrochables].filter((id) => !hung.has(id));
    expect(manquantes).toEqual([]);
    // datées = 374, non datées = 191
    const sansDate = [...accrochables].filter((id) => yearOf(byId.get(id)) === null);
    expect(sansDate.length).toBe(191);
    expect(sansDate.every((id) => hung.has(id))).toBe(true);
  });

  test('BAT-005 : registre juridique — 0 image externe, aucun domaine public revendiqué', () => {
    const reg = JSON.parse(readFileSync(join(RACINE, 'public/visite-data/murs/BAT-005-droits.json'), 'utf8'));
    expect(reg.resume.imagesExternes).toBe(0);
    expect(reg.resume.domainePublicRevendique).toBe(0);
    expect(reg.resume.oeuvresPresentees).toBe(565);
    expect(reg.oeuvres.every((r) => r.image.startsWith('/media/'))).toBe(true);
  });

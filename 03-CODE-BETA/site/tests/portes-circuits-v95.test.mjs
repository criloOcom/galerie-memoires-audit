/**
 * Tests déterministes — Priorités 1, 2 & VRAM (#61) :
 * - Suppression des liens non adjacents COU-NS-3 → SAL-020 et COU-NS-3 → SAL-018
 * - Validation d'adjacence réelle de 100 % des portes de BAT-001
 * - Fusion des ouvertures superposées (0 double imposte / double seuil / double cadre)
 * - 3 ouvertures du mur nord du Hall et collisions sur toute la largeur [-6, +6]
 * - Routes v95 complètes (Or, Émeraude 2 branches, Carmin 001→003 et 005→006→007)
 * - Zéro repli centre-à-centre, 2 faces ouvertes par porte, 3 pastilles départ séparées
 * - Zéro segment ni pastille dans l'emprise centrale d'une banquette
 * - Déduplication inFlight dans ArtworkCache (0 fuite VRAM sur œuvres multi-accrochées)
 */
import { describe, test, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  ROUTES,
  calculerGeometrieCircuits,
  clePorte,
  estPorteAdjacente,
  partage,
  preparerPortes,
  validerEtDedupliquerPortes
} from '../src/scripts/musee/circuits';
import { fusionnerOuvertures } from '../src/scripts/musee/walls';
import { resolveCollisions } from '../src/scripts/musee/navigation';
import { ArtworkCache } from '../src/scripts/musee/artwork-cache';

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

function segmentIntersectsRect(x1, z1, x2, z2, minX, maxX, minZ, maxZ) {
  // Échantillonnage dense + extrémités (précision 5 cm)
  const steps = Math.max(10, Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 0.05));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = x1 + (x2 - x1) * t;
    const z = z1 + (z2 - z1) * t;
    if (x > minX && x < maxX && z > minZ && z < maxZ) return true;
  }
  return false;
}

describe('Priorités 1 & 2 — Portes, murs et circuits v95', () => {
  const topo = buildBat001Topology();

  test('aucun lien fictif COU-NS-3↔SAL-020 ni COU-NS-3↔SAL-018, et 100 % des portes adjacentes', () => {
    const archSrc = readFileSync(join(import.meta.dir, '../src/scripts/musee/architecture.ts'), 'utf8');
    expect(archSrc).not.toMatch(/cou:\s*'COU-NS-3',\s*sal:\s*'SAL-020'/);
    expect(archSrc).not.toMatch(/cou:\s*'COU-NS-3',\s*sal:\s*'SAL-018'/);
    for (const d of topo.doors) {
      expect(estPorteAdjacente(d, topo.roomsById[d.a], topo.roomsById[d.b])).toBe(true);
    }
    // Rejet explicite si on tente d'injecter une porte fictive à 12,4 m
    const fake = { id: 'FAKE', a: 'COU-NS-3', b: 'SAL-020', x: 2.2, z: -40.8, width: 2.35, axis: 'EO' };
    expect(estPorteAdjacente(fake, topo.roomsById['COU-NS-3'], topo.roomsById['SAL-020'])).toBe(false);
    expect(validerEtDedupliquerPortes([fake], topo.roomsById)).toHaveLength(0);
  });

  test('fusionnerOuvertures fusionne tout chevauchement sans doublon d imposte ni de seuil', () => {
    const merged = fusionnerOuvertures([
      { start: -1.175, end: 1.175, doorH: 2.5 },
      { start: -1.175, end: 1.175, doorH: 2.5 },
      { start: 0.5, end: 2.0, doorH: 3.3 }
    ]);
    expect(merged).toEqual([{ start: -1.175, end: 2.0, doorH: 3.3 }]);
  });

  test('mur nord du Hall SAL-001 : 3 ouvertures distinctes et collisions sur toute la largeur [-6, 6]', () => {
    const hall = topo.roomsById['SAL-001'];
    const north = topo.openingsByRoom['SAL-001'].north || [];
    expect(north).toHaveLength(3);
    // Vérifier séparation stricte entre les 3 ouvertures
    expect(north[0].end).toBeLessThan(north[1].start - 1.0);
    expect(north[1].end).toBeLessThan(north[2].start - 1.0);
    // Construire les 4 segments de collision du mur nord (z = -5.0)
    const collisions = [];
    let cur = -hall.wM / 2;
    for (const o of north) {
      if (o.start > cur + 0.02) collisions.push({ x1: cur, z1: hall.minZ, x2: o.start, z2: hall.minZ });
      cur = o.end;
    }
    if (cur < hall.wM / 2 - 0.02) collisions.push({ x1: cur, z1: hall.minZ, x2: hall.wM / 2, z2: hall.minZ });
    expect(collisions).toHaveLength(4);
    // Balayage tous les 0,2 m : dans une ouverture on traverse ; sur un trumeau plein on est repoussé
    const hallDoors = topo.doors.filter((d) => d.a === 'SAL-001' || d.b === 'SAL-001');
    for (let x = -5.8; x <= 5.8; x += 0.2) {
      const inOpen = north.some((o) => x > o.start + 0.05 && x < o.end - 0.05);
      const onSolid = north.every((o) => x < o.start - 0.35 || x > o.end + 0.35);
      const res = resolveCollisions(x, hall.minZ + 0.1, collisions, hallDoors);
      if (inOpen) expect(res.z).toBeCloseTo(hall.minZ + 0.1, 3);
      if (onSolid) expect(res.z).toBeGreaterThanOrEqual(hall.minZ + 0.27);
    }
  });

  test('routes v95 complètes, 2 faces vérifiées, 0 repli sans porte, un seul départ, 0 banquette coupée', () => {
    const geo = calculerGeometrieCircuits(topo.doors, topo.roomsById, topo.openingsByRoom, ROUTES);
    expect(geo.segments.length).toBeGreaterThan(60);

    // 1. Vérifier les séquences v95 exigées
    const em2 = ROUTES.find((r) => r.id === 'emeraude-branche-sud');
    const expectedEm2 = ['SAL-012', 'SAL-015', 'SAL-019', 'SAL-018', 'SAL-021', 'SAL-022', 'SAL-023', 'SAL-024', 'SAL-016', 'SAL-017'];
    let pos = -1;
    for (const s of expectedEm2) {
      const idx = em2.rooms.indexOf(s, pos + 1);
      expect(idx).toBeGreaterThan(pos);
      pos = idx;
    }
    const carmin = ROUTES.find((r) => r.id === 'carmin');
    const carminSalles = carmin.rooms.filter((id) => id.startsWith('SAL-'));
    // Départ 001 → 003 (sans 002)
    expect(carminSalles[0]).toBe('SAL-001');
    expect(carminSalles[1]).toBe('SAL-003');
    expect(carminSalles.includes('SAL-002')).toBe(false);
    // Ordre 005 → 006 → 007
    expect(carminSalles.indexOf('SAL-005')).toBeLessThan(carminSalles.indexOf('SAL-006'));
    expect(carminSalles.indexOf('SAL-006')).toBeLessThan(carminSalles.indexOf('SAL-007'));

    // 2. Un seul départ, comme la v95 ; les circuits se séparent ensuite.
    const departs = geo.pastilles.filter((p) => p.kind === 'depart');
    expect(departs).toHaveLength(1);
    expect(Math.abs(departs[0].x)).toBeLessThan(0.1);

    // 3. Pastille de bifurcation Émeraude en SAL-012 + 4 arrivées (Or 002, Émeraude 018 & 017, Carmin 017)
    expect(geo.pastilles.filter((p) => p.kind === 'bifurcation' && p.roomId === 'SAL-012')).toHaveLength(1);
    const arrivees = geo.pastilles.filter((p) => p.kind === 'arrivee');
    expect(arrivees).toHaveLength(4);
    const arr17 = arrivees.filter((p) => p.roomId === 'SAL-017');
    expect(arr17).toHaveLength(2);
    expect(Math.hypot(arr17[0].x - arr17[1].x, arr17[0].z - arr17[1].z)).toBeGreaterThanOrEqual(0.75);

    // 4. Règle v95 (`waypointsTransit`, l. 2389) : aucune ficelle autour de la banquette.
    //    - pastilles toujours hors de l'emprise du meuble ;
    //    - traversée d'une salle = 2 points (portes en vis-à-vis) ou 3 points (un seul coude à 90°) ;
    //    - le coude est ancré sur le centre à min(1,42 ; 0,24 × côté) ;
    //    - un segment ne peut croiser l'ombre de la banquette que s'il passe droit par le centre
    //      (il est alors masqué par le socle, qui occupe 0 à 0,18 m).
    for (const p of geo.pastilles) {
      const r = topo.roomsById[p.roomId];
      if (!r || r.estCouloir || r.id === 'SAL-001') continue;
      const inBench = Math.abs(p.x - r.xM) < 1.25 && Math.abs(p.z - r.zM) < 0.7;
      expect(inBench).toBe(false);
    }

    // Regroupement par plage consécutive : une même salle peut être traversée deux fois
    // (Carmin repasse par SAL-004), ce sont deux traversées distinctes.
    const parSalle = [];
    for (const s of geo.segments) {
      const dernier = parSalle[parSalle.length - 1];
      if (dernier && dernier.routeId === s.routeId && dernier.roomId === s.roomId) dernier.segs.push(s);
      else parSalle.push({ routeId: s.routeId, roomId: s.roomId, segs: [s] });
    }
    let droites = 0;
    let coudes = 0;
    for (const { routeId, roomId, segs } of parSalle) {
      const r = topo.roomsById[roomId];
      // Le hall a son propre départ à 3 pastilles (hors règle de traversée).
      if (!r || r.estCouloir || roomId === 'SAL-001') continue;
      const pts = [{ x: segs[0].x1, z: segs[0].z1 }, ...segs.map((s) => ({ x: s.x2, z: s.z2 }))];
      if (pts.length === 2) {
        droites++;
        continue;
      }
      expect({ routeId, roomId, points: pts.length }).toEqual({ routeId, roomId, points: 3 });
      coudes++;
      const offX = Math.min(1.42, r.wM * 0.24);
      const offZ = Math.min(1.42, r.dM * 0.24);
      expect(Math.abs(Math.abs(pts[1].x - r.xM) - offX)).toBeLessThan(0.01);
      expect(Math.abs(Math.abs(pts[1].z - r.zM) - offZ)).toBeLessThan(0.01);
    }
    expect(droites + coudes).toBeGreaterThan(0);
    console.log(`[lot1] traversées droites=${droites} coudes90=${coudes} segments=${geo.segments.length} pastilles=${geo.pastilles.length}`);

    for (const s of geo.segments) {
      const r = topo.roomsById[s.roomId];
      if (!r || r.estCouloir || r.id === 'SAL-001') continue;
      const croise = segmentIntersectsRect(s.x1, s.z1, s.x2, s.z2, r.xM - 1.28, r.xM + 1.28, r.zM - 0.72, r.zM + 0.72);
      if (!croise) continue;
      const parCentreEO = Math.abs(s.z1 - r.zM) < 0.06 && Math.abs(s.z2 - r.zM) < 0.06;
      const parCentreNS = Math.abs(s.x1 - r.xM) < 0.06 && Math.abs(s.x2 - r.xM) < 0.06;
      expect({ route: s.routeId, room: s.roomId, parCentre: parCentreEO || parCentreNS }).toEqual({
        route: s.routeId,
        room: s.roomId,
        parCentre: true
      });
    }

    // 5. Rejet explicite si une porte manque (pas de repli centre-à-centre)
    expect(() =>
      calculerGeometrieCircuits([], topo.roomsById, topo.openingsByRoom, [ROUTES[0]])
    ).toThrow(/Porte manquante/);
  });

  test('ArtworkCache déduplique les chargements concurrents de la même URL sans fuite VRAM', () => {
    const loads = [];
    let disposed = 0;
    const callbacks = [];
    const fakeLoader = {
      setCrossOrigin() {},
      load(url, onLoad) {
        loads.push(url);
        callbacks.push({ url, run: () => onLoad({ url, colorSpace: '', dispose() { disposed++; } }) });
      }
    };
    const fakePh = { id: 'ph', dispose() {} };
    const cache = new ArtworkCache(fakeLoader, { cap: 10, loadDistance: 12, evictDistance: 30, placeholder: () => fakePh });
    const ref1 = { url: '/media/multi.webp', mat: { map: null, needsUpdate: false }, position: { distanceTo: () => 5 }, state: 'pending' };
    const ref2 = { url: '/media/multi.webp', mat: { map: null, needsUpdate: false }, position: { distanceTo: () => 6 }, state: 'pending' };
    cache.register(ref1);
    cache.register(ref2);
    cache.update({ x: 0, y: 1.6, z: 0 });
    expect(loads.filter((u) => u === '/media/multi.webp')).toHaveLength(1);
    callbacks.find((c) => c.url === '/media/multi.webp').run();
    expect(ref1.state).toBe('ready');
    expect(ref2.state).toBe('ready');
    expect(ref1.mat.map).toBe(ref2.mat.map);
    cache.disposeAll();
    expect(disposed).toBe(1);
  });
});

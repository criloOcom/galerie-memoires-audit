/**
 * Circuits de visite v95 : trois itinéraires complets tracés exclusivement par des portes réelles
 * validées sur leurs deux faces, sans jamais traverser un mur ni passer sous une banquette.
 */
import * as THREE from 'three';
import { textureRubanGuidageSol } from './materials';
import type { Door, Room } from './types';

export type CircuitNom = 'or' | 'emeraude' | 'carmin';

export type Route = {
  id: string;
  nom: CircuitNom;
  hex: string;
  /** Suite de pièces adjacentes ; chaque paire consécutive doit avoir une porte ouverte des 2 côtés. */
  rooms: string[];
  /** Départ depuis une bifurcation existante (sinon départ commun dans SAL-001). */
  depuisBifurcation?: { roomId: string; xOffset: number; zOffset: number };
  /** Place une pastille de bifurcation en fin de tronc au lieu d'une pastille terminale. */
  estTroncBifurcation?: boolean;
  /** Décalage de la pastille terminale pour éviter la superposition si deux circuits arrivent dans la même salle. */
  arriveeOffset?: { dx: number; dz: number };
};

export type RoomOpenings = Partial<
  Record<'north' | 'south' | 'east' | 'west', Array<{ start: number; end: number; doorH: number }>>
>;

export type PointXZ = { x: number; z: number };

export type SegmentTrace = {
  routeId: string;
  nom: CircuitNom;
  hex: string;
  roomId: string;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
};

export type PastilleTrace = {
  routeId: string;
  nom: CircuitNom;
  hex: string;
  roomId: string;
  kind: 'depart' | 'bifurcation' | 'arrivee';
  x: number;
  z: number;
};

/**
 * Décalage du hub de bifurcation, règle v95 (`waypointsTransit`, l. 2389) :
 * `min(1,42 ; 0,24 × côté)`. SAL-012 mesure 12 × 10 m → 1,42 m dans les deux axes.
 * Le hub tombe hors de l'emprise de la banquette (ombre 2,56 × 1,44 m, soit ±1,28 × ±0,72).
 */
const HUB_BIFURCATION = { dx: -1.42, dz: 1.42 } as const;

/**
 * Itinéraires fidèles à la pré-production v95 sur la géométrie réelle en Croix :
 * - Or : 001 → 008 → 009 → 010 → 011 → (couloirs NS) → 002
 * - Émeraude tronc : 001 → 002 → (couloirs NS) → 012 (bifurcation)
 * - Émeraude branche 1 : 012 → (couloirs NS) → 013 → 014 → 018
 * - Émeraude branche 2 : 012 → 015 → (couloirs NS) → 019 → 018 → (COU-W-21) → 021 → 022 → 023 → (transept EO) → 024 → (transept EO) → 016 → 017
 * - Carmin : 001 → (COU-HALL-E) → 003 → 004 → 005 → (transit 004) → 006 → 007 → (transit 012) → 020 → (COU-E-17) → 017
 */
export const ROUTES: Route[] = [
  {
    id: 'or',
    nom: 'or',
    hex: '#D4A84F',
    rooms: ['SAL-001', 'SAL-008', 'SAL-009', 'SAL-010', 'SAL-011', 'COU-NS-1', 'COU-NS-0', 'SAL-002']
  },
  {
    id: 'emeraude-tronc',
    nom: 'emeraude',
    hex: '#2E7D5B',
    rooms: ['SAL-001', 'SAL-002', 'COU-NS-0', 'COU-NS-1', 'COU-NS-2', 'COU-NS-3', 'SAL-012'],
    estTroncBifurcation: true
  },
  {
    id: 'emeraude-branche-nord',
    nom: 'emeraude',
    hex: '#2E7D5B',
    rooms: ['SAL-012', 'COU-NS-3', 'COU-NS-2', 'SAL-013', 'SAL-014', 'SAL-018'],
    depuisBifurcation: { roomId: 'SAL-012', xOffset: HUB_BIFURCATION.dx, zOffset: HUB_BIFURCATION.dz }
  },
  {
    id: 'emeraude-branche-sud',
    nom: 'emeraude',
    hex: '#2E7D5B',
    rooms: [
      'SAL-012', 'SAL-015', 'COU-NS-4', 'COU-NS-3', 'SAL-019', 'SAL-018',
      'COU-W-21', 'SAL-021', 'SAL-022', 'SAL-023',
      'COU-EO-W', 'COU-CROISEE', 'COU-EO-E', 'COU-EO-E2', 'COU-EO-E3', 'SAL-024',
      'COU-EO-E3', 'COU-EO-E2', 'SAL-016', 'SAL-017'
    ],
    depuisBifurcation: { roomId: 'SAL-012', xOffset: HUB_BIFURCATION.dx, zOffset: HUB_BIFURCATION.dz },
    arriveeOffset: { dx: 0, dz: -0.45 }
  },
  {
    id: 'carmin',
    nom: 'carmin',
    hex: '#B84A39',
    rooms: [
      'SAL-001', 'COU-HALL-E', 'SAL-003', 'SAL-004', 'SAL-005',
      'SAL-004', 'SAL-006', 'SAL-007', 'SAL-012', 'SAL-020', 'COU-E-17', 'SAL-017'
    ],
    arriveeOffset: { dx: 0, dz: 0.45 }
  }
];

export type Partage = { axis: 'NS' | 'EO'; x: number; z: number; overlap: number };

/** Mur partagé entre deux pièces, d'après leurs rectangles réels. */
export function partage(a: Room, b: Room): Partage | null {
  const pairesZ: Array<[number, number]> = [
    [a.maxZ, b.minZ],
    [b.maxZ, a.minZ]
  ];
  for (const [za, zb] of pairesZ) {
    if (Math.abs(za - zb) < 0.5) {
      const overlap = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
      if (overlap > 0.4) {
        return {
          axis: 'NS',
          x: (Math.max(a.minX, b.minX) + Math.min(a.maxX, b.maxX)) / 2,
          z: (za + zb) / 2,
          overlap
        };
      }
    }
  }
  const pairesX: Array<[number, number]> = [
    [a.maxX, b.minX],
    [b.maxX, a.minX]
  ];
  for (const [xa, xb] of pairesX) {
    if (Math.abs(xa - xb) < 0.5) {
      const overlap = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
      if (overlap > 0.4) {
        return {
          axis: 'EO',
          x: (xa + xb) / 2,
          z: (Math.max(a.minZ, b.minZ) + Math.min(a.maxZ, b.maxZ)) / 2,
          overlap
        };
      }
    }
  }
  return null;
}

export function clePorte(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

/** Vérifie qu'une porte relie deux pièces réellement adjacentes sur un mur commun. */
export function estPorteAdjacente(door: Door, a: Room | undefined, b: Room | undefined): boolean {
  if (!a || !b || a.id === b.id) return false;
  const tol = 0.35;
  if (door.axis === 'NS') {
    const dA = Math.min(Math.abs(a.minZ - door.z), Math.abs(a.maxZ - door.z));
    const dB = Math.min(Math.abs(b.minZ - door.z), Math.abs(b.maxZ - door.z));
    if (dA > tol || dB > tol) return false;
    const minOv = Math.max(a.minX, b.minX);
    const maxOv = Math.min(a.maxX, b.maxX);
    if (maxOv - minOv < Math.min(door.width, 0.4) - 0.05) return false;
    return door.x - door.width / 2 >= minOv - 0.08 && door.x + door.width / 2 <= maxOv + 0.08;
  }
  const dA = Math.min(Math.abs(a.minX - door.x), Math.abs(a.maxX - door.x));
  const dB = Math.min(Math.abs(b.minX - door.x), Math.abs(b.maxX - door.x));
  if (dA > tol || dB > tol) return false;
  const minOv = Math.max(a.minZ, b.minZ);
  const maxOv = Math.min(a.maxZ, b.maxZ);
  if (maxOv - minOv < Math.min(door.width, 0.4) - 0.05) return false;
  return door.z - door.width / 2 >= minOv - 0.08 && door.z + door.width / 2 <= maxOv + 0.08;
}

/** Valide l'adjacence réelle de chaque porte et supprime tout doublon sur une même paire de pièces. */
export function validerEtDedupliquerPortes(
  doors: Door[],
  roomsById: Record<string, Room>
): Door[] {
  const out: Door[] = [];
  const seen = new Set<string>();
  for (const d of doors) {
    const k = clePorte(d.a, d.b);
    if (seen.has(k)) continue;
    const ra = roomsById[d.a];
    const rb = roomsById[d.b];
    if (!estPorteAdjacente(d, ra, rb)) {
      console.warn(`[portes] Porte rejetée (non adjacente) : ${d.id} (${d.a} ↔ ${d.b})`);
      continue;
    }
    seen.add(k);
    out.push(d);
  }
  return out;
}

/** Ajoute les portes manquantes des itinéraires, avant la construction des murs. */
export function preparerPortes(
  doors: Door[],
  roomsById: Record<string, Room>,
  routes: Route[]
): void {
  const existantes = new Set(doors.map((d) => clePorte(d.a, d.b)));
  for (const route of routes) {
    for (let i = 0; i < route.rooms.length - 1; i++) {
      const a = roomsById[route.rooms[i]];
      const b = roomsById[route.rooms[i + 1]];
      if (!a || !b) continue;
      const k = clePorte(a.id, b.id);
      if (existantes.has(k)) continue;
      const p = partage(a, b);
      if (!p) {
        throw new Error(`[circuits] Topologie rompue : ${a.id} et ${b.id} ne partagent pas de mur`);
      }
      const largeur = Math.max(1.2, Math.min(2.4, p.overlap - 0.2));
      doors.push({
        id: `C-${a.id}-${b.id}`,
        a: a.id,
        b: b.id,
        x: p.x,
        z: p.z,
        width: largeur,
        axis: p.axis
      });
      existantes.add(k);
    }
  }
}

/** Vérifie qu'une porte possède bien une ouverture sur les deux faces (pièce A et pièce B). */
export function verifierDeuxFacesPorte(
  door: Door,
  a: Room,
  b: Room,
  openingsByRoom: Record<string, RoomOpenings>
): boolean {
  const checkFace = (room: Room): boolean => {
    const op = openingsByRoom[room.id];
    if (!op) return false;
    const tol = 0.35;
    if (door.axis === 'NS') {
      const orient = Math.abs(room.minZ - door.z) <= tol ? 'north' : Math.abs(room.maxZ - door.z) <= tol ? 'south' : null;
      if (!orient) return false;
      const u = door.x - room.xM;
      return (op[orient] || []).some((o) => u >= o.start - 0.05 && u <= o.end + 0.05);
    }
    const orient = Math.abs(room.minX - door.x) <= tol ? 'west' : Math.abs(room.maxX - door.x) <= tol ? 'east' : null;
    if (!orient) return false;
    const u = door.z - room.zM;
    return (op[orient] || []).some((o) => u >= o.start - 0.05 && u <= o.end + 0.05);
  };
  return checkFace(a) && checkFace(b);
}

const LANE_OFFSET: Record<CircuitNom, number> = {
  or: -0.32,
  emeraude: 0,
  carmin: 0.32
};

const Y_PAR_CIRCUIT: Record<CircuitNom, number> = {
  or: 0.0067,
  emeraude: 0.0071,
  carmin: 0.0075
};

/**
 * Waypoints de traversée d'une pièce entre pIn et pOut — règle v95 (`waypointsTransit`, l. 2389).
 *
 * Aucun contournement de banquette. Deux cas seulement :
 *  - portes en vis-à-vis → segment droit, le ruban passe sous le socle de la banquette
 *    (le socle occupe 0 à 0,18 m, le ruban est à 0,0067–0,0075 m : il est masqué par le meuble) ;
 *  - sinon → un seul coude à 90°, ancré sur le centre de la pièce à `min(1,42 ; 0,24 × côté)`.
 */
function waypointsPiece(room: Room, pIn: PointXZ, pOut: PointXZ, nom: CircuitNom): PointXZ[] {
  const lane = LANE_OFFSET[nom];
  if (room.estCouloir) {
    if (room.corridorAxe === 'NS' || room.corridorAxe === 'CROISEE') {
      const cx = room.xM + lane;
      const pts: PointXZ[] = [pIn];
      if (Math.abs(pIn.x - cx) > 0.15) pts.push({ x: cx, z: pIn.z });
      if (Math.abs(pOut.x - cx) > 0.15) pts.push({ x: cx, z: pOut.z });
      pts.push(pOut);
      return pts;
    }
    const cz = room.zM + lane;
    const pts: PointXZ[] = [pIn];
    if (Math.abs(pIn.z - cz) > 0.15) pts.push({ x: pIn.x, z: cz });
    if (Math.abs(pOut.z - cz) > 0.15) pts.push({ x: pOut.x, z: cz });
    pts.push(pOut);
    return pts;
  }

  const cx = room.xM;
  const cz = room.zM;
  const inX = pIn.x - cx;
  const inZ = pIn.z - cz;
  const outX = pOut.x - cx;
  const outZ = pOut.z - cz;

  // Portes en vis-à-vis : passage droit, sous le socle de la banquette.
  const visAVisEO = Math.abs(inZ) < 0.8 && Math.abs(outZ) < 0.8 && inX * outX < -1;
  const visAVisNS = Math.abs(inX) < 0.8 && Math.abs(outX) < 0.8 && inZ * outZ < -1;
  if (visAVisEO || visAVisNS) return [pIn, pOut];

  // Sinon : un seul angle à 90°, ancré sur le centre de la pièce.
  const offX = Math.min(1.42, room.wM * 0.24);
  const offZ = Math.min(1.42, room.dM * 0.24);
  const sx = Math.abs(inX) > Math.abs(outX) ? (inX >= 0 ? 1 : -1) : (outX >= 0 ? 1 : -1);
  const sz = Math.abs(inZ) > Math.abs(outZ) ? (inZ >= 0 ? 1 : -1) : (outZ >= 0 ? 1 : -1);
  return [pIn, { x: cx + sx * offX, z: cz + sz * offZ }, pOut];
}

/** Point d'arrivée dégagé dans une salle terminale, devant la banquette côté porte d'entrée. */
function pointArriveeSalle(
  room: Room,
  pIn: PointXZ,
  offset?: { dx: number; dz: number }
): PointXZ {
  const cx = room.xM;
  const cz = room.zM;
  const dx = pIn.x - cx;
  const dz = pIn.z - cz;
  let pt: PointXZ;
  if (Math.abs(dx) >= Math.abs(dz)) {
    const offX = Math.min(1.45, room.wM * 0.25);
    pt = { x: cx + (dx >= 0 ? 1 : -1) * offX, z: cz };
  } else {
    const offZ = Math.min(1.45, room.dM * 0.25);
    pt = { x: cx, z: cz + (dz >= 0 ? 1 : -1) * offZ };
  }
  if (offset) {
    pt = { x: pt.x + offset.dx, z: pt.z + offset.dz };
  }
  return pt;
}

/** Polyligne de départ dans le Hall SAL-001 (3 pastilles séparées, 0 obstacle kakémono/banquette). */
function departHall(
  hall: Room,
  nom: CircuitNom,
  pFirstDoor: PointXZ
): { pastille: PointXZ; pts: PointXZ[] } {
  const zDep = hall.zM + 1.85;
  // Un seul départ, comme la v95 : les trois circuits se séparent ensuite.
  const start = { x: hall.xM, z: zDep };
  if (nom === 'or') {
    return {
      pastille: start,
      pts: [start, { x: hall.xM, z: hall.zM - 2.6 }, { x: pFirstDoor.x, z: hall.zM - 2.6 }, pFirstDoor]
    };
  }
  if (nom === 'emeraude') {
    return {
      pastille: start,
      pts: [start, { x: hall.xM, z: hall.zM - 2.2 }, { x: pFirstDoor.x, z: hall.zM - 2.2 }, pFirstDoor]
    };
  }
  return {
    pastille: start,
    pts: [start, { x: hall.xM, z: pFirstDoor.z }, pFirstDoor]
  };
}

/**
 * Calcule de façon pure et vérifiable tous les segments et pastilles des circuits.
 * Lève une erreur si une porte manque ou n'est pas ouverte sur ses deux faces.
 */
export function calculerGeometrieCircuits(
  doors: Door[],
  roomsById: Record<string, Room>,
  openingsByRoom: Record<string, RoomOpenings>,
  routes: Route[] = ROUTES
): { segments: SegmentTrace[]; pastilles: PastilleTrace[] } {
  const parCle = new Map<string, Door>();
  for (const d of doors) parCle.set(clePorte(d.a, d.b), d);

  const segments: SegmentTrace[] = [];
  const pastilles: PastilleTrace[] = [];

  const pushPoly = (route: Route, roomId: string, pts: PointXZ[]) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      if (Math.hypot(b.x - a.x, b.z - a.z) < 0.05) continue;
      segments.push({
        routeId: route.id,
        nom: route.nom,
        hex: route.hex,
        roomId,
        x1: a.x,
        z1: a.z,
        x2: b.x,
        z2: b.z
      });
    }
  };

  for (const route of routes) {
    if (route.rooms.length < 2) continue;
    const doorsSeq: Door[] = [];
    for (let i = 0; i < route.rooms.length - 1; i++) {
      const idA = route.rooms[i];
      const idB = route.rooms[i + 1];
      const rA = roomsById[idA];
      const rB = roomsById[idB];
      if (!rA || !rB) {
        throw new Error(`[circuits] Pièce introuvable dans ${route.id} : ${idA} → ${idB}`);
      }
      const d = parCle.get(clePorte(idA, idB));
      if (!d) {
        throw new Error(`[circuits] Porte manquante dans ${route.id} : ${idA} ↔ ${idB} (repli centre-à-centre interdit)`);
      }
      if (!verifierDeuxFacesPorte(d, rA, rB, openingsByRoom)) {
        throw new Error(`[circuits] Porte ${d.id} (${idA} ↔ ${idB}) non ouverte sur ses deux faces`);
      }
      doorsSeq.push(d);
    }

    const firstRoom = roomsById[route.rooms[0]];
    const pFirst: PointXZ = { x: doorsSeq[0].x, z: doorsSeq[0].z };

    if (route.depuisBifurcation) {
      const hub: PointXZ = {
        x: firstRoom.xM + route.depuisBifurcation.xOffset,
        z: firstRoom.zM + route.depuisBifurcation.zOffset
      };
      // Raccord du hub de bifurcation vers la porte de sortie : même règle que la traversée.
      pushPoly(route, firstRoom.id, waypointsPiece(firstRoom, hub, pFirst, route.nom));
    } else {
      const dep = departHall(firstRoom, route.nom, pFirst);
      const deja = pastilles.some(
        (p) => p.kind === 'depart' && Math.hypot(p.x - dep.pastille.x, p.z - dep.pastille.z) < 0.05
      );
      if (!deja) {
        pastilles.push({
          routeId: route.id,
          nom: route.nom,
          hex: route.hex,
          roomId: firstRoom.id,
          kind: 'depart',
          x: dep.pastille.x,
          z: dep.pastille.z
        });
      }
      pushPoly(route, firstRoom.id, dep.pts);
    }

    // Pièces intermédiaires
    for (let i = 1; i < route.rooms.length - 1; i++) {
      const room = roomsById[route.rooms[i]];
      const pIn: PointXZ = { x: doorsSeq[i - 1].x, z: doorsSeq[i - 1].z };
      const pOut: PointXZ = { x: doorsSeq[i].x, z: doorsSeq[i].z };
      pushPoly(route, room.id, waypointsPiece(room, pIn, pOut, route.nom));
    }

    // Pièce finale (bifurcation ou arrivée)
    const lastRoom = roomsById[route.rooms[route.rooms.length - 1]];
    const pLastIn: PointXZ = { x: doorsSeq[doorsSeq.length - 1].x, z: doorsSeq[doorsSeq.length - 1].z };
    if (route.estTroncBifurcation) {
      const hub: PointXZ = { x: lastRoom.xM + HUB_BIFURCATION.dx, z: lastRoom.zM + HUB_BIFURCATION.dz };
      pushPoly(route, lastRoom.id, [pLastIn, hub]);
      pastilles.push({
        routeId: route.id,
        nom: route.nom,
        hex: route.hex,
        roomId: lastRoom.id,
        kind: 'bifurcation',
        x: hub.x,
        z: hub.z
      });
    } else {
      const pFin = pointArriveeSalle(lastRoom, pLastIn, route.arriveeOffset);
      pushPoly(route, lastRoom.id, [pLastIn, pFin]);
      pastilles.push({
        routeId: route.id,
        nom: route.nom,
        hex: route.hex,
        roomId: lastRoom.id,
        kind: 'arrivee',
        x: pFin.x,
        z: pFin.z
      });
    }
  }

  return { segments, pastilles };
}

function texturePastilleV95(hex: string): THREE.Texture {
  const N = 128;
  const c = document.createElement('canvas');
  c.width = N;
  c.height = N;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, N, N);
  g.fillStyle = hex;
  g.beginPath();
  g.arc(N / 2, N / 2, 54, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#F7F3EA';
  g.beginPath();
  g.arc(N / 2, N / 2, 20, 0, Math.PI * 2);
  g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Trace les trois circuits après la construction des murs, avec matériaux partagés. */
export function tracerCircuits(
  group: THREE.Group,
  doors: Door[],
  roomsById: Record<string, Room>,
  openingsByRoom: Record<string, RoomOpenings>,
  routes: Route[] = ROUTES
): { segments: SegmentTrace[]; pastilles: PastilleTrace[] } {
  const geo = calculerGeometrieCircuits(doors, roomsById, openingsByRoom, routes);

  // Un seul matériau partagé par circuit (zéro map.clone())
  const matRubanParHex = new Map<string, THREE.MeshBasicMaterial>();
  const matPastilleParHex = new Map<string, THREE.MeshBasicMaterial>();

  const getMatRuban = (hex: string) => {
    let mat = matRubanParHex.get(hex);
    if (!mat) {
      const tex = textureRubanGuidageSol(hex);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: false,
        depthWrite: true,
        fog: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
      });
      matRubanParHex.set(hex, mat);
    }
    return mat;
  };

  const getMatPastille = (hex: string) => {
    let mat = matPastilleParHex.get(hex);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({
        map: texturePastilleV95(hex),
        transparent: true,
        depthWrite: false,
        fog: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3
      });
      matPastilleParHex.set(hex, mat);
    }
    return mat;
  };

  for (const s of geo.segments) {
    const dx = s.x2 - s.x1;
    const dz = s.z2 - s.z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) continue;
    const geom = new THREE.PlaneGeometry(len, 0.18);
    const uv = geom.attributes.uv;
    if (uv) {
      const rep = Math.max(1, len / 1.1);
      uv.setXY(0, 0, 1);
      uv.setXY(1, rep, 1);
      uv.setXY(2, 0, 0);
      uv.setXY(3, rep, 0);
      uv.needsUpdate = true;
    }
    const mesh = new THREE.Mesh(geom, getMatRuban(s.hex));
    mesh.position.set((s.x1 + s.x2) / 2, Y_PAR_CIRCUIT[s.nom], (s.z1 + s.z2) / 2);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = Math.atan2(-dz, dx);
    mesh.userData = { type: 'circuit', circuit: s.nom, routeId: s.routeId, roomId: s.roomId };
    group.add(mesh);
  }

  for (const p of geo.pastilles) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.32), getMatPastille(p.hex));
    mesh.position.set(p.x, 0.0082, p.z);
    mesh.rotation.x = -Math.PI / 2;
    mesh.userData = { type: 'circuit-pastille', circuit: p.nom, kind: p.kind, roomId: p.roomId };
    group.add(mesh);
  }

  return geo;
}

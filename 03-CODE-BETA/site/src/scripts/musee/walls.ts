/**
 * Murs segmentés avec baies : impostes jusqu’au plafond, embrasures fines.
 * Pas de portiques noirs libres au milieu du couloir.
 */
import * as THREE from 'three';
import type { CollisionSegment, Door, Room } from './types';

const WALL_GAP_HALF = 0.16;

/**
 * Cadre et plinthe : deux reliefs qui se croisent au droit d'une baie.
 * Le cadre déborde de 26 mm, la plinthe de 18 mm : le cadre passe devant.
 * La plinthe s'arrête 20 mm avant l'ouverture, donc son extrémité est
 * entièrement enfermée derrière le montant du cadre (large de 140 mm).
 * Aucune face de bout de plinthe ne peut ainsi se retrouver coplanaire
 * avec la face intérieure du cadre : plus de scintillement au clipping.
 */
export const CADRE_LARGEUR = 0.14;
export const CADRE_DEBORD = 0.026;
export const PLINTHE_DEBORD = 0.018;
export const PLINTHE_HAUTEUR = 0.14;
export const PLINTHE_RETRAIT = 0.02;
/** Prolongement de la plinthe dans l'angle de la pièce (les deux murs se rejoignent). */
export const PLINTHE_ANGLE = 0.012;

export function pointMurVersMonde(
  room: Room,
  orient: 'north' | 'south' | 'east' | 'west',
  u: number
): { x: number; z: number } {
  if (orient === 'north') return { x: room.xM + u, z: room.minZ };
  if (orient === 'south') return { x: room.xM + u, z: room.maxZ };
  if (orient === 'east') return { x: room.maxX, z: room.zM + u };
  return { x: room.minX, z: room.zM + u };
}

/** Segment de mur (éventuellement imposte au-dessus d’une porte). */
export function ajouterMurSegment(
  group: THREE.Group,
  room: Room,
  orientation: 'north' | 'south' | 'east' | 'west',
  u1: number,
  u2: number,
  yBas: number,
  yHaut: number,
  mat: THREE.Material,
  matPlinthe: THREE.Material | null,
  hasPlinth: boolean,
  collisions?: CollisionSegment[]
): void {
  const segLen = u2 - u1;
  const segH = yHaut - yBas;
  if (segLen <= 0.02 || segH <= 0.02) return;
  const midU = (u1 + u2) / 2;
  const midY = (yBas + yHaut) / 2;
  const pt = pointMurVersMonde(room, orientation, midU);
  const geo = new THREE.PlaneGeometry(segLen, segH);
  geo.setAttribute('uv2', geo.attributes.uv.clone());
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(pt.x, midY, pt.z);
  if (orientation === 'south') mesh.rotation.y = Math.PI;
  else if (orientation === 'east') mesh.rotation.y = -Math.PI / 2;
  else if (orientation === 'west') mesh.rotation.y = Math.PI / 2;
  mesh.userData = { type: 'mur', roomId: room.id, orientation };
  group.add(mesh);

  if (hasPlinth && matPlinthe && yBas < 0.05) {
    // Plinthe en relief (18 mm). Aux angles de la pièce, elle se prolonge de
    // 12 mm pour rejoindre le mur perpendiculaire. Au droit d'une baie, elle
    // s'arrête 20 mm avant l'ouverture : son extrémité reste cachée derrière
    // le montant du cadre (140 mm de large, 26 mm de débord).
    const wallLen = orientation === 'north' || orientation === 'south' ? room.wM : room.dM;
    const auCoinDeb = Math.abs(u1 + wallLen / 2) < 0.02;
    const auCoinFin = Math.abs(u2 - wallLen / 2) < 0.02;
    const extDeb = auCoinDeb ? PLINTHE_ANGLE : -PLINTHE_RETRAIT;
    const extFin = auCoinFin ? PLINTHE_ANGLE : -PLINTHE_RETRAIT;
    const longueur = segLen + extDeb + extFin;
    if (longueur > 0.05) {
      const uCentre = midU + (extFin - extDeb) / 2;
      const pPl = pointMurVersMonde(room, orientation, uCentre);
      const pl = new THREE.Mesh(
        new THREE.BoxGeometry(longueur, PLINTHE_HAUTEUR, PLINTHE_DEBORD),
        matPlinthe
      );
      pl.position.set(
        pPl.x + (orientation === 'east' ? -0.009 : orientation === 'west' ? 0.009 : 0),
        PLINTHE_HAUTEUR / 2,
        pPl.z + (orientation === 'north' ? 0.009 : orientation === 'south' ? -0.009 : 0)
      );
      pl.rotation.y = mesh.rotation.y;
      pl.userData = { type: 'plinthe', roomId: room.id, orientation };
      group.add(pl);
    }
  }

  if (collisions && yBas < 0.05 && segH > room.hM * 0.5) {
    const p1 = pointMurVersMonde(room, orientation, u1);
    const p2 = pointMurVersMonde(room, orientation, u2);
    collisions.push({ x1: p1.x, z1: p1.z, x2: p2.x, z2: p2.z });
  }
}

/** Embrasure / chambranle gris ardoise–laiton dans l’épaisseur du mur. */
export function ajouterEmbrasure(
  group: THREE.Group,
  room: Room,
  orientation: 'north' | 'south' | 'east' | 'west',
  doorStart: number,
  doorEnd: number
): void {
  const pU = pointMurVersMonde(room, orientation, (doorStart + doorEnd) / 2);

  // Seuil discret : fine ligne de pierre claire, sans dalle.
  const matSeuil = new THREE.MeshStandardMaterial({
    color: 0x9a938a,
    roughness: 0.9,
    metalness: 0.02
  });
  const seuil = new THREE.Mesh(
    new THREE.BoxGeometry(doorEnd - doorStart + 0.02, 0.004, 0.14),
    matSeuil
  );
  seuil.position.set(pU.x, 0.002, pU.z);
  if (orientation === 'east' || orientation === 'west') seuil.rotation.y = Math.PI / 2;
  group.add(seuil);

  // La plinthe s'arrête dans le cadre : aucun retour de plinthe dans l'ouverture.
}

/**
 * Cadre de porte d'un seul tenant : un tunnel extrudé à travers le mur.
 * Il est posé une seule fois par porte, visible et continu des deux côtés.
 */
export function ajouterCadrePorte(
  group: THREE.Group,
  door: Door,
  roomA: Room,
  roomB: Room,
  doorH: number,
  matCadre: THREE.Material
): void {
  const cw = CADRE_LARGEUR;
  // Épaisseur réelle du mur : écart entre la face de la pièce A et celle de la pièce B.
  // On ne centre plus sur le plan de la porte, mais sur le milieu de l'épaisseur.
  const facesA = door.axis === 'NS' ? [roomA.minZ, roomA.maxZ] : [roomA.minX, roomA.maxX];
  const facesB = door.axis === 'NS' ? [roomB.minZ, roomB.maxZ] : [roomB.minX, roomB.maxX];
  let faceA = facesA[0];
  let faceB = facesB[0];
  let ecart = Math.abs(faceA - faceB);
  for (const fa of facesA) {
    for (const fb of facesB) {
      const d = Math.abs(fa - fb);
      if (d < ecart) {
        ecart = d;
        faceA = fa;
        faceB = fb;
      }
    }
  }
  const epaisseur = Math.max(0.03, ecart);
  const prof = epaisseur + 2 * CADRE_DEBORD; // 26 mm de débord de chaque face
  const centre = (faceA + faceB) / 2;
  const half = door.width / 2;
  const outerHalf = half + cw;
  const profil = new THREE.Shape();
  profil.moveTo(-outerHalf, 0);
  profil.lineTo(-outerHalf, doorH + cw);
  profil.lineTo(outerHalf, doorH + cw);
  profil.lineTo(outerHalf, 0);
  profil.lineTo(half, 0);
  profil.lineTo(half, doorH);
  profil.lineTo(-half, doorH);
  profil.lineTo(-half, 0);
  profil.closePath();
  const cadre = new THREE.Mesh(
    new THREE.ExtrudeGeometry(profil, { depth: prof, bevelEnabled: false, curveSegments: 1 }),
    matCadre
  );
  if (door.axis === 'NS') {
    cadre.position.set(door.x, 0, centre - prof / 2);
  } else {
    cadre.position.set(centre - prof / 2, 0, door.z);
    cadre.rotation.y = Math.PI / 2;
  }
  cadre.userData = { type: 'cadre-porte', doorId: door.id };
  group.add(cadre);
}

/**
 * Fusionne les ouvertures superposées ou jointives sur un même mur
 * afin d'empêcher tout doublon d'imposte ou de seuil.
 */
export function fusionnerOuvertures(
  ouv: Array<{ start: number; end: number; doorH: number }>
): Array<{ start: number; end: number; doorH: number }> {
  if (!ouv || ouv.length <= 1) return ouv ? [...ouv] : [];
  const triees = [...ouv].sort((a, b) => a.start - b.start || a.end - b.end);
  const fusionnees: Array<{ start: number; end: number; doorH: number }> = [{ ...triees[0] }];
  for (let i = 1; i < triees.length; i++) {
    const cur = fusionnees[fusionnees.length - 1];
    const next = triees[i];
    if (next.start <= cur.end + 0.02) {
      cur.end = Math.max(cur.end, next.end);
      cur.doorH = Math.max(cur.doorH, next.doorH);
    } else {
      fusionnees.push({ ...next });
    }
  }
  return fusionnees;
}

/**
 * Construit les 4 parois d’une pièce : baies avec imposte (doorH → wallH),
 * segments latéraux plein hauteur, collisions hors ouverture.
 */
/** Morceau de mur produit par le découpage : plein, imposte ou baie ouverte. */
export type PieceMur =
  | { kind: 'plein'; u1: number; u2: number }
  | { kind: 'imposte'; u1: number; u2: number; yBas: number }
  | { kind: 'baie'; u1: number; u2: number };

/**
 * Découpe un mur en morceaux disjoints autour de ses ouvertures.
 * Source unique de vérité : les murs, les plinthes et la bande de rebond
 * sol→mur consomment tous ce même découpage, donc aucun relief ne peut
 * traverser une baie.
 */
export function decouperMur(
  wallLen: number,
  ouv: Array<{ start: number; end: number; doorH: number }> | undefined,
  wallH: number
): PieceMur[] {
  const demi = wallLen / 2;
  if (!ouv || ouv.length === 0) return [{ kind: 'plein', u1: -demi, u2: demi }];
  const pieces: PieceMur[] = [];
  const triees = fusionnerOuvertures(ouv);
  let curseur = -demi;
  for (const o of triees) {
    const dStart = Math.max(-demi, o.start);
    const dEnd = Math.min(demi, o.end);
    if (dEnd <= dStart + 0.02) continue;
    const openW = dEnd - dStart;
    const fullBay = openW >= wallLen - 0.12;
    if (fullBay) {
      if (o.doorH < wallH - 0.05) {
        pieces.push({ kind: 'imposte', u1: -demi, u2: demi, yBas: o.doorH });
      }
      curseur = demi;
      continue;
    }
    if (dStart > curseur + 0.02) {
      pieces.push({ kind: 'plein', u1: curseur, u2: dStart });
    }
    if (o.doorH < wallH - 0.05) {
      pieces.push({ kind: 'imposte', u1: dStart, u2: dEnd, yBas: o.doorH });
    }
    pieces.push({ kind: 'baie', u1: dStart, u2: dEnd });
    curseur = Math.max(curseur, dEnd);
  }
  if (curseur < demi - 0.02) pieces.push({ kind: 'plein', u1: curseur, u2: demi });
  return pieces;
}

/** Marge de sécurité entre le bord d'une œuvre et le nu d'une baie (m). */
export const MARGE_BAIE = 0.15;

/**
 * Vrai si l'œuvre, qui occupe [local - ww/2, local + ww/2] le long du mur,
 * mord sur une ouverture — marge comprise. Une œuvre ainsi posée flotterait
 * dans le vide de la baie : on ne la place pas. La donnée d'accrochage reste
 * intacte au classeur, seul le rendu l'ignore.
 */
export function accrochageDansBaie(
  local: number,
  ww: number,
  ouv: Array<{ start: number; end: number }> | undefined,
  marge = MARGE_BAIE
): boolean {
  if (!ouv || ouv.length === 0) return false;
  const deb = local - ww / 2;
  const fin = local + ww / 2;
  return ouv.some((o) => fin > o.start - marge && deb < o.end + marge);
}

export function buildRoomWalls(
  group: THREE.Group,
  room: Room,
  openings: Partial<
    Record<'north' | 'south' | 'east' | 'west', Array<{ start: number; end: number; doorH: number }>>
  >,
  matMur: THREE.Material,
  matPlinthe: THREE.Material,
  collisions: CollisionSegment[]
): void {
  const wallH = room.hM;
  (['north', 'south', 'east', 'west'] as const).forEach((orient) => {
    const wallLen = orient === 'north' || orient === 'south' ? room.wM : room.dM;
    for (const p of decouperMur(wallLen, openings[orient], wallH)) {
      if (p.kind === 'plein') {
        ajouterMurSegment(group, room, orient, p.u1, p.u2, 0, wallH, matMur, matPlinthe, true, collisions);
      } else if (p.kind === 'imposte') {
        ajouterMurSegment(group, room, orient, p.u1, p.u2, p.yBas, wallH, matMur, null, false);
      } else {
        ajouterEmbrasure(group, room, orient, p.u1, p.u2);
      }
    }
  });
}

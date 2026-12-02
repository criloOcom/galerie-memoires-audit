/**
 * Marche réelle : flèches + ZQSD/WASD, collisions, traversée de portes.
 */
import type { CollisionSegment, Door, Room, RoomId } from './types';

const EYE = 1.62;
const RADIUS = 0.28;

export type NavState = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roomId: RoomId;
};

export function createNavState(hall: Room): NavState {
  return {
    x: hall.xM,
    y: EYE,
    z: hall.zM + 3.4,
    // yaw 0 : marche avant diminue Z → vers le grand couloir (nord plan)
    yaw: 0,
    // Pitch négatif = plongée (Three.js YXZ) pour lire parquet + tapis
    pitch: -0.18,
    roomId: hall.id
  };
}

export function findRoomAt(rooms: Room[], x: number, z: number): Room | null {
  let best: Room | null = null;
  let bestArea = Infinity;
  for (const room of rooms) {
    if (x < room.minX - 0.05 || x > room.maxX + 0.05) continue;
    if (z < room.minZ - 0.05 || z > room.maxZ + 0.05) continue;
    const area = room.wM * room.dM;
    if (area < bestArea) {
      best = room;
      bestArea = area;
    }
  }
  return best;
}

function distPointSeg(px: number, pz: number, seg: CollisionSegment): number {
  const dx = seg.x2 - seg.x1;
  const dz = seg.z2 - seg.z1;
  const len2 = dx * dx + dz * dz || 1e-6;
  let t = ((px - seg.x1) * dx + (pz - seg.z1) * dz) / len2;
  t = Math.max(0, Math.min(1, t));
  const qx = seg.x1 + t * dx;
  const qz = seg.z1 + t * dz;
  return Math.hypot(px - qx, pz - qz);
}

function nearDoorOpening(doors: Door[], x: number, z: number): boolean {
  for (const door of doors) {
    if (door.axis === 'NS') {
      if (Math.abs(z - door.z) < 0.45 && Math.abs(x - door.x) < door.width / 2 + 0.05) return true;
    } else if (Math.abs(x - door.x) < 0.45 && Math.abs(z - door.z) < door.width / 2 + 0.05) {
      return true;
    }
  }
  return false;
}

export function resolveCollisions(
  x: number,
  z: number,
  collisions: CollisionSegment[],
  doors: Door[]
): { x: number; z: number } {
  if (nearDoorOpening(doors, x, z)) return { x, z };
  let nx = x;
  let nz = z;
  for (let pass = 0; pass < 3; pass++) {
    // Le test de baie ne dépend pas du segment : on le fait une fois par passe
    // au lieu d'une fois par segment. Avec les 353 vitrines (4 arêtes chacune)
    // cela retire ~350 000 tests de porte par image.
    if (nearDoorOpening(doors, nx, nz)) break;
    for (const seg of collisions) {
      const d = distPointSeg(nx, nz, seg);
      if (d >= RADIUS) continue;
      const dx = seg.x2 - seg.x1;
      const dz = seg.z2 - seg.z1;
      const len = Math.hypot(dx, dz) || 1;
      // normale approximative dans le plan XZ
      let px = -dz / len;
      let pz = dx / len;
      // orienter la normale hors du segment
      const midX = (seg.x1 + seg.x2) / 2;
      const midZ = (seg.z1 + seg.z2) / 2;
      if ((nx - midX) * px + (nz - midZ) * pz < 0) {
        px = -px;
        pz = -pz;
      }
      const push = RADIUS - d + 0.001;
      nx += px * push;
      nz += pz * push;
    }
  }
  return { x: nx, z: nz };
}

export type KeyMap = Record<string, boolean>;

export function bindKeyboard(keys: KeyMap): () => void {
  const down = (e: KeyboardEvent) => {
    const code = e.code || '';
    if (code) keys[code] = true;
    // Repli si code vide (certains Input.dispatchKeyEvent)
    if (!code && e.key === 'ArrowUp') keys.ArrowUp = true;
    if (!code && (e.key === 'z' || e.key === 'Z')) keys.KeyZ = true;
    if (!code && (e.key === 'w' || e.key === 'W')) keys.KeyW = true;
    if (
      code.startsWith('Arrow') ||
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD' ||
      code === 'KeyZ' ||
      code === 'KeyQ'
    ) {
      e.preventDefault();
    }
  };
  const up = (e: KeyboardEvent) => {
    const code = e.code || '';
    if (code) keys[code] = false;
    if (!code && e.key === 'ArrowUp') keys.ArrowUp = false;
    if (!code && (e.key === 'z' || e.key === 'Z')) keys.KeyZ = false;
    if (!code && (e.key === 'w' || e.key === 'W')) keys.KeyW = false;
  };
  window.addEventListener('keydown', down, true);
  window.addEventListener('keyup', up, true);
  document.addEventListener('keydown', down, true);
  document.addEventListener('keyup', up, true);
  return () => {
    window.removeEventListener('keydown', down, true);
    window.removeEventListener('keyup', up, true);
    document.removeEventListener('keydown', down, true);
    document.removeEventListener('keyup', up, true);
  };
}

export function integrateWalk(
  nav: NavState,
  keys: KeyMap,
  dt: number,
  rooms: Room[],
  doors: Door[],
  collisions: CollisionSegment[],
  onRoomChange?: (room: Room) => void
): void {
  const avant = keys.KeyW || keys.ArrowUp || keys.KeyZ ? 1 : 0;
  const arriere = keys.KeyS || keys.ArrowDown ? 1 : 0;
  const gauche = keys.KeyA || keys.ArrowLeft || keys.KeyQ ? 1 : 0;
  const droite = keys.KeyD || keys.ArrowRight ? 1 : 0;
  const f = avant - arriere;
  const s = droite - gauche;
  if (Math.abs(f) > 0.01 || Math.abs(s) > 0.01) {
    const speed = (keys.ShiftLeft || keys.ShiftRight ? 4.4 : 2.8) * dt;
    const nextX = nav.x + (-Math.sin(nav.yaw) * f + Math.cos(nav.yaw) * s) * speed;
    const nextZ = nav.z + (-Math.cos(nav.yaw) * f - Math.sin(nav.yaw) * s) * speed;
    const res = resolveCollisions(nextX, nextZ, collisions, doors);
    nav.x = res.x;
    nav.z = res.z;
  }
  nav.y += (EYE - nav.y) * Math.min(1, dt * 6);

  const room = findRoomAt(rooms, nav.x, nav.z);
  if (room && room.id !== nav.roomId) {
    nav.roomId = room.id;
    onRoomChange?.(room);
  }
}

/** Avance forcée pour tests (traverse une porte si possible). */
export function stepForward(
  nav: NavState,
  meters: number,
  rooms: Room[],
  doors: Door[],
  collisions: CollisionSegment[],
  onRoomChange?: (room: Room) => void
): void {
  const steps = Math.max(1, Math.ceil(Math.abs(meters) / 0.25));
  const step = meters / steps;
  for (let i = 0; i < steps; i++) {
    const nextX = nav.x + -Math.sin(nav.yaw) * step;
    const nextZ = nav.z + -Math.cos(nav.yaw) * step;
    const res = resolveCollisions(nextX, nextZ, collisions, doors);
    nav.x = res.x;
    nav.z = res.z;
    const room = findRoomAt(rooms, nav.x, nav.z);
    if (room && room.id !== nav.roomId) {
      nav.roomId = room.id;
      onRoomChange?.(room);
    }
  }
}

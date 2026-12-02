/**
 * Scène des volumes : placement par salle, cloisons autoportantes v95 et
 * cycle de vie des collisions dynamiques. Partagé par BAT-001 (architecture.ts)
 * et les bâtiments génériques (batiments/generic-bat.ts).
 */
import * as THREE from 'three';
import {
  CLOISON,
  estSalleVolume,
  MASQUE_LIFT,
  TABLETTE_DEBORD,
  TABLETTE_EPAISSEUR,
  TABLETTE_LARGEUR_MIN,
  type VolumePlacement
} from './volumes';
import { placeholderPartagee, type ArtworkCache } from './artwork-cache';
import type { CollisionSegment, Room } from './types';

export type MateriauxVolumes = {
  socle: THREE.Material;
  console: THREE.Material;
  tige: THREE.Material;
  verre: THREE.Material;
  cadreVitre: THREE.Material;
  ombre: THREE.Material;
  cloison: THREE.Material;
  plintheCloison: THREE.Material;
};

/**
 * Pose les volumes d'une salle : tablette de masque au mur, ou socle de statue
 * sous vitrine. Les images sont confiées au cache d'œuvres (chargement
 * paresseux) et orientées vers la caméra à chaque image par `volumesBillboard`.
 */
/** Boîte de collision d'une cloison centrée sur la salle (4 segments). */
export function boiteCollisionCloison(room: Room): CollisionSegment[] {
  const clW = CLOISON.w;
  const clD = CLOISON.d;
  return [
    { x1: room.xM - clW / 2, z1: room.zM - clD / 2, x2: room.xM + clW / 2, z2: room.zM - clD / 2 },
    { x1: room.xM + clW / 2, z1: room.zM - clD / 2, x2: room.xM + clW / 2, z2: room.zM + clD / 2 },
    { x1: room.xM + clW / 2, z1: room.zM + clD / 2, x2: room.xM - clW / 2, z2: room.zM + clD / 2 },
    { x1: room.xM - clW / 2, z1: room.zM + clD / 2, x2: room.xM - clW / 2, z2: room.zM - clD / 2 }
  ];
}

/**
 * Construit la cloison autoportante v95 d'une salle (plinthe, corps, chapeau,
 * ombre) — élément architectural léger, zéro texture d'œuvre. Sans collision.
 */
export function construireCloison(
  room: Room,
  mats: MateriauxVolumes,
  group: THREE.Group,
  volumeGroups?: THREE.Group[]
): THREE.Group {
  const clW = CLOISON.w;
  const clH = CLOISON.h;
  const clD = CLOISON.d;
  const grpC = new THREE.Group();
  grpC.position.set(room.xM, 0, room.zM);
  grpC.userData = { type: 'cloison-autoportante', roomId: room.id };
  volumeGroups?.push(grpC);

  const ombMat = new THREE.MeshBasicMaterial({
    map: (mats.ombre as THREE.MeshStandardMaterial).map ?? null,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    fog: false
  });
  ombMat.userData = { unique: true };
  const omb = new THREE.Mesh(new THREE.PlaneGeometry(clW + 0.7, clD + 0.7), ombMat);
  omb.rotation.x = -Math.PI / 2;
  omb.position.set(0, 0.007, 0);
  grpC.add(omb);

  const plinthe = new THREE.Mesh(new THREE.BoxGeometry(clW + 0.01, 0.11, clD + 0.01), mats.plintheCloison);
  plinthe.position.set(0, 0.055, 0);
  grpC.add(plinthe);

  const corps = new THREE.Mesh(new THREE.BoxGeometry(clW, clH - 0.11, clD), mats.cloison);
  corps.position.set(0, 0.11 + (clH - 0.11) * 0.5, 0);
  grpC.add(corps);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(clW + 0.02, 0.025, clD + 0.02), mats.plintheCloison);
  cap.position.set(0, clH + 0.012, 0);
  grpC.add(cap);

  group.add(grpC);
  return grpC;
}

/**
 * Gestionnaire des cloisons visibles à travers les portes (règle v95 : 1 à 2
 * sauts). Construit uniquement les cloisons (léger), jamais les volumes ni
 * leurs textures des salles voisines. `salleCourante` est exclue : sa cloison
 * est déjà construite par le chargeur de volumes, avec sa collision.
 */
export function creerGestionnaireCloisons(opts: {
  group: THREE.Group;
  roomsById: Record<string, Room>;
  mats: MateriauxVolumes;
}): { setCloisonsVisibles: (roomIds: string[], salleCourante: string) => void } {
  const { group, roomsById, mats } = opts;
  let groupes: THREE.Group[] = [];
  const setCloisonsVisibles = (roomIds: string[], salleCourante: string): void => {
    for (const g of groupes) {
      g.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = mesh.material as THREE.Material & { userData?: { unique?: boolean } };
        if (mat && !Array.isArray(mat) && mat.userData?.unique) mat.dispose();
      });
      group.remove(g);
    }
    groupes = [];
    for (const id of roomIds) {
      if (id === salleCourante) continue;
      const room = roomsById[id];
      if (!room || room.estCouloir) continue;
      if (!estSalleVolume({ id: room.id, categorie: room.categorie, ethnies: room.ethnies })) continue;
      groupes.push(construireCloison(room, mats, group));
    }
  };
  return { setCloisonsVisibles };
}

export function buildVolumesSalle(
  group: THREE.Group,
  room: Room,
  placements: VolumePlacement[],
  mats: MateriauxVolumes,
  artworks: ArtworkCache,
  collisions: CollisionSegment[],
  billboards: THREE.Mesh[],
  volumeGroups: THREE.Group[]
): void {
  // Cloison autoportante centrale v95 : construite dans TOUTE salle de volumes
  // (règle estSalleVolume), même sans aucun volume — fidèle à la v95.
  // La salle courante ajoute sa boîte de collision ; les salles visibles
  // seulement à travers une porte n'en ont pas (mur invisible derrière la porte).
  if (estSalleVolume(room)) {
    const grpC = construireCloison(room, mats, group, volumeGroups);
    collisions.push(...boiteCollisionCloison(room));
  }

  for (const v of placements) {
    const grp = new THREE.Group();
    grp.position.set(v.x, 0, v.z);
    volumeGroups.push(grp);
    grp.rotation.y = v.rotationY;
    grp.userData = {
      type: v.surMur || v.surCloison ? 'volume-masque' : v.mode === 'ilot' ? 'volume-ilot' : v.vitrine ? 'volume-vitrine' : 'volume-socle',
      roomId: room.id,
      oeuvreId: v.oeuvreId
    };

    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: placeholderPartagee(),
      transparent: true,
      alphaTest: 0.08,
      side: THREE.DoubleSide,
      fog: false
    });
    mat.userData = { unique: true };

    if (v.surMur || v.surCloison) {
      const tabW = Math.max(TABLETTE_LARGEUR_MIN, v.wObjM + TABLETTE_DEBORD);
      const tablette = new THREE.Mesh(
        new THREE.BoxGeometry(tabW, TABLETTE_EPAISSEUR, 0.22),
        mats.console
      );
      tablette.position.set(0, v.yBase, 0.11);
      grp.add(tablette);

      const tige = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.16, 0.015), mats.tige);
      tige.position.set(0, v.yBase + 0.09, 0.09);
      grp.add(tige);

      const ombMur = new THREE.Mesh(
        new THREE.PlaneGeometry(v.wObjM * 1.12, v.hObjM * 1.1),
        mats.ombre
      );
      ombMur.position.set(0.03, v.yBase + MASQUE_LIFT + v.hObjM * 0.46, 0.014);
      grp.add(ombMur);

      const img = new THREE.Mesh(new THREE.PlaneGeometry(v.wObjM, v.hObjM), mat);
      img.position.set(0, v.yBase + MASQUE_LIFT + v.hObjM * 0.5, 0.105);
      img.userData = { type: 'volume-image', oeuvreId: v.oeuvreId };
      grp.add(img);
      group.add(grp);
      artworks.register({ url: v.url, mat, position: grp.position, state: 'pending', room: v.roomId });
      continue;
    }

    // Socle : ombre de contact, plinthe noire, fût, ombre de plateau.
    const ombSol = new THREE.Mesh(
      new THREE.PlaneGeometry(v.socleW * 1.8, v.socleW * 1.8),
      mats.ombre
    );
    ombSol.rotation.x = -Math.PI / 2;
    ombSol.position.set(0, 0.008, 0);
    grp.add(ombSol);

    const plintheSocle = new THREE.Mesh(
      new THREE.BoxGeometry(v.socleW * 0.9, 0.05, v.socleW * 0.9),
      mats.tige
    );
    plintheSocle.position.set(0, 0.025, 0);
    grp.add(plintheSocle);

    if (v.mode === 'ilot') {
      const stepH = Math.max(0.08, (v.socleH - 0.05) / 2);
      const step1W = v.socleW * 1.5;
      const step2W = v.socleW * 1.1;
      const step1 = new THREE.Mesh(
        new THREE.BoxGeometry(step1W, stepH, step1W),
        mats.socle
      );
      step1.position.set(0, 0.05 + stepH * 0.5, 0);
      grp.add(step1);
      const step2 = new THREE.Mesh(
        new THREE.BoxGeometry(step2W, stepH, step2W),
        mats.socle
      );
      step2.position.set(0, 0.05 + stepH * 1.5, 0);
      grp.add(step2);
      const hs = step1W * 0.5 + 0.04;
      collisions.push(
        { x1: v.x - hs, z1: v.z - hs, x2: v.x + hs, z2: v.z - hs },
        { x1: v.x + hs, z1: v.z - hs, x2: v.x + hs, z2: v.z + hs },
        { x1: v.x + hs, z1: v.z + hs, x2: v.x - hs, z2: v.z + hs },
        { x1: v.x - hs, z1: v.z + hs, x2: v.x - hs, z2: v.z - hs }
      );
    } else {
      const fust = new THREE.Mesh(
        new THREE.BoxGeometry(v.socleW, v.socleH - 0.05, v.socleW),
        mats.socle
      );
      fust.position.set(0, 0.05 + (v.socleH - 0.05) * 0.5, 0);
      grp.add(fust);
    }

    const cote = Math.min(v.socleW * 0.88, v.wObjM * 1.1);
    const ombTop = new THREE.Mesh(new THREE.PlaneGeometry(cote, cote), mats.ombre);
    ombTop.rotation.x = -Math.PI / 2;
    ombTop.position.set(0, v.topY + 0.004, 0);
    grp.add(ombTop);

    const img = new THREE.Mesh(new THREE.PlaneGeometry(v.wObjM, v.hObjM), mat);
    img.position.set(0, v.topY + v.hObjM * 0.5, 0);
    img.userData = { type: 'volume-image', oeuvreId: v.oeuvreId };
    grp.add(img);
    billboards.push(img);

    if (v.vitrine) {
      const vitH = Math.max(0.58, v.hObjM + 0.22);
      const vitW = v.socleW + 0.02;
      const cloche = new THREE.Mesh(new THREE.BoxGeometry(vitW, vitH, vitW), mats.verre);
      cloche.position.set(0, v.topY + vitH * 0.5, 0);
      grp.add(cloche);
      const hw = vitW * 0.5;
      for (const [ax, az] of [
        [-hw, -hw],
        [hw, -hw],
        [-hw, hw],
        [hw, hw]
      ]) {
        const arete = new THREE.Mesh(new THREE.BoxGeometry(0.012, vitH, 0.012), mats.cadreVitre);
        arete.position.set(ax, v.topY + vitH * 0.5, az);
        grp.add(arete);
      }
      const hS = v.socleW * 0.5 + 0.04;
      collisions.push(
        { x1: v.x - hS, z1: v.z - hS, x2: v.x + hS, z2: v.z - hS },
        { x1: v.x + hS, z1: v.z - hS, x2: v.x + hS, z2: v.z + hS },
        { x1: v.x + hS, z1: v.z + hS, x2: v.x - hS, z2: v.z + hS },
        { x1: v.x - hS, z1: v.z + hS, x2: v.x - hS, z2: v.z - hS }
      );
    }

    group.add(grp);
    artworks.register({ url: v.url, mat, position: grp.position, state: 'pending', room: v.roomId });
  }
}

/**
 * Fabrique le chargeur de volumes d'un bâtiment : une seule salle chargée à la
 * fois, cloison v95 dans chaque salle éligible (même sans volume), et retrait
 * propre des collisions dynamiques au déchargement (jamais les permanentes).
 */
export function creerChargeurVolumesSalle(opts: {
  group: THREE.Group;
  roomsById: Record<string, Room>;
  volumesParSalle: Map<string, VolumePlacement[]>;
  mats: MateriauxVolumes;
  cache: ArtworkCache;
  collisions: CollisionSegment[];
  billboards: THREE.Mesh[];
  volumeGroups: THREE.Group[];
}): { chargerVolumesSalle: (roomId: string) => void; aDesVolumes: (roomId: string) => boolean } {
  let volumeGroup: THREE.Group | null = null;
  let salleChargee: string | null = null;
  let collisionsSalle = 0;
  const { group, roomsById, volumesParSalle, mats, cache, collisions, billboards, volumeGroups } = opts;
  const aDesVolumes = (roomId: string) =>
    (volumesParSalle.get(roomId) || []).length > 0 ||
    estSalleVolume(roomsById[roomId] ? { id: roomId, categorie: roomsById[roomId].categorie, ethnies: roomsById[roomId].ethnies } : { id: roomId });
  const chargerVolumesSalle = (roomId: string): void => {
    if (volumeGroup) {
      volumeGroup.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = mesh.material as THREE.Material & { userData?: { unique?: boolean } };
        if (mat && !Array.isArray(mat) && mat.userData?.unique) mat.dispose();
      });
      group.remove(volumeGroup);
      volumeGroup = null;
    }
    if (salleChargee !== null && collisionsSalle > 0) {
      collisions.length = Math.min(collisionsSalle, collisions.length);
    }
    salleChargee = null;
    collisionsSalle = 0;
    volumeGroups.length = 0;
    billboards.length = 0;
    const room = roomsById[roomId];
    if (!room) return;
    collisionsSalle = collisions.length;
    salleChargee = roomId;
    const vols = volumesParSalle.get(roomId) || [];
    volumeGroup = new THREE.Group();
    buildVolumesSalle(volumeGroup, room, vols, mats, cache, collisions, billboards, volumeGroups);
    group.add(volumeGroup);
  };
  return { chargerVolumesSalle, aDesVolumes };
}

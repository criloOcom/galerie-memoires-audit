/**
 * BAT-001 Grand Musée en Croix — géométrie fidèle jalon 1.
 * 42 salles JSON + couloirs NS/EO, portes à impostes, tapis, rubans J/V/R.
 */
import * as THREE from 'three';
import { buildCeilingLighting } from './lighting';
import { chargerBatJson } from './snapshot';
import {
  textureAlleeCouloirCroix,
  textureAoMur,
  textureAoPerimetre,
  textureCuirCapitonne,
  textureEnduitMur,
  textureOmbreContactBanquette,
  textureOmbreVolume,
  textureParquetClair,
  texturePlafondClair,
  textureRebondSolMur,
  textureRubanGuidageSol
} from './materials';
import {
  buildKakemonos,
  creerFrontonPorte,
  creerPlaqueAngleSalle,
  poserPlansVousEtesIci
} from './signage';
import type { BuiltWorld, CollisionSegment, Door, Room, SalleDetails } from './types';
import { ArtworkCache, normaliserRecadrage, placeholderPartagee } from './artwork-cache';
import {
  accrochageDansBaie,
  ajouterCadrePorte,
  buildRoomWalls,
  decouperMur,
  fusionnerOuvertures
} from './walls';
import {
  MASQUE_LIFT,
  TABLETTE_DEBORD,
  TABLETTE_EPAISSEUR,
  TABLETTE_LARGEUR_MIN,
  CLOISON,
  CLOISON_FACE,
  estSalleVolume,
  placerVolumes,
  sallesAvecCloison,
  type VolumeJson,
  type VolumePlacement
} from './volumes';
import {
  ROUTES,
  clePorte,
  partage,
  preparerPortes,
  tracerCircuits,
  validerEtDedupliquerPortes,
  type RoomOpenings
} from './circuits';

const W_C = 4.4;
const H = 3.3;
const DOOR_W = 2.35;
const DOOR_H = 2.5;
const HEX_JAUNE = '#D4A84F';

const X = { W3: -32.8, W2: -20.6, W1: -8.4, C: 0, E1: 8.4, E2: 20.6, E3: 32.8 };
const Z = {
  R0: 0,
  R1: -10.2,
  R2: -20.4,
  R3: -30.6,
  R4: -40.8,
  R5: -51.0,
  REO: -58.4,
  R6: -65.8,
  R7: -76.0,
  R8: -86.2,
  R9: -96.4,
  R10: -106.6
};

type PieceJson = {
  id: string;
  nom: string;
  largeur: number;
  profondeur: number;
  hauteur: number;
  posX?: number;
  posZ?: number;
  solHex?: string;
  plintheHex?: string;
  enduitScenographique?: string;
  ordre?: number;
  verriere?: boolean;
  entree?: boolean;
  categorie?: string;
  ethnies?: string;
};

type AccJson = {
  id: string;
  mur: string;
  oeuvre: string;
  x: number;
  y: number;
  largeur: number;
  hauteur: number;
  actif?: boolean;
  cadre?: string;
};

type MurJson = {
  id: string;
  pieceId: string;
  orientation: string;
  largeur: number;
  hauteur: number;
  cimaise?: number;
  nom?: string;
  enduit?: string;
  actif?: boolean;
};

type JonctionJson = {
  id: string;
  murA: string;
  murB: string;
  largeur: number;
  hauteur: number;
  libelle?: string;
  type?: string;
};

function finalize(room: Omit<Room, 'minX' | 'maxX' | 'minZ' | 'maxZ'>): Room {
  return {
    ...room,
    minX: room.xM - room.wM / 2,
    maxX: room.xM + room.wM / 2,
    minZ: room.zM - room.dM / 2,
    maxZ: room.zM + room.dM / 2
  };
}

const SLOTS: Record<string, { x: number; z: number }> = {
  'SAL-001': { x: X.C, z: Z.R0 },
  'SAL-002': { x: X.E1, z: Z.R1 },
  'SAL-003': { x: X.E2, z: Z.R1 },
  'SAL-004': { x: X.E2, z: Z.R2 },
  'SAL-005': { x: X.E2, z: Z.R3 },
  'SAL-006': { x: X.E1, z: Z.R2 },
  'SAL-007': { x: X.E1, z: Z.R3 },
  'SAL-008': { x: X.W1, z: Z.R1 },
  'SAL-009': { x: X.W2, z: Z.R1 },
  'SAL-010': { x: X.W2, z: Z.R2 },
  'SAL-011': { x: X.W1, z: Z.R2 },
  'SAL-012': { x: X.E1, z: Z.R4 },
  'SAL-013': { x: X.W1, z: Z.R3 },
  'SAL-014': { x: X.W2, z: Z.R3 },
  'SAL-015': { x: X.E1, z: Z.R5 },
  'SAL-016': { x: X.E2, z: Z.R5 },
  'SAL-017': { x: X.E3, z: Z.R5 },
  'SAL-018': { x: X.W2, z: Z.R4 },
  'SAL-019': { x: X.W1, z: Z.R4 },
  'SAL-020': { x: X.E2, z: Z.R4 },
  'SAL-021': { x: X.W3, z: Z.R5 },
  'SAL-022': { x: X.W2, z: Z.R5 },
  'SAL-023': { x: X.W1, z: Z.R5 },
  'SAL-024': { x: X.E3, z: Z.R6 },
  'SAL-025': { x: X.W2, z: Z.R6 },
  'SAL-026': { x: X.W1, z: Z.R6 },
  'SAL-027': { x: X.E1, z: Z.R6 },
  'SAL-028': { x: X.E2, z: Z.R6 },
  'SAL-029': { x: X.W2, z: Z.R7 },
  'SAL-030': { x: X.W1, z: Z.R7 },
  'SAL-031': { x: X.E1, z: Z.R7 },
  'SAL-032': { x: X.E2, z: Z.R7 },
  'SAL-033': { x: X.W2, z: Z.R8 },
  'SAL-034': { x: X.W1, z: Z.R8 },
  'SAL-035': { x: X.E1, z: Z.R8 },
  'SAL-036': { x: X.E2, z: Z.R8 },
  'SAL-037': { x: X.E2, z: Z.R9 },
  'SAL-038': { x: X.E1, z: Z.R9 },
  'SAL-039': { x: X.W1, z: Z.R9 },
  'SAL-040': { x: X.W2, z: Z.R9 },
  'SAL-041': { x: X.W3, z: Z.R6 },
  'SAL-042': { x: X.C, z: Z.R10 }
};

/** Travées NS : COU-NS-0 (entrée) puis 1…8 pour profondeur continue sans trou. */
const COU_NS_SPECS: Array<{ id: string; nom: string; z: number }> = [
  { id: 'COU-NS-0', nom: 'Grand Couloir Nord-Sud · Entrée des Ailes', z: Z.R1 },
  { id: 'COU-NS-1', nom: 'Grand Couloir Nord-Sud · Galeries II', z: Z.R2 },
  { id: 'COU-NS-2', nom: 'Grand Couloir Nord-Sud · Papier & Huiles', z: Z.R3 },
  { id: 'COU-NS-3', nom: 'Grand Couloir Nord-Sud · Portrait', z: Z.R4 },
  { id: 'COU-NS-4', nom: 'Grand Couloir Nord-Sud · Avant croisée', z: Z.R5 },
  { id: 'COU-NS-5', nom: 'Grand Couloir Nord-Sud · Après croisée', z: Z.R6 },
  { id: 'COU-NS-6', nom: 'Grand Couloir Nord-Sud · Travée 7', z: Z.R7 },
  { id: 'COU-NS-7', nom: 'Grand Couloir Nord-Sud · Travée 8', z: Z.R8 },
  { id: 'COU-NS-8', nom: 'Grand Couloir Nord-Sud · Fond', z: Z.R9 }
];

function cm(v: number | undefined, fallback: number): number {
  return (Number(v) || fallback) / 100;
}

function buildBanquettes(group: THREE.Group, room: Room): void {
  if (room.estCouloir || room.wM < 7.5 || room.dM < 6.5) return;
  const positions =
    room.id === 'SAL-001'
      ? [
          { x: room.xM - 2.35, z: room.zM + 2.15 },
          { x: room.xM + 2.35, z: room.zM + 2.15 }
        ]
      : [{ x: room.xM, z: room.zM }];
  const texOmbre = textureOmbreContactBanquette();
  const texCuir = textureCuirCapitonne('cognac');
  const matBois = new THREE.MeshStandardMaterial({ color: 0x2b2119, roughness: 0.48, metalness: 0.18 });
  const matCuir = new THREE.MeshStandardMaterial({ map: texCuir, roughness: 0.62, metalness: 0.06 });

  for (const pos of positions) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0, pos.z);
    const ombre = new THREE.Mesh(
      new THREE.PlaneGeometry(2.56, 1.44),
      new THREE.MeshBasicMaterial({ map: texOmbre, transparent: true, depthWrite: false, fog: false })
    );
    ombre.rotation.x = -Math.PI / 2;
    ombre.position.y = 0.005;
    grp.add(ombre);
    const socle = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.18, 0.72), matBois);
    socle.position.y = 0.09;
    grp.add(socle);
    const assise = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.28, 0.84), matCuir);
    assise.position.y = 0.32;
    grp.add(assise);
    grp.userData = { type: 'banquette', roomId: room.id };
    group.add(grp);
  }
}

function placeholderOeuvreTexture(titre: string, seed: string): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d')!;
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  const hues = [28, 195, 145, 12, 220, 45];
  const hue = hues[h % hues.length];
  const grd = g.createLinearGradient(0, 0, 512, 512);
  grd.addColorStop(0, `hsl(${hue} 42% 42%)`);
  grd.addColorStop(1, `hsl(${(hue + 40) % 360} 38% 28%)`);
  g.fillStyle = grd;
  g.fillRect(0, 0, 512, 512);
  g.fillStyle = 'rgba(255,255,255,0.12)';
  g.fillRect(40, 40, 432, 432);
  g.fillStyle = '#FAF6ED';
  g.font = 'bold 28px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText((titre || 'Œuvre').slice(0, 28), 256, 256, 400);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

type MateriauxVolumes = {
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
function buildVolumesSalle(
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
  if (estSalleVolume(room)) {
    const clW = CLOISON.w;
    const clH = CLOISON.h;
    const clD = CLOISON.d;
    const grpC = new THREE.Group();
    grpC.position.set(room.xM, 0, room.zM);
    grpC.userData = { type: 'cloison-autoportante', roomId: room.id };
    volumeGroups.push(grpC);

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
    collisions.push(
      { x1: room.xM - clW / 2, z1: room.zM - clD / 2, x2: room.xM + clW / 2, z2: room.zM - clD / 2 },
      { x1: room.xM + clW / 2, z1: room.zM - clD / 2, x2: room.xM + clW / 2, z2: room.zM + clD / 2 },
      { x1: room.xM + clW / 2, z1: room.zM + clD / 2, x2: room.xM - clW / 2, z2: room.zM + clD / 2 },
      { x1: room.xM - clW / 2, z1: room.zM + clD / 2, x2: room.xM - clW / 2, z2: room.zM - clD / 2 }
    );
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

type OeuvreCadre = {
  id: string;
  titre?: string;
  photo?: string;
  recadrage?: unknown;
  artiste?: string;
  type?: string;
  annee?: string;
};

function makeFrame(
  work: OeuvreCadre,
  w: number,
  h: number,
  artworks: ArtworkCache,
  volumes: Set<string>,
  roomId?: string,
  cadreMat?: THREE.Material
): THREE.Group {
  const grp = new THREE.Group();
  const cadre = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.05),
    cadreMat ||
      new THREE.MeshStandardMaterial({ color: 0x2b2118, roughness: 0.55, metalness: 0.12 })
  );
  grp.add(cadre);
  let url: string | null = null;
  if (volumes.has(String(work.id))) url = `/images/volumes/${work.id}.webp`;
  else if (work.photo && work.photo.startsWith('/')) url = work.photo;
  else if (work.photo && /^https?:/i.test(work.photo)) url = work.photo;
  // P0 #61 : placeholder UNIQUE partagé + chargement paresseux via LRU
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    map: placeholderPartagee(),
    fog: false
  });
  const img = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  img.position.z = 0.03;
  img.userData = {
    type: 'tableau',
    work: { ...work, url, largeurCm: Math.round(w * 100), hauteurCm: Math.round(h * 100) }
  };
  grp.add(img);
  if (url) {
    artworks.register({
      url,
      mat,
      position: grp.position,
      state: 'pending',
      room: roomId,
      crop: normaliserRecadrage(work.recadrage)
    });
  }
  return grp;
}

export async function buildBatWorld(batId: string = 'BAT-001'): Promise<BuiltWorld> {
  if (batId === 'BAT-002' || batId === 'BAT-003' || batId === 'BAT-004') {
    const { buildGenericBatWorld } = await import('./batiments/generic-bat');
    return buildGenericBatWorld(batId);
  }
  return buildBat001World();
}

export async function buildBat001World(): Promise<BuiltWorld> {
  const [bat, boot, volumesIdx] = await Promise.all([
    chargerBatJson('BAT-001'),
    fetch('/visite-data/bootstrap.json').then((r) => r.json()),
    fetch('/visite-data/volumes-index.json')
      .then((r) => r.json())
      .catch(() => ({ ids: [] }))
  ]);

  const worksById: Record<string, OeuvreCadre> = {};
  for (const w of boot.oeuvres || []) worksById[String(w.id)] = w;
  const volumes = new Set((volumesIdx.ids || []).map(String));
  const texLoader = new THREE.TextureLoader();
  const mobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 720px)').matches;
  const artworks = new ArtworkCache(texLoader, {
    cap: 120,
    maxBytes: mobile ? 48 * 1024 * 1024 : 140 * 1024 * 1024,
    loadDistance: 22,
    evictDistance: 32
  });
  // Les volumes sont petits (160 × 280) et nombreux (817) : cache dédié, plus large.
  const volumeCache = new ArtworkCache(texLoader, {
    cap: 260,
    maxBytes: mobile ? 24 * 1024 * 1024 : 64 * 1024 * 1024,
    loadDistance: 18,
    evictDistance: 24
  });

  const group = new THREE.Group();
  group.name = 'BAT-001';
  const collisions: CollisionSegment[] = [];
  const doors: Door[] = [];
  const rooms: Room[] = [];
  const roomsById: Record<string, Room> = {};

  // 42 salles depuis JSON + slots croix
  for (const p of (bat.pieces || []) as PieceJson[]) {
    const slot = SLOTS[p.id];
    const xM = slot ? slot.x : cm(p.posX, 0);
    const zM = slot ? slot.z : cm(p.posZ, 0);
    const room = finalize({
      id: p.id,
      nom: p.nom,
      xM,
      zM,
      wM: cm(p.largeur, 1200),
      dM: cm(p.profondeur, 1000),
      hM: cm(p.hauteur, 330) || H,
      estCouloir: false,
      verriere: !!p.verriere,
      categorie: p.categorie,
      ethnies: p.ethnies
    });
    rooms.push(room);
    roomsById[room.id] = room;
  }

  // Couloirs NS continus (jonctions exactes : chaque travée abutte la suivante)
  const couNs: Room[] = COU_NS_SPECS.map((spec) => {
    const room = finalize({
      id: spec.id,
      nom: spec.nom,
      xM: X.C,
      zM: spec.z,
      wM: W_C,
      dM: 10.2,
      hM: H,
      estCouloir: true,
      corridorAxe: 'NS'
    });
    rooms.push(room);
    roomsById[room.id] = room;
    return room;
  });

  const croisee = finalize({
    id: 'COU-CROISEE',
    nom: 'Croisée des Couloirs',
    xM: X.C,
    zM: Z.REO,
    wM: W_C,
    dM: W_C,
    hM: H,
    estCouloir: true,
    corridorAxe: 'CROISEE'
  });
  rooms.push(croisee);
  roomsById[croisee.id] = croisee;

  for (const spec of [
    { id: 'COU-EO-W', nom: 'Couloir Est-Ouest · Ouest I', x: X.W1, wM: 12 },
    { id: 'COU-EO-W2', nom: 'Couloir Est-Ouest · Ouest II', x: X.W2, wM: 12 },
    { id: 'COU-EO-W3', nom: 'Couloir Est-Ouest · Ouest III', x: X.W3, wM: 12 },
    { id: 'COU-EO-E', nom: 'Couloir Est-Ouest · Est I', x: X.E1, wM: 12 },
    { id: 'COU-EO-E2', nom: 'Couloir Est-Ouest · Est II', x: X.E2, wM: 12 },
    { id: 'COU-EO-E3', nom: 'Couloir Est-Ouest · Est III', x: X.E3, wM: 12 }
  ]) {
    const room = finalize({
      id: spec.id,
      nom: spec.nom,
      xM: spec.x,
      zM: Z.REO,
      wM: spec.wM,
      dM: W_C,
      hM: H,
      estCouloir: true,
      corridorAxe: 'EO'
    });
    rooms.push(room);
    roomsById[room.id] = room;
  }

  // Galeries de liaison adjacentes (estCouloir: true → les 42 salles restent inchangées)
  for (const spec of [
    {
      id: 'COU-HALL-E',
      nom: 'Galerie d’Accès Est · Peintures à l’Huile',
      xM: 16.4,
      zM: -2.8,
      wM: 20.4,
      dM: W_C,
      corridorAxe: 'EO' as const
    },
    {
      id: 'COU-W-21',
      nom: 'Passage Ouest · Arts Premiers',
      xM: -29.8,
      zM: -43.3,
      wM: 6.0,
      dM: 5.0,
      corridorAxe: 'NS' as const
    },
    {
      id: 'COU-E-17',
      nom: 'Passage Est · Atelier II',
      xM: 29.8,
      zM: -43.3,
      wM: 6.0,
      dM: 5.0,
      corridorAxe: 'NS' as const
    }
  ]) {
    const room = finalize({
      id: spec.id,
      nom: spec.nom,
      xM: spec.xM,
      zM: spec.zM,
      wM: spec.wM,
      dM: spec.dM,
      hM: H,
      estCouloir: true,
      corridorAxe: spec.corridorAxe
    });
    rooms.push(room);
    roomsById[room.id] = room;
  }

  // Portes : hall → COU-NS-0 uniquement en NS monumental.
  // Pas de portes/portiques entre travées NS : baies pleine largeur (couloir continu).
  doors.push({
    id: 'D-HALL-NS0',
    a: 'SAL-001',
    b: 'COU-NS-0',
    x: 0,
    z: roomsById['SAL-001'].minZ,
    width: 2.9,
    axis: 'NS'
  });
  // Jonctions NS pleine largeur (W_C) — zéro montant central, zéro portique
  // Note : entre COU-NS-4 et COU-NS-5 se trouve COU-CROISEE (jonctions J-NS4-CRX et J-CRX-NS5).
  for (let i = 0; i < couNs.length - 1; i++) {
    const a = couNs[i];
    const b = couNs[i + 1];
    if (a.id === 'COU-NS-4' && b.id === 'COU-NS-5') continue;
    doors.push({
      id: `J-${a.id}-${b.id}`,
      a: a.id,
      b: b.id,
      x: 0,
      z: a.minZ,
      width: W_C - 0.04,
      axis: 'NS'
    });
  }
  const nsAvant = roomsById['COU-NS-4'];
  const nsApres = roomsById['COU-NS-5'];
  doors.push(
    {
      id: 'J-NS4-CRX',
      a: 'COU-NS-4',
      b: 'COU-CROISEE',
      x: 0,
      z: nsAvant.minZ,
      width: W_C - 0.04,
      axis: 'NS'
    },
    {
      id: 'J-CRX-NS5',
      a: 'COU-CROISEE',
      b: 'COU-NS-5',
      x: 0,
      z: nsApres.maxZ,
      width: W_C - 0.04,
      axis: 'NS'
    },
    {
      id: 'J-CRX-EOW',
      a: 'COU-CROISEE',
      b: 'COU-EO-W',
      x: croisee.minX,
      z: Z.REO,
      width: W_C - 0.04,
      axis: 'EO'
    },
    {
      id: 'J-EOW-EOW2',
      a: 'COU-EO-W',
      b: 'COU-EO-W2',
      x: (roomsById['COU-EO-W'].minX + roomsById['COU-EO-W2'].maxX) / 2,
      z: Z.REO,
      width: W_C - 0.04,
      axis: 'EO'
    },
    {
      id: 'J-EOW2-EOW3',
      a: 'COU-EO-W2',
      b: 'COU-EO-W3',
      x: (roomsById['COU-EO-W2'].minX + roomsById['COU-EO-W3'].maxX) / 2,
      z: Z.REO,
      width: W_C - 0.04,
      axis: 'EO'
    },
    {
      id: 'J-CRX-EOE',
      a: 'COU-CROISEE',
      b: 'COU-EO-E',
      x: croisee.maxX,
      z: Z.REO,
      width: W_C - 0.04,
      axis: 'EO'
    },
    {
      id: 'J-EOE-EOE2',
      a: 'COU-EO-E',
      b: 'COU-EO-E2',
      x: (roomsById['COU-EO-E'].maxX + roomsById['COU-EO-E2'].minX) / 2,
      z: Z.REO,
      width: W_C - 0.04,
      axis: 'EO'
    },
    {
      id: 'J-EOE2-EOE3',
      a: 'COU-EO-E2',
      b: 'COU-EO-E3',
      x: (roomsById['COU-EO-E2'].maxX + roomsById['COU-EO-E3'].minX) / 2,
      z: Z.REO,
      width: W_C - 0.04,
      axis: 'EO'
    }
  );

  // Portes latérales couloir → salles adjacentes uniquement (axe EO)
  // Liens non adjacents COU-NS-3 → SAL-020 et COU-NS-3 → SAL-018 supprimés (distance 12,4 m).
  const sideLinks: Array<{ cou: string; sal: string; side: 'E' | 'W' }> = [
    { cou: 'COU-NS-0', sal: 'SAL-002', side: 'E' },
    { cou: 'COU-NS-0', sal: 'SAL-008', side: 'W' },
    { cou: 'COU-NS-1', sal: 'SAL-006', side: 'E' },
    { cou: 'COU-NS-1', sal: 'SAL-011', side: 'W' },
    { cou: 'COU-NS-2', sal: 'SAL-007', side: 'E' },
    { cou: 'COU-NS-2', sal: 'SAL-013', side: 'W' },
    { cou: 'COU-NS-3', sal: 'SAL-012', side: 'E' },
    { cou: 'COU-NS-3', sal: 'SAL-019', side: 'W' },
    { cou: 'COU-NS-4', sal: 'SAL-015', side: 'E' },
    { cou: 'COU-NS-4', sal: 'SAL-023', side: 'W' },
    { cou: 'COU-NS-5', sal: 'SAL-027', side: 'E' },
    { cou: 'COU-NS-5', sal: 'SAL-026', side: 'W' },
    { cou: 'COU-NS-6', sal: 'SAL-031', side: 'E' },
    { cou: 'COU-NS-6', sal: 'SAL-030', side: 'W' },
    { cou: 'COU-NS-7', sal: 'SAL-035', side: 'E' },
    { cou: 'COU-NS-7', sal: 'SAL-034', side: 'W' },
    { cou: 'COU-NS-8', sal: 'SAL-038', side: 'E' },
    { cou: 'COU-NS-8', sal: 'SAL-039', side: 'W' }
  ];
  for (const link of sideLinks) {
    const cou = roomsById[link.cou];
    const sal = roomsById[link.sal];
    if (!cou || !sal) continue;
    doors.push({
      id: `D-${link.cou}-${link.sal}`,
      a: link.cou,
      b: link.sal,
      x: link.side === 'E' ? cou.maxX : cou.minX,
      z: cou.zM,
      width: DOOR_W,
      axis: 'EO'
    });
  }
  doors.push({
    id: 'D-NS8-S042',
    a: 'COU-NS-8',
    b: 'SAL-042',
    x: 0,
    z: roomsById['COU-NS-8'].minZ,
    width: 2.8,
    axis: 'NS'
  });

  // Jonctions adjacentes issues de BAT-001.json (salles inter-connectées réelles)
  const murPieceById = new Map<string, string>();
  for (const m of (bat.murs || []) as MurJson[]) murPieceById.set(m.id, m.pieceId);
  const existingKeys = new Set(doors.map((d) => clePorte(d.a, d.b)));
  for (const j of (bat.jonctions || []) as JonctionJson[]) {
    const idA = murPieceById.get(j.murA);
    const idB = murPieceById.get(j.murB);
    if (!idA || !idB || idA === idB) continue;
    const k = clePorte(idA, idB);
    if (existingKeys.has(k)) continue;
    const rA = roomsById[idA];
    const rB = roomsById[idB];
    if (!rA || !rB) continue;
    const p = partage(rA, rB);
    if (!p) continue;
    const w = Math.max(1.2, Math.min(cm(j.largeur, 220), p.overlap - 0.2));
    doors.push({ id: j.id, a: idA, b: idB, x: p.x, z: p.z, width: w, axis: p.axis });
    existingKeys.add(k);
  }

  // Portes des circuits : ajoutées avant la construction des murs pour percer les baies.
  preparerPortes(doors, roomsById, ROUTES);

  // Validation stricte d'adjacence réelle et déduplication (zéro porte fictive, zéro double cadre).
  const validDoors = validerEtDedupliquerPortes(doors, roomsById);
  doors.length = 0;
  doors.push(...validDoors);

  const texSol = textureParquetClair();
  const texMur = textureEnduitMur('#FBFAF7');
  const texPlafond = texturePlafondClair();
  const texAllee = textureAlleeCouloirCroix();
  const texRuban = textureRubanGuidageSol(HEX_JAUNE);

  const texAoMur = textureAoMur(false);
  const texAoSol = textureAoPerimetre(0.58);
  const texRebond = textureRebondSolMur();
  const matSol = new THREE.MeshStandardMaterial({
    map: texSol,
    aoMap: texAoSol,
    aoMapIntensity: 0.85,
    // Sol mat : plus de lame blanche par reflet du bandeau de plafond
    roughness: 0.64,
    metalness: 0.02
  });
  const matMur = new THREE.MeshStandardMaterial({
    map: texMur,
    // Crépi blanc : léger relief qui accroche la lumière, sans motif visible
    bumpMap: texMur,
    bumpScale: 0.035,
    aoMap: texAoMur,
    aoMapIntensity: 0.5,
    roughness: 0.9,
    metalness: 0
  });
  const matPlafond = new THREE.MeshStandardMaterial({ map: texPlafond, roughness: 0.95 });
  // Musée blanc : mur clair, plinthe graphite pour la profondeur (demande propriétaire)
  const matPlinthe = new THREE.MeshStandardMaterial({ color: 0x66625c, roughness: 0.8, metalness: 0.05 });
  const matCadre = new THREE.MeshStandardMaterial({ color: 0xe9e5dc, roughness: 0.6, metalness: 0.04 });
  const matAllee = new THREE.MeshStandardMaterial({ map: texAllee, roughness: 0.82, metalness: 0.04 });
  const matRebond = new THREE.MeshBasicMaterial({
    map: texRebond,
    transparent: true,
    depthWrite: false,
    fog: false
  });

  // Volumes 3D : socles, vitrines et tablettes de masques (portage v95).
  const texOmbreVolume = textureOmbreVolume();
  const matSocle = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.62, metalness: 0.04 });
  const matConsole = new THREE.MeshStandardMaterial({ color: 0xded6c8, roughness: 0.56, metalness: 0.06 });
  const matTige = new THREE.MeshStandardMaterial({ color: 0x262421, roughness: 0.35, metalness: 0.7 });
  const matVerre = new THREE.MeshStandardMaterial({
    color: 0xeaf2f5,
    transparent: true,
    opacity: 0.13,
    roughness: 0.12,
    metalness: 0.18,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const matCadreVitre = new THREE.MeshStandardMaterial({ color: 0x5c5348, roughness: 0.38, metalness: 0.65 });
  const matOmbreVolume = new THREE.MeshBasicMaterial({
    map: texOmbreVolume,
    transparent: true,
    depthWrite: false,
    fog: false
  });
  const matsVolumes: MateriauxVolumes = {
    socle: matSocle,
    console: matConsole,
    tige: matTige,
    verre: matVerre,
    cadreVitre: matCadreVitre,
    ombre: matOmbreVolume,
    cloison: new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.86, metalness: 0.02 }),
    plintheCloison: new THREE.MeshStandardMaterial({ color: 0x3b3630, roughness: 0.54, metalness: 0.14 })
  };
  const cadresMats = new Map<string, THREE.Material>();
  for (const c of (bat.cadres || []) as { id?: string; hex?: string }[]) {
    if (!c?.id) continue;
    cadresMats.set(
      String(c.id),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(String(c.hex || '#2b2118')),
        roughness: 0.55,
        metalness: 0.12
      })
    );
  }
  const cadreDefaut =
    cadresMats.get('ocre-galerie') ||
    new THREE.MeshStandardMaterial({ color: 0x2b2118, roughness: 0.55, metalness: 0.12 });
  const volumesPlaces = placerVolumes((bat.volumes || []) as VolumeJson[], roomsById);
  const volumesParSalle = new Map<string, VolumePlacement[]>();
  for (const v of volumesPlaces) {
    const l = volumesParSalle.get(v.roomId) || [];
    l.push(v);
    volumesParSalle.set(v.roomId, l);
  }
  const volumesBillboard: THREE.Mesh[] = [];
  const volumeGroups: THREE.Group[] = [];
  const cadresParSalle = new Map<string, THREE.Object3D[]>();
  let volumeGroup: THREE.Group | null = null;

  const openingsOf = (room: Room): RoomOpenings => {
    const opens: RoomOpenings = {};
    const tol = 0.35;
    for (const door of doors) {
      if (door.a !== room.id && door.b !== room.id) continue;
      const half = door.width / 2;
      // Position réelle de la porte le long du mur, pas le centre du mur.
      const u = door.axis === 'NS' ? door.x - room.xM : door.z - room.zM;
      // Jonctions couloir (largeur ≈ W_C) : baie pleine hauteur (doorH = wallH) → zéro portique
      const isJunction = door.width >= W_C - 0.2;
      const hOpen = isJunction ? room.hM : DOOR_H;
      if (door.axis === 'NS') {
        const orient =
          Math.abs(room.minZ - door.z) <= tol
            ? 'north'
            : Math.abs(room.maxZ - door.z) <= tol
              ? 'south'
              : null;
        if (!orient) continue;
        (opens[orient] ||= []).push({ start: u - half, end: u + half, doorH: hOpen });
      } else {
        const orient =
          Math.abs(room.minX - door.x) <= tol
            ? 'west'
            : Math.abs(room.maxX - door.x) <= tol
              ? 'east'
              : null;
        if (!orient) continue;
        (opens[orient] ||= []).push({ start: u - half, end: u + half, doorH: hOpen });
      }
    }
    (['north', 'south', 'east', 'west'] as const).forEach((o) => {
      if (opens[o] && opens[o]!.length > 1) {
        opens[o] = fusionnerOuvertures(opens[o]!);
      }
    });
    return opens;
  };
  const openingsByRoom: Record<string, RoomOpenings> = {};

  const mursByPiece = new Map<string, MurJson[]>();
  for (const m of (bat.murs || []) as MurJson[]) {
    const list = mursByPiece.get(m.pieceId) || [];
    list.push(m);
    mursByPiece.set(m.pieceId, list);
  }
  const accByMur = new Map<string, AccJson[]>();
  for (const a of (bat.accrochages || []) as AccJson[]) {
    const list = accByMur.get(a.mur) || [];
    list.push(a);
    accByMur.set(a.mur, list);
  }

  for (const room of rooms) {
    const floorGeo = new THREE.PlaneGeometry(room.wM, room.dM);
    floorGeo.setAttribute('uv2', floorGeo.attributes.uv.clone());
    const floor = new THREE.Mesh(floorGeo, matSol);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(room.xM, 0, room.zM);
    floor.userData = { type: 'sol', roomId: room.id };
    group.add(floor);

    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(room.wM, room.dM), matPlafond);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(room.xM, room.hM, room.zM);
    group.add(ceiling);

    const roomOpens = openingsOf(room);
    openingsByRoom[room.id] = roomOpens;
    buildRoomWalls(group, room, roomOpens, matMur, matPlinthe, collisions);
    // Rebond sol→mur (bande basse chaude) : une bande par segment de mur plein,
    // jamais d'un seul tenant à travers une baie. C'est la lumière au sol que
    // l'on voit entre deux salles ; elle doit s'arrêter au nu de l'ouverture.
    (['north', 'south', 'east', 'west'] as const).forEach((orient) => {
      const wallLen = orient === 'north' || orient === 'south' ? room.wM : room.dM;
      for (const p of decouperMur(wallLen, roomOpens[orient], room.hM)) {
        if (p.kind !== 'plein') continue;
        const largeur = p.u2 - p.u1;
        if (largeur <= 0.02) continue;
        const uMilieu = (p.u1 + p.u2) / 2;
        const reb = new THREE.Mesh(new THREE.PlaneGeometry(largeur, 0.55), matRebond);
        if (orient === 'north') {
          reb.position.set(room.xM + uMilieu, 0.28, room.minZ + 0.012);
        } else if (orient === 'south') {
          reb.position.set(room.xM + uMilieu, 0.28, room.maxZ - 0.012);
          reb.rotation.y = Math.PI;
        } else if (orient === 'east') {
          reb.position.set(room.maxX - 0.012, 0.28, room.zM + uMilieu);
          reb.rotation.y = -Math.PI / 2;
        } else {
          reb.position.set(room.minX + 0.012, 0.28, room.zM + uMilieu);
          reb.rotation.y = Math.PI / 2;
        }
        reb.userData = { type: 'rebond-sol-mur', roomId: room.id };
        group.add(reb);
      }
    });
    group.add(buildCeilingLighting(room));

    if (room.estCouloir) {
      const len = room.corridorAxe === 'EO' ? room.wM : room.dM;
      const allee = new THREE.Mesh(new THREE.PlaneGeometry(2.2, len + 0.05), matAllee);
      allee.rotation.x = -Math.PI / 2;
      if (room.corridorAxe === 'EO') allee.rotation.z = Math.PI / 2;
      allee.position.set(room.xM, 0.0025, room.zM);
      group.add(allee);
    }

    if (!room.estCouloir) {
      buildBanquettes(group, room);
      const num = Number(String(room.id).replace(/\D+/g, '')) || 1;
      creerPlaqueAngleSalle(group, room, num, roomOpens.north || []);
    }

    // Œuvres sur murs (données locales) — visibles par les baies
    const murs = mursByPiece.get(room.id) || [];
    for (const mur of murs) {
      const accs = accByMur.get(mur.id) || [];
      const orient = mur.orientation as 'north' | 'south' | 'east' | 'west';
      const wallLen = orient === 'north' || orient === 'south' ? room.wM : room.dM;
      for (const acc of accs.slice(0, 8)) {
        const work = worksById[String(acc.oeuvre)];
        if (!work) continue;
        const ww = Math.min(1.4, Math.max(0.35, cm(acc.largeur, 50)));
        const hh = Math.min(1.6, Math.max(0.35, cm(acc.hauteur, 60)));
        const local = cm(acc.x, wallLen * 50) + ww / 2 - wallLen / 2;
        // Une œuvre dont l'emprise mord sur une baie flotterait dans le vide :
        // on ne la place pas. L'accrochage reste au classeur, intact.
        if (accrochageDansBaie(local, ww, roomOpens[orient])) continue;
        const y = Math.min(room.hM - 0.4, Math.max(0.9, cm(acc.y || mur.cimaise, 155)));
        const frame = makeFrame(
          work,
          ww,
          hh,
          artworks,
          volumes,
          room.id,
          cadresMats.get(String(acc.cadre || '')) || cadreDefaut
        );
        const lst = cadresParSalle.get(room.id) || [];
        lst.push(frame);
        cadresParSalle.set(room.id, lst);
        if (orient === 'north') {
          frame.position.set(room.xM + local, y, room.minZ + 0.06);
        } else if (orient === 'south') {
          frame.position.set(room.xM + local, y, room.maxZ - 0.06);
          frame.rotation.y = Math.PI;
        } else if (orient === 'east') {
          frame.position.set(room.maxX - 0.06, y, room.zM + local);
          frame.rotation.y = -Math.PI / 2;
        } else {
          frame.position.set(room.minX + 0.06, y, room.zM + local);
          frame.rotation.y = Math.PI / 2;
        }
        group.add(frame);
      }
    }

  }

  // Tapis continu hall→couloir : un seul plan qui masque le trait d’AO au seuil
  const hall = roomsById['SAL-001'];
  const alleeHallLen = hall ? hall.dM * 0.55 + 3.6 : 9.6;
  const alleeHall = new THREE.Mesh(new THREE.PlaneGeometry(2.35, alleeHallLen), matAllee);
  alleeHall.rotation.x = -Math.PI / 2;
  alleeHall.position.set(0, 0.0045, hall ? hall.minZ + alleeHallLen * 0.5 - 1.6 : -1.2);
  group.add(alleeHall);

  // Circuits de visite : trois itinéraires v95 par les portes réelles (deux faces vérifiées).
  const circuits = tracerCircuits(group, doors, roomsById, openingsByRoom, ROUTES);

  // Cadres de porte : un seul tunnel par porte, posé une fois, à travers le mur.
  // Les baies pleine largeur (jonctions de couloir) n'ont pas de cadre.
  for (const door of doors) {
    if (door.width >= W_C - 0.2) continue;
    const ra = roomsById[door.a];
    const rb = roomsById[door.b];
    if (!ra || !rb) continue;
    ajouterCadrePorte(group, door, ra, rb, DOOR_H, matCadre);
  }

  // Fronton porte hall → couloir et repère architectural au fond du couloir (SAL-042)
  creerFrontonPorte(
    group,
    roomsById['SAL-001'],
    'north',
    0,
    DOOR_H,
    'Grand Couloir Nord-Sud · Entrée des Ailes'
  );
  if (roomsById['COU-NS-8']) {
    creerFrontonPorte(
      group,
      roomsById['COU-NS-8'],
      'north',
      0,
      DOOR_H,
      'Cabinet des Masques · Salle 42'
    );
  }

  // Inventaire technique : murs, cimaise, enduit et œuvres d'une salle.
  const salleDetails = (roomId: string): SalleDetails | null => {
    const room = roomsById[roomId];
    if (!room) return null;
    const murs = (mursByPiece.get(roomId) || []).map((mur) => {
      const accs = (accByMur.get(mur.id) || []).filter((a) => a.actif !== false);
      return {
        id: mur.id,
        nom: mur.nom || mur.id,
        orientation: mur.orientation,
        largeurCm: mur.largeur,
        hauteurCm: mur.hauteur,
        cimaiseCm: mur.cimaise || 0,
        enduit: mur.enduit || '',
        actif: mur.actif !== false,
        oeuvres: accs.map((a) => {
          const work = worksById[String(a.oeuvre)];
          return {
            id: String(a.oeuvre),
            titre: work?.titre || String(a.oeuvre),
            largeurCm: a.largeur,
            hauteurCm: a.hauteur,
            xCm: a.x,
            yCm: a.y
          };
        })
      };
    });
    return { id: room.id, nom: room.nom, wM: room.wM, dM: room.dM, hM: room.hM, murs };
  };

  // Portails v95 : la salle courante et celles qu'on voit à travers une ou
  // deux portes restent affichées ; le reste est masqué et ne charge rien.
  const setRoomsVisible = (roomId: string): Set<string> => {
    const visibles = new Set<string>([roomId]);
    let frontiere: string[] = [roomId];
    for (let saut = 0; saut < 2; saut++) {
      const suivante: string[] = [];
      for (const d of doors) {
        for (const [a, b] of [[d.a, d.b], [d.b, d.a]] as [string, string][]) {
          if (frontiere.includes(a) && !visibles.has(b)) {
            visibles.add(b);
            suivante.push(b);
          }
        }
      }
      frontiere = suivante;
      if (!frontiere.length) break;
    }
    for (const [id, cadres] of cadresParSalle) {
      const v = visibles.has(id);
      for (const c of cadres) c.visible = v;
    }
    return visibles;
  };

  // Chargement des volumes d'une seule salle à la fois : 817 objets d'un coup
  // saturaient la mémoire et le rendu. On libère la salle précédente, y compris
  // SES collisions (jamais les collisions architecturales permanentes).
  let salleChargee: string | null = null;
  let collisionsSalle: number = 0; // index de départ des collisions dynamiques courantes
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
    // Retire les collisions dynamiques de la salle précédente (cloison, vitrines, îlots).
    if (salleChargee !== null && collisionsSalle > 0) {
      collisions.length = Math.min(collisionsSalle, collisions.length);
    }
    salleChargee = null;
    collisionsSalle = 0;
    volumeGroups.length = 0;
    volumesBillboard.length = 0;
    const room = roomsById[roomId];
    if (!room) return;
    // La cloison v95 existe même sans volume : ne pas sortir tôt.
    collisionsSalle = collisions.length;
    salleChargee = roomId;
    const vols = volumesParSalle.get(roomId) || [];
    volumeGroup = new THREE.Group();
    buildVolumesSalle(
      volumeGroup,
      room,
      vols,
      matsVolumes,
      volumeCache,
      collisions,
      volumesBillboard,
      volumeGroups
    );
    group.add(volumeGroup);
  };

  buildKakemonos(group, roomsById);
  if (roomsById['SAL-001']) {
    poserPlansVousEtesIci(group, roomsById['SAL-001'], 'SALLE 1 — Hall d’entrée MÉMOIRES');
  }

  return {
    group,
    rooms,
    doors,
    collisions,
    textures: { sol: texSol, mur: texMur, plafond: texPlafond, allee: texAllee, ruban: texRuban },
    artworkCache: artworks,
    volumeCache,
    volumeGroups,
    chargerVolumesSalle,
    setRoomsVisible,
    salleDetails,
    volumesBillboard,
    circuitSegments: circuits.segments,
    circuitPastilles: circuits.pastilles
  };
}

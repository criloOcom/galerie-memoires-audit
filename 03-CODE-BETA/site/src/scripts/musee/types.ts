import type * as THREE from 'three';
import type { ArtworkCache } from './artwork-cache';
import type { PastilleTrace, SegmentTrace } from './circuits';

export type RoomId = string;

export type Room = {
  id: RoomId;
  nom: string;
  xM: number;
  zM: number;
  wM: number;
  dM: number;
  hM: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  estCouloir: boolean;
  corridorAxe?: 'NS' | 'EO' | 'CROISEE';
  verriere?: boolean;
  categorie?: string;
  ethnies?: string;
};

export type Door = {
  id: string;
  a: RoomId;
  b: RoomId;
  /** Centre monde de l’ouverture. */
  x: number;
  z: number;
  /** Largeur ouvrable (m). */
  width: number;
  /** Axe de passage : NS = traverse en Z, EO = traverse en X. */
  axis: 'NS' | 'EO';
};

export type OeuvreDetail = {
  id: string;
  titre: string;
  largeurCm: number;
  hauteurCm: number;
  xCm: number;
  yCm: number;
};

export type MurDetail = {
  id: string;
  nom: string;
  orientation: string;
  largeurCm: number;
  hauteurCm: number;
  cimaiseCm: number;
  enduit: string;
  actif: boolean;
  oeuvres: OeuvreDetail[];
};

export type SalleDetails = {
  id: string;
  nom: string;
  wM: number;
  dM: number;
  hM: number;
  murs: MurDetail[];
};

export type CollisionSegment = {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
};

export type MuseeApi = {
  getCameraPosition: () => { x: number; y: number; z: number };
  getRoomId: () => RoomId;
  /** Ouvre le cartel d'une œuvre par son identifiant, si elle est dans le bâtiment courant. */
  focusWork: (id: string) => boolean;
  /** No-op en jalon 1 — les tests doivent envoyer de vraies touches CDP. */
  stepForward: (meters?: number) => void;
  setPose: (pose: { x?: number; y?: number; z?: number; yaw?: number; pitch?: number }) => void;
  /** Avance la physique pendant que des touches sont enfoncées (tests). */
  pump: (dt: number, steps: number) => void;
  getPressedCodes: () => string[];
  hasTextures: () => { sol: boolean; mur: boolean; plafond: boolean };
  /** Comptage en lecture seule des objets de la scène, par `userData.type`. */
  getStats: () => Record<string, number>;
  /** Clair-Obscur : day=false allume le mode sombre lisible. */
  setDayMode: (day: boolean) => void;
  setFov: (fov: number) => void;
  getRoomBounds: () => {
    id: string;
    xM: number;
    zM: number;
    minZ: number;
    maxZ: number;
    dM: number;
    wM: number;
  } | null;
  dispose: () => void;
};

export type BootOptions = {
  stage: HTMLElement;
  onRoomChange?: (roomId: RoomId, nom: string) => void;
};

export type BuiltWorld = {
  group: THREE.Group;
  rooms: Room[];
  doors: Door[];
  collisions: CollisionSegment[];
  textures: {
    sol: THREE.Texture;
    mur: THREE.Texture;
    plafond: THREE.Texture;
    allee: THREE.Texture;
    ruban: THREE.Texture;
  };
  /** P0 #61 : cache LRU + chargement paresseux des textures d'œuvres. */
  artworkCache?: ArtworkCache;
  /** Cache dédié aux images de volumes (petites, nombreuses). */
  volumeCache?: ArtworkCache;
  /** Groupes de volumes, masqués au-delà de la distance de visibilité. */
  volumeGroups?: THREE.Group[];
  /** Construit les volumes d'une seule salle et libère la précédente. */
  chargerVolumesSalle?: (roomId: string) => void;
  /** Rend visibles la salle courante et celles vues à travers 2 portes. */
  setRoomsVisible?: (roomId: string) => Set<string>;
  /** Construit les cloisons v95 des salles visibles à travers les portes (sans leurs volumes). */
  setCloisonsVisibles?: (roomIds: string[], salleCourante: string) => void;
  /** Inventaire technique d'une salle (mode conservateur). */
  salleDetails?: (roomId: string) => SalleDetails | null;
  /** Images de volumes à orienter vers la caméra à chaque image. */
  volumesBillboard?: THREE.Mesh[];
  /** Tracés des circuits de visite (BAT-001). */
  circuitSegments?: SegmentTrace[];
  circuitPastilles?: PastilleTrace[];
};

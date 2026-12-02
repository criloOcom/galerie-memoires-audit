/**
 * Volumes 3D — socles, vitrines et masques muraux.
 *
 * Portage du placement de la pré-production Apps Script v95
 * (`Visite3D.html`, `construireVolumesSalle`, l. 2656-2829) sur les 817
 * volumes de `BAT-001.json`, qui n'étaient pas placés dans la bêta.
 *
 * Trois familles, telles que les décrit la donnée :
 *  - `vitrine` (353) : statue ou tabouret sur socle haut, sous cloche de verre,
 *    posé sur une trame de 1 m le long des murs (`posX`/`posZ`) ;
 *  - `console` (232) : masque sur tablette murale, à `uCm` le long d'un mur ;
 *  - `mur-masque` (232) : masque sur tablette murale, en cinq rangs serrés
 *    (SAL-042, pas de 50 cm).
 *
 * Écart assumé avec la v95 : elle fixait `yBase = 1,18` pour tous les masques.
 * La donnée porte `yBaseCm` (62 à 272 cm) et SAL-042 empile cinq rangs : à
 * 1,18 m les 232 masques se superposeraient. On lit donc `yBaseCm`, avec
 * 1,18 m en repli, et on borne le sommet sous le plafond.
 */
import type { Room } from './types';
import { pointMurVersMonde } from './walls';

export type VolumeJson = {
  id: string;
  oeuvreId: string;
  pieceId: string;
  type: string;
  mode: string;
  posX: number;
  posZ: number;
  uCm: number;
  murOrient: string;
  hauteurCm: number;
  yBaseCm?: number;
  titre?: string;
  artiste?: string;
  urlPng?: string;
};

export type VolumePlacement = {
  id: string;
  oeuvreId: string;
  roomId: string;
  kind: 'masque' | 'statue' | 'tabouret';
  mode: string;
  /** Position monde du groupe. */
  x: number;
  z: number;
  /** Rotation Y du groupe (masques muraux uniquement). */
  rotationY: number;
  /** Masque : bas de l'image. Statue : dessus du socle. */
  yBase: number;
  /** Statue : dessus du socle. Masque : identique à `yBase`. */
  topY: number;
  socleW: number;
  socleH: number;
  wObjM: number;
  hObjM: number;
  vitrine: boolean;
  surMur: boolean;
  surCloison: boolean;
  url: string;
};

/** Rapport largeur/hauteur de la vignette source (160 × 280). */
export const VOLUME_RATIO = 160 / 280;
/** Hauteur de tablette par défaut d'un masque mural, si `yBaseCm` manque (m). */
export const MASQUE_Y_BASE_DEFAUT = 1.18;
/** Épaisseur de la tablette de console (m). */
export const TABLETTE_EPAISSEUR = 0.04;
/** Débord de la tablette de part et d'autre du masque (m). */
export const TABLETTE_DEBORD = 0.14;
/** Largeur minimale de la tablette (m). */
export const TABLETTE_LARGEUR_MIN = 0.42;
/** Décalage vertical entre le dessus de la tablette et le bas du masque (m). */
export const MASQUE_LIFT = 0.14;
/** Socle d'une statue sous vitrine (m). */
export const SOCLE_VITRINE = { w: 0.52, h: 0.92 };
/** Socle d'une statue à l'air libre (m). */
export const SOCLE_STATUE = { w: 0.4, h: 0.92 };
/** Socle d'un tabouret (m). */
export const SOCLE_TABOURET = { w: 0.5, h: 0.48 };
/** Îlot à gradins : base large et basse, deux marches (m). */
export const SOCLE_ILOT = { w: 0.9, h: 0.34 };
/** Marge sous le plafond pour le sommet d'un masque (m). */
export const MARGE_PLAFOND = 0.02;
/** Cloison autoportante v95 : largeur, hauteur, épaisseur (m). */
export const CLOISON = { w: 3.2, h: 2.48, d: 0.22 };
/** Décalage de la face de la cloison (m), v95 ±0,115 m. */
export const CLOISON_FACE = 0.115;
/** Hauteur de pose par défaut d'un masque sur cloison (m), v95 1,18 m. */
export const CLOISON_Y_BASE = 1.18;

const ORIENTATIONS = ['north', 'south', 'east', 'west'] as const;
type Orient = (typeof ORIENTATIONS)[number];

function estOrient(v: string): v is Orient {
  return (ORIENTATIONS as readonly string[]).includes(v);
}

/** Rotation Y qui amène le +Z local vers l'intérieur de la pièce. */
export function rotationMasque(orient: Orient): number {
  if (orient === 'south') return Math.PI;
  if (orient === 'east') return -Math.PI / 2;
  if (orient === 'west') return Math.PI / 2;
  return 0;
}

/** Hauteur de l'objet, bornée comme la v95 (0,32 à 0,95 m). */
export function hauteurObjet(hauteurCm: number): number {
  return Math.max(0.32, Math.min(0.95, (Number(hauteurCm) || 55) / 100));
}

/** Largeur de l'objet, dérivée du rapport de la vignette. */
export function largeurObjet(hObjM: number): number {
  const ratio = Math.max(0.28, Math.min(1.8, VOLUME_RATIO));
  return Math.max(0.18, Math.min(0.85, hObjM * ratio));
}

/**
 * Place les volumes d'un bâtiment. Fonction pure : aucune scène, aucun DOM.
 * Les volumes dont la pièce est inconnue sont ignorés (jamais supprimés).
 */
export function placerVolumes(
  volumes: VolumeJson[],
  roomsById: Record<string, Room>
): VolumePlacement[] {
  const out: VolumePlacement[] = [];
  for (const v of volumes) {
    const room = roomsById[v.pieceId];
    if (!room) continue;
    const kind: VolumePlacement['kind'] =
      v.type === 'masque' ? 'masque' : v.type === 'tabouret' ? 'tabouret' : 'statue';
    const hObjM = hauteurObjet(v.hauteurCm);
    const wObjM = largeurObjet(hObjM);
    const url = `/images/volumes/${v.oeuvreId}.webp`;
    const orient = estOrient(v.murOrient) ? v.murOrient : null;
    const surMur = kind === 'masque' && orient !== null;

    // Masque sur cloison autoportante centrale (v95) : face Nord/Sud à ±0,115 m
    // du centre de la salle, x = centre + uCm, yBase = yBaseCm ou 1,18 m.
    if (kind === 'masque' && v.mode === 'cloison') {
      const faceSud = (v.murOrient || 'south') !== 'north';
      const yBase = Math.max(
        0.2,
        Math.min((Number(v.yBaseCm) || CLOISON_Y_BASE * 100) / 100, room.hM - MARGE_PLAFOND - MASQUE_LIFT - hObjM)
      );
      out.push({
        id: v.id,
        oeuvreId: v.oeuvreId,
        roomId: room.id,
        kind,
        mode: 'cloison',
        x: room.xM + (Number(v.uCm) || 0) / 100,
        z: room.zM + (faceSud ? CLOISON_FACE : -CLOISON_FACE),
        rotationY: faceSud ? 0 : Math.PI,
        yBase,
        topY: yBase,
        socleW: 0,
        socleH: 0,
        wObjM,
        hObjM,
        vitrine: false,
        surMur: false,
        surCloison: true,
        url
      });
      continue;
    }

    if (surMur && orient) {
      const pt = pointMurVersMonde(room, orient, (Number(v.uCm) || 0) / 100);
      const brut = (Number(v.yBaseCm) || MASQUE_Y_BASE_DEFAUT * 100) / 100;
      const plafond = room.hM - MARGE_PLAFOND - MASQUE_LIFT - hObjM;
      const yBase = Math.max(0.2, Math.min(brut, plafond));
      out.push({
        id: v.id,
        oeuvreId: v.oeuvreId,
        roomId: room.id,
        kind,
        mode: v.mode,
        x: pt.x,
        z: pt.z,
        rotationY: rotationMasque(orient),
        yBase,
        topY: yBase,
        socleW: 0,
        socleH: 0,
        wObjM,
        hObjM,
        vitrine: false,
        surMur: true,
        surCloison: false,
        url
      });
      continue;
    }

    const vitrine = v.mode === 'vitrine';
    const ilot = v.mode === 'ilot';
    const socle =
      kind === 'tabouret'
        ? { w: Math.max(SOCLE_TABOURET.w, wObjM + TABLETTE_DEBORD), h: SOCLE_TABOURET.h }
        : ilot
          ? { w: Math.max(SOCLE_ILOT.w, wObjM + 0.4), h: SOCLE_ILOT.h }
          : vitrine
            ? SOCLE_VITRINE
            : SOCLE_STATUE;
    out.push({
      id: v.id,
      oeuvreId: v.oeuvreId,
      roomId: room.id,
      kind,
      mode: v.mode,
      x: room.xM + (Number(v.posX) || 0) / 100,
      z: room.zM + (Number(v.posZ) || 0) / 100,
      rotationY: 0,
      yBase: 0,
      topY: socle.h,
      socleW: socle.w,
      socleH: socle.h,
      wObjM,
      hObjM,
      vitrine,
      surMur: false,
      surCloison: false,
      url
    });
  }
  return out;
}

/**
 * Règle v95 `estSalleVolume` (`Visite3D.html` l. 81) : une salle de volumes a
 * `categorie` = Art Africain / Sculptures Contemporaines, ou `ethnies`
 * renseigné, ou un id SAL-025…SAL-041. La cloison y est construite
 * inconditionnellement, même sans aucun volume.
 */
export function estSalleVolume(room: { id: string; categorie?: string; ethnies?: string }): boolean {
  if (!room) return false;
  const cat = String(room.categorie || '');
  if (cat === 'Art Africain' || cat === 'Sculptures Contemporaines') return true;
  if (room.ethnies) return true;
  return /^SAL-0(2[5-9]|3[0-9]|4[01])$/.test(String(room.id || ''));
}

/** Salles qui possèdent au moins un masque sur cloison (v95 : cloison par salle de volumes). */
export function sallesAvecCloison(placements: VolumePlacement[]): string[] {
  const salles = new Set<string>();
  for (const p of placements) if (p.surCloison) salles.add(p.roomId);
  return [...salles];
}

/** Compte les placements par famille, pour les preuves. */
export function compterVolumes(placements: VolumePlacement[]): Record<string, number> {
  const stats: Record<string, number> = {};
  for (const p of placements) {
    const cle = p.surMur ? `masque-${p.mode}` : p.surCloison ? 'cloison' : p.mode === 'ilot' ? 'ilot' : p.vitrine ? 'vitrine' : 'socle';
    stats[cle] = (stats[cle] || 0) + 1;
  }
  return stats;
}

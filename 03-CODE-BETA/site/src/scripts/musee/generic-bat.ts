/**
 * Constructeur générique BAT-002/003/004 depuis JSON locaux (positions cm + jonctions).
 */
import * as THREE from 'three';
import { chargerBatJson } from '../snapshot';
import { buildCeilingLighting } from '../lighting';
import {
  textureAoMur,
  textureAoPerimetre,
  textureEnduitMur,
  textureParquetClair,
  texturePlafondClair,
  textureRebondSolMur
} from '../materials';
import { creerPlaqueAngleSalle } from '../signage';
import type { BuiltWorld, CollisionSegment, Door, Room } from '../types';
import { ArtworkCache } from '../artwork-cache';
import { placerVolumes, type VolumeJson } from '../volumes';
import { buildVolumesSalle, creerChargeurVolumesSalle, creerGestionnaireCloisons, type MateriauxVolumes } from '../volumes-scene';
import { textureOmbreVolume } from '../materials';
import { buildRoomWalls } from '../walls';
import { construireArchitectureCloitre } from './cloitre';
import { construireArchitecturePalais } from './palais';
import { construireArchitectureRotonde } from './rotonde';

type PieceJson = {
  id: string;
  nom: string;
  largeur: number;
  profondeur: number;
  hauteur: number;
  posX?: number;
  posZ?: number;
  verriere?: boolean;
  entree?: boolean;
  categorie?: string;
  ethnies?: string;
};
type MurJson = {
  id: string;
  pieceId: string;
  orientation: string;
  largeur: number;
  hauteur: number;
  cimaise?: number;
};
type AccJson = { id: string; mur: string; oeuvre: string; x: number; y: number; largeur: number; hauteur: number };
type JonctionJson = {
  id: string;
  murA: string;
  murB: string;
  largeur: number;
  hauteur: number;
  libelle?: string;
};

function cm(v: number | undefined, fallback: number): number {
  return (Number(v) || fallback) / 100;
}

function finalize(room: Omit<Room, 'minX' | 'maxX' | 'minZ' | 'maxZ'>): Room {
  return {
    ...room,
    minX: room.xM - room.wM / 2,
    maxX: room.xM + room.wM / 2,
    minZ: room.zM - room.dM / 2,
    maxZ: room.zM + room.dM / 2
  };
}

/** Ouvertures V3 de repli si jonctions incomplètes. */
const OUVERTURES_V3: Record<string, Partial<Record<'north' | 'south' | 'east' | 'west', number>>> = {
  'V3P-001': { north: 2.6, east: 2.6, west: 2.6, south: 3.4 },
  'V3P-002': { south: 2.6, north: 2.4, east: 2.4, west: 2.4 },
  'V3P-003': { south: 2.4 },
  'V3P-004': { west: 2.6, north: 2.4, south: 2.4 },
  'V3P-005': { east: 2.6, north: 2.4, south: 2.4 },
  'V3P-006': { west: 2.4, south: 2.4 },
  'V3P-007': { east: 2.4, south: 2.4 },
  'V3P-008': { north: 2.4 },
  'V3P-009': { north: 2.4 }
};

function placeholderTex(titre: string, seed: string): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d')!;
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  // Tuiles vives (vert/ocre/bleu) — lisibles jour et Clair-Obscur
  const palettes = [
    ['#2f8f5b', '#1a5c3a'],
    ['#c4a06a', '#8a6a3a'],
    ['#3a7a9c', '#1e4a62'],
    ['#b85a3a', '#6e3020'],
    ['#6a8f3a', '#3a5518'],
    ['#8a5a9c', '#4a2e58']
  ];
  const [c0, c1] = palettes[h % palettes.length];
  const grd = g.createLinearGradient(0, 0, 512, 512);
  grd.addColorStop(0, c0);
  grd.addColorStop(1, c1);
  g.fillStyle = grd;
  g.fillRect(0, 0, 512, 512);
  g.fillStyle = 'rgba(255,248,230,0.2)';
  g.fillRect(36, 36, 440, 440);
  g.strokeStyle = '#F4EFE5';
  g.lineWidth = 10;
  g.strokeRect(28, 28, 456, 456);
  g.fillStyle = '#FAF6ED';
  g.font = 'bold 28px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText((titre || 'Œuvre').slice(0, 28), 256, 256, 400);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

type OeuvreCadre = {
  id: string;
  titre?: string;
  photo?: string;
  artiste?: string;
  type?: string;
  annee?: string;
};

function makeFrame(
  work: OeuvreCadre,
  w: number,
  h: number,
  texLoader: THREE.TextureLoader,
  volumes: Set<string>
): THREE.Group {
  const grp = new THREE.Group();
  grp.add(
    new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.05),
      new THREE.MeshStandardMaterial({ color: 0x2b2118, roughness: 0.55, metalness: 0.12 })
    )
  );
  let url: string | null = null;
  if (volumes.has(String(work.id))) url = `/images/volumes/${work.id}.webp`;
  else if (work.photo && work.photo.startsWith('/')) url = work.photo;
  else if (work.photo && /^https?:/i.test(work.photo)) url = work.photo;
  // MeshBasic : reste lisible en Clair-Obscur (pas de carré noir lointain)
  const placeholder = placeholderTex(work.titre || String(work.id), String(work.id));
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    map: placeholder,
    fog: false
  });
  if (url) {
    texLoader.setCrossOrigin('anonymous');
    texLoader.load(
      url,
      (t) => {
        const image = t.image as { width?: number; height?: number } | undefined;
        if (!image || !image.width || !image.height) {
          mat.map = placeholder;
        } else {
          t.colorSpace = THREE.SRGBColorSpace;
          mat.map = t;
        }
        mat.needsUpdate = true;
      },
      undefined,
      () => {
        mat.map = placeholder;
        mat.needsUpdate = true;
      }
    );
  }
  const img = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  img.position.z = 0.03;
  img.userData = {
    type: 'tableau',
    work: { ...work, url, largeurCm: Math.round(w * 100), hauteurCm: Math.round(h * 100) }
  };
  grp.add(img);
  return grp;
}

export async function buildGenericBatWorld(batId: 'BAT-002' | 'BAT-003' | 'BAT-004' | 'BAT-005'): Promise<BuiltWorld> {
  const [bat, boot, volumesIdx] = await Promise.all([
    chargerBatJson(batId),
    fetch('/visite-data/bootstrap.json').then((r) => r.json()),
    fetch('/visite-data/volumes-index.json')
      .then((r) => r.json())
      .catch(() => ({ ids: [] }))
  ]);

  const worksById: Record<string, OeuvreCadre> = {};
  for (const w of boot.oeuvres || []) worksById[String(w.id)] = w;
  const volumes = new Set((volumesIdx.ids || []).map(String));
  const texLoader = new THREE.TextureLoader();

  const group = new THREE.Group();
  group.name = batId;
  const collisions: CollisionSegment[] = [];
  const doors: Door[] = [];
  const rooms: Room[] = [];
  const roomsById: Record<string, Room> = {};

  for (const p of (bat.pieces || []) as PieceJson[]) {
    const room = finalize({
      id: p.id,
      nom: p.nom,
      xM: cm(p.posX, 0),
      zM: cm(p.posZ, 0),
      wM: cm(p.largeur, 1000),
      dM: cm(p.profondeur, 1000),
      hM: cm(p.hauteur, 350),
      estCouloir: false,
      verriere: !!p.verriere,
      categorie: p.categorie,
      ethnies: p.ethnies
    });
    rooms.push(room);
    roomsById[room.id] = room;
  }

  const mursById: Record<string, MurJson> = {};
  for (const m of (bat.murs || []) as MurJson[]) mursById[m.id] = m;

  // Portes depuis jonctions
  for (const j of (bat.jonctions || []) as JonctionJson[]) {
    const ma = mursById[j.murA];
    const mb = mursById[j.murB];
    if (!ma || !mb) continue;
    const ra = roomsById[ma.pieceId];
    const rb = roomsById[mb.pieceId];
    if (!ra || !rb) continue;
    const width = cm(j.largeur, 240);
    const orient = ma.orientation as 'north' | 'south' | 'east' | 'west';
    let x = ra.xM;
    let z = ra.zM;
    let axis: 'NS' | 'EO' = 'NS';
    if (orient === 'north') {
      z = ra.minZ;
      axis = 'NS';
    } else if (orient === 'south') {
      z = ra.maxZ;
      axis = 'NS';
    } else if (orient === 'east') {
      x = ra.maxX;
      axis = 'EO';
    } else {
      x = ra.minX;
      axis = 'EO';
    }
    doors.push({ id: j.id, a: ra.id, b: rb.id, x, z, width, axis });
  }

  // Repli V3 ouvertures si aucune jonction pour une face
  if (batId === 'BAT-003') {
    for (const [roomId, opens] of Object.entries(OUVERTURES_V3)) {
      const room = roomsById[roomId];
      if (!room) continue;
      for (const [orient, w] of Object.entries(opens)) {
        const width = w as number;
        const already = doors.some((d) => {
          if (d.a !== roomId && d.b !== roomId) return false;
          if (orient === 'north') return d.axis === 'NS' && Math.abs(d.z - room.minZ) < 0.2;
          if (orient === 'south') return d.axis === 'NS' && Math.abs(d.z - room.maxZ) < 0.2;
          if (orient === 'east') return d.axis === 'EO' && Math.abs(d.x - room.maxX) < 0.2;
          return d.axis === 'EO' && Math.abs(d.x - room.minX) < 0.2;
        });
        if (already) continue;
        // Trouver voisin approximatif
        let neighbor: Room | null = null;
        if (orient === 'north') neighbor = rooms.find((r) => r.id !== roomId && Math.abs(r.maxZ - room.minZ) < 0.35 && Math.abs(r.xM - room.xM) < 3) || null;
        if (orient === 'south') neighbor = rooms.find((r) => r.id !== roomId && Math.abs(r.minZ - room.maxZ) < 0.35 && Math.abs(r.xM - room.xM) < 3) || null;
        if (orient === 'east') neighbor = rooms.find((r) => r.id !== roomId && Math.abs(r.minX - room.maxX) < 0.35 && Math.abs(r.zM - room.zM) < 3) || null;
        if (orient === 'west') neighbor = rooms.find((r) => r.id !== roomId && Math.abs(r.maxX - room.minX) < 0.35 && Math.abs(r.zM - room.zM) < 3) || null;
        const b = neighbor?.id || roomId;
        const x = orient === 'east' ? room.maxX : orient === 'west' ? room.minX : room.xM;
        const z = orient === 'north' ? room.minZ : orient === 'south' ? room.maxZ : room.zM;
        doors.push({
          id: `OV3-${roomId}-${orient}`,
          a: roomId,
          b,
          x,
          z,
          width,
          axis: orient === 'east' || orient === 'west' ? 'EO' : 'NS'
        });
      }
    }
  }

  const texSol = textureParquetClair();
  const texMur = textureEnduitMur(batId === 'BAT-004' ? '#F0E6D4' : batId === 'BAT-002' ? '#EDE4D4' : batId === 'BAT-005' ? '#EFEAE0' : '#F4F2EB');
  const texPlafond = texturePlafondClair();
  const texAo = textureAoMur(false);
  const texAoSol = textureAoPerimetre(0.55);
  const texReb = textureRebondSolMur();

  const matSol = new THREE.MeshStandardMaterial({
    map: texSol,
    aoMap: texAoSol,
    aoMapIntensity: 0.8,
    roughness: 0.42,
    metalness: 0.04
  });
  const matMur = new THREE.MeshStandardMaterial({
    map: texMur,
    aoMap: texAo,
    aoMapIntensity: 0.88,
    roughness: 0.88,
    metalness: 0
  });
  const matPlafond = new THREE.MeshStandardMaterial({ map: texPlafond, roughness: 0.9 });
  const matPlinthe = new THREE.MeshStandardMaterial({
    color: batId === 'BAT-004' ? 0xc29e53 : 0x9e7d42,
    roughness: 0.5,
    metalness: 0.25
  });
  const matCadre = new THREE.MeshStandardMaterial({ color: 0xc9b07a, roughness: 0.4, metalness: 0.35 });
  const matReb = new THREE.MeshBasicMaterial({ map: texReb, transparent: true, depthWrite: false, fog: false });

  const openingsOf = (room: Room) => {
    const opens: Partial<
      Record<'north' | 'south' | 'east' | 'west', { start: number; end: number; doorH: number }>
    > = {};
    for (const door of doors) {
      if (door.a !== room.id && door.b !== room.id) continue;
      const half = door.width / 2;
      const doorH = Math.min(room.hM - 0.15, 2.6);
      const orient =
        door.axis === 'NS'
          ? door.z > room.zM - 0.01
            ? 'south'
            : 'north'
          : door.x > room.xM - 0.01
            ? 'east'
            : 'west';
      (opens[orient] ||= []).push({ start: -half, end: half, doorH });
    }
    return opens;
  };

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

    buildRoomWalls(group, room, openingsOf(room), matMur, matPlinthe, collisions);
    (['north', 'south', 'east', 'west'] as const).forEach((orient) => {
      const wallLen = orient === 'north' || orient === 'south' ? room.wM : room.dM;
      const reb = new THREE.Mesh(new THREE.PlaneGeometry(wallLen, 0.5), matReb);
      if (orient === 'north') reb.position.set(room.xM, 0.26, room.minZ + 0.012);
      else if (orient === 'south') {
        reb.position.set(room.xM, 0.26, room.maxZ - 0.012);
        reb.rotation.y = Math.PI;
      } else if (orient === 'east') {
        reb.position.set(room.maxX - 0.012, 0.26, room.zM);
        reb.rotation.y = -Math.PI / 2;
      } else {
        reb.position.set(room.minX + 0.012, 0.26, room.zM);
        reb.rotation.y = Math.PI / 2;
      }
      group.add(reb);
    });
    group.add(buildCeilingLighting(room));

    const num = Number(String(room.id).replace(/\D+/g, '')) || 1;
    creerPlaqueAngleSalle(group, room, num);

    // Architecture distinctive
    if (batId === 'BAT-002') construireArchitectureRotonde(group, room);
    else if (batId === 'BAT-003') construireArchitecturePalais(group, room);
    else if (batId === 'BAT-004') construireArchitectureCloitre(group, room);
    // BAT-005 : galerie sobre, aucun décor spécifique (les tableaux sont les vedettes)

    const murs = mursByPiece.get(room.id) || [];
    let hungHere = 0;
    for (const mur of murs) {
      const accs = accByMur.get(mur.id) || [];
      const orient = mur.orientation as 'north' | 'south' | 'east' | 'west';
      const wallLen = orient === 'north' || orient === 'south' ? room.wM : room.dM;
      for (const acc of accs) {
        const work = worksById[String(acc.oeuvre)];
        if (!work) continue;
        const ww = Math.min(1.4, Math.max(0.35, cm(acc.largeur, 50)));
        const hh = Math.min(1.6, Math.max(0.35, cm(acc.hauteur, 60)));
        const local = cm(acc.x, wallLen * 50) + ww / 2 - wallLen / 2;
        const y = Math.min(room.hM - 0.4, Math.max(0.9, cm(acc.y || mur.cimaise, 155)));
        const frame = makeFrame(work, ww, hh, texLoader, volumes);
        if (orient === 'north') frame.position.set(room.xM + local, y, room.minZ + 0.06);
        else if (orient === 'south') {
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
        hungHere += 1;
      }
    }

    // Halls d’accueil sans accrochage JSON (ROT-001 / V3P-001) : œuvres locales sur E/W
    if (hungHere === 0 && (room.id === 'ROT-001' || room.id === 'V3P-001')) {
      const pool = (bat.accrochages || [])
        .map((a: AccJson) => worksById[String(a.oeuvre)])
        .filter(Boolean)
        .slice(0, 8);
      const slots = [
        { orient: 'east' as const, u: -2.2 },
        { orient: 'east' as const, u: 0.2 },
        { orient: 'east' as const, u: 2.4 },
        { orient: 'west' as const, u: -2.2 },
        { orient: 'west' as const, u: 0.2 },
        { orient: 'west' as const, u: 2.4 }
      ];
      slots.forEach((slot, i) => {
        const work = pool[i % Math.max(1, pool.length)];
        if (!work) return;
        const frame = makeFrame(work, 0.95, 1.15, texLoader, volumes);
        const y = 1.55;
        if (slot.orient === 'east') {
          frame.position.set(room.maxX - 0.07, y, room.zM + slot.u);
          frame.rotation.y = -Math.PI / 2;
        } else {
          frame.position.set(room.minX + 0.07, y, room.zM + slot.u);
          frame.rotation.y = Math.PI / 2;
        }
        group.add(frame);
      });
    }
  }

  // Fronton entrée
  const entree = rooms.find((r) => (bat.pieces as PieceJson[]).find((p) => p.id === r.id && p.entree)) || rooms[0];
  if (entree) {
    const titres: Record<string, string> = {
      'BAT-002': 'La Rotonde & Salons d’Art',
      'BAT-003': 'Le Palais-Atrium',
      'BAT-004': 'Le Cloître Doré',
      'BAT-005': 'Pavillon des Décennies'
    };
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 160;
    const g = c.getContext('2d')!;
    g.fillStyle = '#1e1c19';
    g.fillRect(0, 0, 1024, 160);
    g.strokeStyle = '#B8985D';
    g.lineWidth = 8;
    g.strokeRect(8, 8, 1008, 144);
    g.fillStyle = '#F4EFE5';
    g.font = 'bold 42px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(titres[batId] || batId, 512, 80, 960);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const fronton = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 0.42),
      new THREE.MeshBasicMaterial({ map: tex, fog: false })
    );
    fronton.position.set(entree.xM, 2.85, entree.maxZ - 0.1);
    fronton.rotation.y = Math.PI;
    group.add(fronton);
  }

  // Volumes 3D + cloisons autoportantes v95, chargés par salle comme BAT-001.
  const mobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 720px)').matches;
  const volumeCache = new ArtworkCache(texLoader, {
    cap: 260,
    maxBytes: mobile ? 24 * 1024 * 1024 : 64 * 1024 * 1024,
    loadDistance: 18,
    evictDistance: 24
  });
  const volumesPlaces = placerVolumes((bat.volumes || []) as VolumeJson[], roomsById);
  const volumesParSalle = new Map<string, ReturnType<typeof placerVolumes>>();
  for (const v of volumesPlaces) {
    const l = volumesParSalle.get(v.roomId) || [];
    l.push(v);
    volumesParSalle.set(v.roomId, l);
  }
  const matsVolumes: MateriauxVolumes = {
    socle: new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.62, metalness: 0.04 }),
    console: new THREE.MeshStandardMaterial({ color: 0xded6c8, roughness: 0.56, metalness: 0.06 }),
    tige: new THREE.MeshStandardMaterial({ color: 0x262421, roughness: 0.35, metalness: 0.7 }),
    verre: new THREE.MeshStandardMaterial({
      color: 0xeaf2f5, transparent: true, opacity: 0.13, roughness: 0.12, metalness: 0.18, depthWrite: false, side: THREE.DoubleSide
    }),
    cadreVitre: new THREE.MeshStandardMaterial({ color: 0x5c5348, roughness: 0.38, metalness: 0.65 }),
    ombre: new THREE.MeshStandardMaterial({ map: textureOmbreVolume(), transparent: true, depthWrite: false }),
    cloison: new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.86, metalness: 0.02 }),
    plintheCloison: new THREE.MeshStandardMaterial({ color: 0x3b3630, roughness: 0.54, metalness: 0.14 })
  };
  const volumesBillboard: THREE.Mesh[] = [];
  const volumeGroups: THREE.Group[] = [];
  const chargeur = creerChargeurVolumesSalle({
    group,
    roomsById,
    volumesParSalle,
    mats: matsVolumes,
    cache: volumeCache,
    collisions,
    billboards: volumesBillboard,
    volumeGroups
  });
  const chargerVolumesSalle = chargeur.chargerVolumesSalle;
  const gestionnaireCloisons = creerGestionnaireCloisons({ group, roomsById, mats: matsVolumes });
  const setCloisonsVisibles = gestionnaireCloisons.setCloisonsVisibles;

  return {
    group,
    rooms,
    doors,
    collisions,
    textures: {
      sol: texSol,
      mur: texMur,
      plafond: texPlafond,
      allee: texSol,
      ruban: texSol
    },
    volumeCache,
    volumeGroups,
    chargerVolumesSalle,
    setCloisonsVisibles,
    volumesBillboard
  };
}

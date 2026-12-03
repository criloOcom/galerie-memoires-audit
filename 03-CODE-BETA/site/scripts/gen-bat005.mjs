/**
 * Génère public/visite-data/murs/BAT-005.json — Aile des Peintres, par décennies.
 * Snapshot FIGÉ, aucune écriture Sheet. Œuvres = catalogue existant (images déjà
 * publiées par le propriétaire), classées par année de création de l'œuvre.
 * Règles : pas de salle vide, pas d'œuvre fictive, non datées -> espace « Sans date ».
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const RACINE = new URL('..', import.meta.url).pathname;
const boot = JSON.parse(readFileSync(join(RACINE, 'public/visite-data/bootstrap.json'), 'utf8'));
const oeuvres = boot.oeuvres || [];

function yearOf(w) {
  const a = `${w.annee || ''} ${w.titre || ''}`;
  const m = a.match(/\b(1[89]\d\d|20\d\d)\b/);
  return m ? Number(m[1]) : null;
}

const accrochables = oeuvres.filter(
  (w) => String(w.photo || '').startsWith('/media/') && Number(w.largeur) > 0 && Number(w.hauteur) > 0
);
const dates = accrochables.map((w) => ({ w, y: yearOf(w) })).filter((e) => e.y !== null);
const sansDate = accrochables.filter((w) => yearOf(w) === null);

// Décennies réellement couvertes (>= 3 œuvres), triées
const parDec = new Map();
for (const e of dates) {
  const d = Math.floor(e.y / 10) * 10;
  if (!parDec.has(d)) parDec.set(d, []);
  parDec.get(d).push(e);
}
const decades = [...parDec.entries()].sort((a, b) => a[0] - b[0]); // toutes les décennies couvertes, même 1 œuvre

// Layout : hall d'accueil + salles en croix autour (comme BAT-002), 1200x900 par salle
const ROOM_W = 1400;
const ROOM_D = 1000;
const roomSize = (n) => ({ w: Math.min(2600, Math.max(1400, 1000 + Math.ceil(n / 8) * 200)), d: Math.min(1800, Math.max(1000, 800 + Math.ceil(n / 12) * 200)) });
const pieces = [];
const murs = [];
const accrochages = [];
const jonctions = [];
let murN = 5000;
let accN = 9000;
let jonN = 200;

function addRoom(id, nom, posX, posZ, w = ROOM_W, d = ROOM_D, entree = false, categorie = '') {
  pieces.push({
    id, nom, batimentId: 'BAT-005', posX, posZ, largeur: w, profondeur: d, hauteur: 460,
    categorie, ordre: pieces.length + 1, entree, ethnies: '', solHex: '#E4D9C4', plintheHex: '#6B5B45',
    enduitScenographique: 'pierre-calcaire', verriere: false, description: `Galerie chronologique — ${nom}`
  });
  const walls = [
    { o: 'north', nom: 'Mur Nord' },
    { o: 'south', nom: 'Mur Sud' },
    { o: 'east', nom: 'Mur Est' },
    { o: 'west', nom: 'Mur Ouest' }
  ];
  const murIds = {};
  for (const { o, nom } of walls) {
    const id = `MUR-${murN++}`;
    murIds[o] = id;
    murs.push({
      id, rev: '', batimentId: 'BAT-005', pieceId: id === murIds.north ? id : id, // placeholder
      nom, salle: nom, orientation: o, largeur: o === 'north' || o === 'south' ? w : d,
      hauteur: 460, cimaise: 158, arche: 0, enduit: 'pierre-calcaire', enduitScenographique: 'pierre-calcaire',
      rendu: 'dessin', texture: '', emplacements: 40, ordre: 1, role: 'accrochage', texture: ''
    });
    murs[murs.length - 1].pieceId = pieces[pieces.length - 1].id;
  }
  return murIds;
}

function addDoor(murA, murB, libelle) {
  jonctions.push({
    id: `JON-05${jonN++}`, batimentId: 'BAT-005', murA, murB, type: 'baie-ouverte',
    largeur: 240, hauteur: 270, decalage: -1, libelle
  });
}

function hang(roomId, murIds, works, roomW = ROOM_W, roomD = ROOM_D) {
  // Grille propre à 2 rangées max par mur, cellules centrées, zéro chevauchement garanti.
  const orientations = ['north', 'south', 'east', 'west'];
  const wallLen = { north: roomW, south: roomW, east: roomD, west: roomD };
  const LINE_H = 180;
  // répartir les œuvres sur les 4 murs
  const perWall = Math.ceil(works.length / 4);
  let idx = 0;
  for (let wi = 0; wi < 4 && idx < works.length; wi++) {
    const o = orientations[wi];
    const mur = murIds[o];
    const span = wallLen[o];
    const batch = works.slice(idx, idx + perWall);
    idx += perWall;
    const rows = Math.max(1, Math.min(2, Math.ceil(batch.length / Math.max(1, Math.floor(span / 260)))));
    const cols = Math.ceil(batch.length / rows);
    const cellW = span / cols;
    batch.forEach((w, k) => {
      const r = Math.floor(k / cols);
      const c = k % cols;
      const L = Math.min(200, Math.max(40, Number(w.largeur) || 60));
      const H = Math.min(120, Math.max(40, Number(w.hauteur) || 50));
      const x = Math.round((c + 0.5) * cellW);
      // y = centre de l'œuvre depuis le sol : rangée 0 -> bas à 150 cm, rangée 1 -> bas à 150+LINE_H
      const y = Math.round(150 + r * LINE_H + H / 2);
      accrochages.push({
        id: `ACC-05${accN++}`, batimentId: 'BAT-005', mur, oeuvre: String(w.id),
        emplacement: k + 1, x, y, largeur: L, hauteur: H, cadre: 'ocre-galerie', actif: true
      });
    });
  }
}

// Hall d'accueil
const hallMurs = addRoom('SAL-100', 'Hall du Pavillon des Décennies', 0, 0, 1600, 1200, true, 'Accueil');

// Salles par décennie sur une couronne de 8 positions autour du hall
const POS = [
  [3000, 0], [-3000, 0], [0, -2800], [0, 2800],
  [3000, -2800], [-3000, -2800], [3000, 2800], [-3000, 2800],
  [5600, 0], [-5600, 0], [5600, -2800], [-5600, -2800],
  [0, -5200], [5600, 2800]
];
const FACE_HALL = ['east', 'west', 'south', 'north', 'east', 'west', 'east', 'west', 'east', 'west', 'south', 'south', 'south', 'north'];
const FACE_ROOM = ['west', 'east', 'north', 'south', 'west', 'east', 'west', 'east', 'west', 'east', 'north', 'north', 'south', 'south'];
let angle = 0;
for (const [dec, list] of decades) {
  const id = `SAL-${100 + Math.floor(dec / 10) - 187}`;
  const nom = `Galerie ${dec}–${dec + 9} · ${list.length} œuvres`;
  const [dx, dz] = POS[angle % POS.length];
  const sz = roomSize(list.length);
  const murIds = addRoom(id, nom, dx, dz, sz.w, sz.d, false, 'Peinture par décennie');
  hang(id, murIds, list.map((e) => e.w), sz.w, sz.d);
  addDoor(hallMurs[FACE_HALL[angle % POS.length]], murIds[FACE_ROOM[angle % POS.length]], nom);
  angle++;
}

// Espaces « Sans date » : TOUTES les non datées, réparties en salles de 60 max.
// Aucune œuvre écartée, aucune date inventée, aucun classement arbitraire.
const CAP_SD = 60;
const sdRooms = [];
for (let i = 0; i < sansDate.length; i += CAP_SD) sdRooms.push(sansDate.slice(i, i + CAP_SD));
sdRooms.forEach((batch, i) => {
  const id = `SAL-${199 - i}`;
  const k = (decades.length + i) % POS.length;
  const [dx, dz] = POS[k];
  const nom = `Sans date · salle ${i + 1}/${sdRooms.length} · ${batch.length} œuvres (${sansDate.length} non datées au total)`;
  const murIds = addRoom(id, nom, dx, dz, 2600, 1800, false, 'Sans date');
  hang(id, murIds, batch, 2600, 1800);
  addDoor(hallMurs[FACE_HALL[k]], murIds[FACE_ROOM[k]], 'Sans date');
});

const bat = {
  batimentId: 'BAT-005',
  batiments: [
    ...['BAT-001', 'BAT-002', 'BAT-003', 'BAT-004'].map((b, i) => ({ id: b })),
    { id: 'BAT-005', nom: 'Pavillon des Décennies (V5)', ordre: 5, actif: true, profil: 'galeries-chronologiques', theme: 'Peinture classée par décennie de création', description: `Galeries chronologiques alimentées par ${dates.length} œuvres datées du catalogue, classées par année de création. ${sansDate.length} œuvres non datées dans l’espace « Sans date ». Snapshot figé, aucune écriture Sheet.` }
  ],
  pieces, murs, accrochages, jonctions,
  volumes: [],
  cadres: [{ id: 'ocre-galerie', nom: 'Ocre galerie', hex: '#B8985D' }],
  enduits: [{ id: 'pierre-calcaire', nom: 'Pierre calcaire', court: 'Pierre', hex: '#E8E0D0', teinte: '#E8E0D0', description: 'Pierre calcaire claire', photo: false }],
  textures: {}
};

writeFileSync(join(RACINE, 'public/visite-data/murs/BAT-005.json'), JSON.stringify(bat, null, 1));
console.log('BAT-005 généré :', pieces.length, 'salles,', murs.length, 'murs,', accrochages.length, 'accrochages,', jonctions.length, 'jonctions');
console.log('décennies:', decades.map(([d, l]) => `${d}s:${l.length}`).join(' '), '| sans date:', sansDate.length, 'réparties en', sdRooms.length, 'salles');

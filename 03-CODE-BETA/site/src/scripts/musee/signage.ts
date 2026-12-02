/**
 * Kakémonos lisibles, plaques d’angle, frontons de porte.
 */
import * as THREE from 'three';
import type { Room } from './types';

function wrapText(
  g: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxW: number,
  lineH: number
): number {
  const words = text.split(/\s+/);
  let line = '';
  let yy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (g.measureText(test).width > maxW && line) {
      g.fillText(line, x, yy, maxW);
      line = w;
      yy += lineH;
    } else line = test;
  }
  if (line) {
    g.fillText(line, x, yy, maxW);
    yy += lineH;
  }
  return yy;
}

export function textureKakemono(cfg: {
  couleur?: string;
  direction?: string;
  sousTitre?: string;
}): THREE.Texture {
  const W = 512;
  const H = 1440;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const col = cfg.couleur || '#2E7D5B';
  g.fillStyle = '#181613';
  g.fillRect(0, 0, W, H);
  g.fillStyle = col;
  g.fillRect(0, 0, W, 250);
  g.fillRect(0, H - 56, W, 56);
  g.strokeStyle = '#B8985D';
  g.lineWidth = 6;
  g.strokeRect(18, 24, W - 36, H - 48);

  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#181613';
  g.font = 'bold 26px sans-serif';
  const flecheHdr = String(cfg.direction || '↑').trim().charAt(0) || '↑';
  g.fillText(`GALERIE MÉMOIRES ${flecheHdr}`, W / 2, 84, W - 64);
  g.font = 'bold 92px Georgia, serif';
  g.fillText(flecheHdr, W / 2, 178, W - 64);

  g.fillStyle = '#FAF6ED';
  g.font = 'bold 36px Georgia, serif';
  const endTitreY = wrapText(g, cfg.direction || '', W / 2, 410, W - 76, 48);

  g.fillStyle = col;
  g.fillRect(88, endTitreY + 40, W - 176, 5);

  g.fillStyle = '#E6DEC8';
  g.font = '28px sans-serif';
  wrapText(g, cfg.sousTitre || '', W / 2, endTitreY + 110, W - 82, 40);

  g.fillStyle = '#181613';
  g.font = 'bold 22px sans-serif';
  g.fillText('PARCOURS DU MUSÉE', W / 2, H - 28, W - 64);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildKakemonos(group: THREE.Group, roomsById: Record<string, Room>): void {
  const specs = [
    {
      roomId: 'SAL-001',
      dx: -2.55,
      dz: 0.55,
      rotY: 0.22,
      couleur: '#D4A84F',
      direction: '← À GAUCHE · AILE MODERNE & CONTEMPORAINE',
      sousTitre: 'Acryliques, Papier, Estampes & Techniques Mixtes (Salles 8–11, 13–14, 16–18, 21–23)'
    },
    {
      roomId: 'SAL-001',
      dx: -1.25,
      dz: -1.05,
      rotY: 0.06,
      couleur: '#2E7D5B',
      direction: '↑ EN FACE · GRAND COULOIR EN CROIX & ART AFRICAIN',
      sousTitre:
        'Toutes les Galeries par le Grand Couloir : Peintures (2–24), Art Africain (25–40), Sculptures (41) & Masques (42)'
    },
    {
      roomId: 'SAL-001',
      dx: 2.55,
      dz: 0.55,
      rotY: -0.22,
      couleur: '#B84A39',
      direction: '→ À DROITE · PEINTURES CLASSIQUES & PAYSAGES',
      sousTitre: 'Maîtres Contemporains, Huiles, Gouaches & Photos (Salles 2–7, 12, 15, 19–20, 24)'
    }
  ];

  const matLaiton = new THREE.MeshStandardMaterial({ color: 0xb8985d, roughness: 0.3, metalness: 0.74 });
  const matMat = new THREE.MeshStandardMaterial({ color: 0x1e1d1b, roughness: 0.42, metalness: 0.58 });
  const matBois = new THREE.MeshStandardMaterial({ color: 0x5a4634, roughness: 0.7, metalness: 0.05 });

  for (const sp of specs) {
    const r = roomsById[sp.roomId];
    if (!r) continue;
    const kx = r.xM + Math.max(-r.wM * 0.42, Math.min(r.wM * 0.42, sp.dx));
    const kz = r.zM + Math.max(-r.dM * 0.42, Math.min(r.dM * 0.42, sp.dz));
    const grp = new THREE.Group();
    grp.position.set(kx, 0, kz);
    grp.rotation.y = sp.rotY;
    grp.userData = { type: 'kakemono-musee', roomId: r.id };

    const socle = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.36), matBois);
    socle.position.set(0, 0.025, 0);
    grp.add(socle);
    const plateau = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.03, 0.3), matLaiton);
    plateau.position.set(0, 0.065, 0);
    grp.add(plateau);

    [-0.28, 0.28].forEach((mx) => {
      const pole = new THREE.Mesh(new THREE.BoxGeometry(0.022, 2.08, 0.022), matMat);
      pole.position.set(mx, 1.1, 0);
      grp.add(pole);
    });

    const tex = textureKakemono(sp);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.58, 1.95),
      new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color(0x2a2620),
        roughness: 0.85
      })
    );
    face.position.set(0, 1.15, 0.02);
    grp.add(face);
    group.add(grp);
  }
}

export function texturePlaqueSalle(label: string): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const g = c.getContext('2d')!;
  g.fillStyle = '#1e1c19';
  g.fillRect(0, 0, 512, 160);
  g.strokeStyle = '#B8985D';
  g.lineWidth = 8;
  g.strokeRect(8, 8, 496, 144);
  g.fillStyle = '#F4EFE5';
  g.font = 'bold 48px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, 256, 80, 460);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function creerPlaqueAngleSalle(
  group: THREE.Group,
  room: Room,
  num: number,
  northOpenings: Array<{ start: number; end: number }> = []
): void {
  const tex = texturePlaqueSalle(`SALLE ${num}`);
  const hitDoor = (u: number) =>
    northOpenings.some((o) => u >= o.start - 0.45 && u <= o.end + 0.45);
  // Deux plaques lisibles (nord gauche + nord droite), jamais dans une ouverture de porte.
  ([-1, 1] as const).forEach((side) => {
    const defautU = side * (room.wM * 0.5 - 0.55);
    const candidats = [defautU, side * (room.wM * 0.5 - 3.75), side * 2.2];
    const uChoisi = candidats.find((u) => Math.abs(u) <= room.wM * 0.5 - 0.45 && !hitDoor(u));
    if (uChoisi === undefined) return;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.72, 0.28),
      new THREE.MeshBasicMaterial({ map: tex, fog: false })
    );
    mesh.position.set(room.xM + uChoisi, 1.72, room.minZ + 0.04);
    mesh.userData = { type: 'plaque-salle', roomId: room.id, num };
    group.add(mesh);
  });
}

/** Plan mural « VOUS ÊTES ICI » (hall + couloir). */
export function texturePlanMuralVousEtesIci(label: string, roomsHint: string): THREE.Texture {
  const W = 1024;
  const H = 680;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = '#181613';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#221E1A';
  g.fillRect(0, 0, W, 86);
  g.fillStyle = '#D4A84F';
  g.fillRect(0, 84, W, 4);
  g.strokeStyle = '#B8985D';
  g.lineWidth = 6;
  g.strokeRect(10, 10, W - 20, H - 20);
  g.fillStyle = '#FAF6ED';
  g.font = 'bold 26px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(`PLAN DU MUSÉE · ● VOUS ÊTES ICI : ${label}`, W / 2, 46, W - 48);
  // Carte schématique croix
  g.fillStyle = '#12100E';
  g.fillRect(60, 120, 520, 500);
  g.fillStyle = 'rgba(212,168,79,0.35)';
  g.fillRect(280, 140, 80, 460);
  g.fillRect(100, 320, 440, 70);
  g.fillStyle = '#F5D076';
  g.beginPath();
  g.arc(320, 480, 18, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#FAF6ED';
  g.font = 'bold 22px sans-serif';
  g.fillText('● VOUS ÊTES ICI', 320, 520);
  g.fillStyle = '#E6DEC8';
  g.font = '22px sans-serif';
  g.textAlign = 'left';
  const lines = roomsHint.split('\n');
  let y = 140;
  for (const line of lines) {
    g.fillText(line, 620, y, 360);
    y += 32;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function poserPlansVousEtesIci(group: THREE.Group, room: Room, label: string): void {
  const hint =
    'Hall → Grand Couloir N-S\nPeintures & Papiers (2–24)\nArt Africain (25–40, 42)\nSculptures (41)\n42 salles BAT-001';
  const tex = texturePlanMuralVousEtesIci(label, hint);
  // Mur Ouest + Est, grands panneaux face centre hall
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 1.5),
    new THREE.MeshBasicMaterial({ map: tex, fog: false })
  );
  mesh.position.set(room.minX + 0.07, 1.75, room.zM - 0.35);
  mesh.rotation.y = Math.PI / 2;
  mesh.userData = { type: 'plan-vous-etes-ici', roomId: room.id };
  group.add(mesh);
  const meshE = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 1.5),
    new THREE.MeshBasicMaterial({ map: tex.clone(), fog: false })
  );
  meshE.position.set(room.maxX - 0.07, 1.75, room.zM + 2.15);
  meshE.rotation.y = -Math.PI / 2;
  meshE.userData = { type: 'plan-vous-etes-ici', roomId: room.id };
  group.add(meshE);
}

export function textureFronton(titre: string): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 192;
  const g = c.getContext('2d')!;
  g.fillStyle = '#1a1816';
  g.fillRect(0, 0, 768, 192);
  g.strokeStyle = '#E2C68D';
  g.lineWidth = 6;
  g.strokeRect(10, 10, 748, 172);
  g.fillStyle = '#F4EFE5';
  g.font = 'bold 34px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  wrapText(g, titre, 384, 96, 700, 40);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function creerFrontonPorte(
  group: THREE.Group,
  room: Room,
  orient: 'north' | 'south' | 'east' | 'west',
  uCenter: number,
  doorH: number,
  titre: string
): void {
  const tex = textureFronton(titre);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.55, 0.32),
    new THREE.MeshBasicMaterial({ map: tex, fog: false })
  );
  let x = room.xM;
  let z = room.zM;
  if (orient === 'north') {
    x = room.xM + uCenter;
    z = room.minZ + 0.04;
  } else if (orient === 'south') {
    x = room.xM + uCenter;
    z = room.maxZ - 0.04;
    mesh.rotation.y = Math.PI;
  } else if (orient === 'east') {
    x = room.maxX - 0.04;
    z = room.zM + uCenter;
    mesh.rotation.y = -Math.PI / 2;
  } else {
    x = room.minX + 0.04;
    z = room.zM + uCenter;
    mesh.rotation.y = Math.PI / 2;
  }
  mesh.position.set(x, doorH + 0.28, z);
  group.add(mesh);
}

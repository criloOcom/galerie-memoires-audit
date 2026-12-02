/**
 * BAT-003 — Le Palais-Atrium (V3). Architecture distincte : atrium, colonnes, comptoir, médaillon.
 */
import * as THREE from 'three';
import type { Room } from '../types';

function textureKakemonoPalais(cfg: { titre: string; corps: string; couleur: string }): THREE.Texture {
  const W = 512;
  const H = 1280;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = '#1a1814';
  g.fillRect(0, 0, W, H);
  g.fillStyle = cfg.couleur;
  g.fillRect(0, 0, W, 220);
  g.fillRect(0, H - 48, W, 48);
  g.strokeStyle = '#B8985D';
  g.lineWidth = 6;
  g.strokeRect(16, 20, W - 32, H - 40);
  g.fillStyle = '#1a1814';
  g.font = 'bold 28px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('PALAIS-ATRIUM', W / 2, 70, W - 48);
  g.font = 'bold 72px Georgia, serif';
  g.fillText(cfg.titre.charAt(0) === '←' || cfg.titre.charAt(0) === '→' || cfg.titre.charAt(0) === '↑' ? cfg.titre.charAt(0) : '↑', W / 2, 150);
  g.fillStyle = '#FAF6ED';
  g.font = 'bold 34px Georgia, serif';
  const words = cfg.titre.split(/\s+/);
  let line = '';
  let y = 320;
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (g.measureText(t).width > W - 64 && line) {
      g.fillText(line, W / 2, y, W - 64);
      line = w;
      y += 44;
    } else line = t;
  }
  if (line) {
    g.fillText(line, W / 2, y, W - 64);
    y += 56;
  }
  g.fillStyle = cfg.couleur;
  g.fillRect(80, y, W - 160, 4);
  g.fillStyle = '#E6DEC8';
  g.font = '26px sans-serif';
  const corps = cfg.corps.split(/\s+/);
  line = '';
  y += 60;
  for (const w of corps) {
    const t = line ? `${line} ${w}` : w;
    if (g.measureText(t).width > W - 72 && line) {
      g.fillText(line, W / 2, y, W - 72);
      line = w;
      y += 36;
    } else line = t;
  }
  if (line) g.fillText(line, W / 2, y, W - 72);
  g.fillStyle = '#1a1814';
  g.font = 'bold 20px sans-serif';
  g.fillText('MÉMOIRES · V3', W / 2, H - 24);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function construireArchitecturePalais(group: THREE.Group, room: Room): void {
  const mats = {
    stone: new THREE.MeshStandardMaterial({ color: 0xd8c7a8, roughness: 0.78, metalness: 0.02 }),
    walnut: new THREE.MeshStandardMaterial({ color: 0x503522, roughness: 0.58, metalness: 0.04 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xb99550, roughness: 0.36, metalness: 0.72 }),
    oak: new THREE.MeshStandardMaterial({ color: 0x9a7045, roughness: 0.62, metalness: 0.02 }),
    linen: new THREE.MeshStandardMaterial({ color: 0xd6c7a9, roughness: 0.96, metalness: 0 }),
    plaster: new THREE.MeshStandardMaterial({ color: 0xe7dece, roughness: 0.92, metalness: 0 })
  };

  const addBox = (
    lx: number,
    y: number,
    lz: number,
    sx: number,
    sy: number,
    sz: number,
    mat: THREE.Material,
    type: string
  ) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    m.position.set(room.xM + lx, y, room.zM + lz);
    m.userData = { type, roomId: room.id, batimentId: 'BAT-003' };
    group.add(m);
  };
  const addCyl = (lx: number, y: number, lz: number, r: number, h: number, mat: THREE.Material, type: string) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), mat);
    m.position.set(room.xM + lx, y, room.zM + lz);
    m.userData = { type, roomId: room.id };
    group.add(m);
  };

  // Corniche périphérique
  const cy = room.hM - 0.05;
  addBox(0, cy, -room.dM * 0.5 + 0.04, room.wM - 0.04, 0.08, 0.08, mats.stone, 'v3-corniche');
  addBox(0, cy, room.dM * 0.5 - 0.04, room.wM - 0.04, 0.08, 0.08, mats.stone, 'v3-corniche');

  if (room.id === 'V3P-001') {
    // Verrière atrium
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(room.wM * 0.55, room.dM * 0.55),
      new THREE.MeshBasicMaterial({ color: 0xfff6e8 })
    );
    glow.rotation.x = Math.PI / 2;
    glow.position.set(room.xM, room.hM - 0.04, room.zM);
    glow.userData = { type: 'v3-verriere', roomId: room.id };
    group.add(glow);

    // Médaillon sol
    const disk = new THREE.Mesh(new THREE.CircleGeometry(0.72, 40), mats.brass);
    disk.rotation.x = -Math.PI / 2;
    disk.position.set(room.xM, 0.012, room.zM);
    disk.userData = { type: 'v3-medaillon-laiton', roomId: room.id };
    group.add(disk);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(0.55, 40), mats.stone);
    inner.rotation.x = -Math.PI / 2;
    inner.position.set(room.xM, 0.014, room.zM);
    group.add(inner);

    // Comptoir d’accueil
    addBox(0, 0.48, -2.25, 2.85, 0.88, 0.78, mats.walnut, 'v3-comptoir-accueil');
    addBox(0, 0.96, -2.25, 3.05, 0.08, 0.9, mats.stone, 'v3-plateau-comptoir');
    addBox(0, 1.08, -2.25, 2.45, 0.035, 0.04, mats.brass, 'v3-filet-laiton');

    // Kakémonos lisibles (texte), pas un lin vierge
    const kakes = [
      {
        x: -3.15,
        titre: '← GALERIES OUEST · ARTS D’AFRIQUE',
        corps: 'Galerie des Arts d’Afrique, Alcôve des Matières & Salon des Dialogues',
        couleur: '#2E7D5B'
      },
      {
        x: 3.15,
        titre: '→ GALERIES EST · SCULPTURES',
        corps: 'Galerie des Sculptures, Alcôve du Levant & Salon des Couleurs',
        couleur: '#B84A39'
      }
    ];
    for (const k of kakes) {
      addBox(k.x, 0.12, -1.85, 1.25, 0.18, 0.42, mats.walnut, 'v3-pied-kakemono');
      addBox(k.x, 2.62, -1.85, 1.12, 0.06, 0.12, mats.brass, 'v3-barre-kakemono');
      const map = textureKakemonoPalais({ titre: k.titre, corps: k.corps, couleur: k.couleur });
      const face = new THREE.Mesh(
        new THREE.PlaneGeometry(1.05, 2.35),
        new THREE.MeshStandardMaterial({
          map,
          emissiveMap: map,
          emissive: new THREE.Color(0x554c40),
          roughness: 0.85
        })
      );
      face.position.set(room.xM + k.x, 1.35, room.zM - 1.82);
      face.userData = { type: 'v3-kakemono-accueil', roomId: room.id };
      group.add(face);
    }

    // Colonnes hall
    ([-1, 1] as const).forEach((sx) => {
      ([-1, 1] as const).forEach((sz) => {
        const colX = sx * (room.wM * 0.5 - 0.72);
        const colZ = sz * (room.dM * 0.5 - 0.72);
        addCyl(colX, room.hM * 0.48, colZ, 0.13, room.hM - 0.35, mats.stone, 'v3-colonne-hall');
        addCyl(colX, room.hM - 0.22, colZ, 0.19, 0.12, mats.brass, 'v3-chapiteau');
      });
    });
    return;
  }

  if (room.id === 'V3P-002') {
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(room.wM * 0.5, room.dM * 0.45),
      new THREE.MeshBasicMaterial({ color: 0xfff8ee })
    );
    glow.rotation.x = Math.PI / 2;
    glow.position.set(room.xM, room.hM - 0.04, room.zM);
    group.add(glow);
    for (let rib = -2; rib <= 2; rib++) {
      addBox(rib * 0.72, room.hM - 0.34, 0, 0.055, 0.1, room.dM - 1.24, mats.oak, 'v3-nervure-chene');
    }
    return;
  }

  if (room.id === 'V3P-004') {
    ([-1, 1] as const).forEach((sx) => {
      ([-1, 1] as const).forEach((sz) => {
        const px = sx * (room.wM * 0.5 - 0.34);
        const pz = sz * (room.dM * 0.5 - 0.34);
        addBox(px, room.hM * 0.48, pz, 0.18, room.hM - 0.42, 0.18, mats.stone, 'v3-pilastre');
        addBox(px, room.hM - 0.2, pz, 0.3, 0.12, 0.3, mats.brass, 'v3-chapiteau-pilastre');
      });
    });
    return;
  }

  // Autres salles : pilastres d’angle
  const body = room.id === 'V3P-005' || room.id === 'V3P-008' ? mats.walnut : mats.oak;
  ([-1, 1] as const).forEach((sx) => {
    ([-1, 1] as const).forEach((sz) => {
      const px = sx * (room.wM * 0.5 - 0.28);
      const pz = sz * (room.dM * 0.5 - 0.28);
      addBox(px, room.hM * 0.48, pz, 0.16, room.hM - 0.4, 0.16, body, 'v3-pilastre-angle');
      addBox(px, room.hM - 0.18, pz, 0.26, 0.1, 0.26, mats.brass, 'v3-chapiteau-angle');
    });
  });
  addBox(0, room.hM - 0.12, 0, Math.max(1.2, room.wM - 2.4), 0.07, Math.max(1.2, room.dM - 2.4), mats.plaster, 'v3-plafond-panneau');
}

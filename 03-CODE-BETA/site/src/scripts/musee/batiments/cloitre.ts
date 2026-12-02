/**
 * BAT-004 — Le Cloître Doré (V4).
 * Port de construireArchitectureV4 + creerTextureRoseCloitre (5dbef76).
 */
import * as THREE from 'three';
import type { Room } from '../types';

export function creerTextureRoseCloitre(): THREE.Texture {
  const N = 512;
  const c = document.createElement('canvas');
  c.width = N;
  c.height = N;
  const g = c.getContext('2d')!;
  const cx = N / 2;
  const cy = N / 2;
  g.clearRect(0, 0, N, N);
  g.fillStyle = 'rgba(224, 208, 168, 0.94)';
  g.beginPath();
  g.arc(cx, cy, 236, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#9C7836';
  g.lineWidth = 10;
  g.beginPath();
  g.arc(cx, cy, 228, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = '#C9A45C';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(cx, cy, 182, 0, Math.PI * 2);
  g.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(a) * 176, cy + Math.sin(a) * 176);
    g.strokeStyle = i % 2 === 0 ? '#7B5C28' : '#B08F4A';
    g.lineWidth = i % 2 === 0 ? 6 : 3;
    g.stroke();
  }
  g.fillStyle = '#3B2B1C';
  g.beginPath();
  g.arc(cx, cy, 16, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#6E5020';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 19px Georgia, serif';
  g.fillText('LE CLOÎTRE DORÉ · MÉMOIRES', cx, cy - 96);
  g.font = 'bold 17px sans-serif';
  g.fillText('AILE DES MAÎTRES', cx, 40);
  g.fillText('PORTES DORÉES', cx, N - 40);
  g.fillText('AFRIQUE DE L’OUEST', cx + 128, cy);
  g.fillText('SCULPTURES', cx - 128, cy);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function construireArchitectureCloitre(group: THREE.Group, room: Room): void {
  const matPierre = new THREE.MeshStandardMaterial({ color: 0xe6d3a4, roughness: 0.7, metalness: 0.03 });
  const matNoyer = new THREE.MeshStandardMaterial({ color: 0x52392a, roughness: 0.58, metalness: 0.05 });
  const matLaiton = new THREE.MeshStandardMaterial({ color: 0xc29e53, roughness: 0.32, metalness: 0.72 });
  const matTerre = new THREE.MeshStandardMaterial({ color: 0xa85a35, roughness: 0.82, metalness: 0.02 });
  const matFeuille = new THREE.MeshStandardMaterial({ color: 0x4d6b35, roughness: 0.88, metalness: 0.02 });

  if (room.id === 'V4P-001') {
    const med = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 3.6),
      new THREE.MeshStandardMaterial({
        map: creerTextureRoseCloitre(),
        transparent: true,
        roughness: 0.4,
        metalness: 0.36,
        depthWrite: false
      })
    );
    med.rotation.x = -Math.PI / 2;
    med.position.set(room.xM, 0.005, room.zM - 0.9);
    med.userData = { type: 'v4-rose-des-vents', roomId: room.id };
    group.add(med);
    [-1, 1].forEach((sx) => {
      const px = room.xM + sx * (room.wM * 0.5 - 0.55);
      const pz = room.zM + 0.9;
      const jarre = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.46, 20), matTerre);
      jarre.position.set(px, 0.23, pz);
      group.add(jarre);
      const buis = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), matFeuille);
      buis.position.set(px, 0.58, pz);
      group.add(buis);
    });
    return;
  }

  if (room.id === 'V4P-012') {
    const vasque = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, 0.52, 8), matPierre);
    vasque.position.set(room.xM, 0.26, room.zM);
    vasque.userData = { type: 'v4-vasque-cloitre', roomId: room.id };
    group.add(vasque);
    const margelle = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.1, 8, 1, true), matNoyer);
    margelle.position.set(room.xM, 0.56, room.zM);
    group.add(margelle);
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.34, 10), matLaiton);
    jet.position.set(room.xM, 0.7, room.zM);
    group.add(jet);

    // Quatre orangers bien visibles depuis la baie sud (rapprochés du centre)
    (
      [
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1]
      ] as number[][]
    ).forEach(([sx, sz]) => {
      const px = room.xM + sx * 2.15;
      const pz = room.zM + sz * 2.05;
      const jarre = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.56, 18), matTerre);
      jarre.position.set(px, 0.28, pz);
      group.add(jarre);
      const tronc = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.85, 10), matNoyer);
      tronc.position.set(px, 0.98, pz);
      group.add(tronc);
      const c1 = new THREE.Mesh(new THREE.SphereGeometry(0.58, 14, 12), matFeuille);
      c1.position.set(px, 1.62, pz);
      group.add(c1);
      const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), matFeuille);
      c2.position.set(px + sx * 0.22, 1.95, pz + sz * 0.16);
      group.add(c2);
    });

    (
      [
        [-3.4, -room.dM * 0.5 + 0.34],
        [3.4, -room.dM * 0.5 + 0.34],
        [-3.4, room.dM * 0.5 - 0.34],
        [3.4, room.dM * 0.5 - 0.34],
        [room.wM * 0.5 - 0.34, -2.6],
        [room.wM * 0.5 - 0.34, 2.6],
        [-room.wM * 0.5 + 0.34, -2.6],
        [-room.wM * 0.5 + 0.34, 2.6]
      ] as number[][]
    ).forEach(([lx, lz]) => {
      const fust = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.095, room.hM - 0.22, 10),
        matPierre
      );
      fust.position.set(room.xM + lx, (room.hM - 0.22) / 2, room.zM + lz);
      group.add(fust);
      const chap = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.26), matLaiton);
      chap.position.set(room.xM + lx, room.hM - 0.26, room.zM + lz);
      group.add(chap);
    });
    return;
  }

  const galeries: Record<string, 1> = { 'V4P-004': 1, 'V4P-005': 1, 'V4P-006': 1, 'V4P-007': 1 };
  if (galeries[room.id]) {
    const petit = Math.min(room.wM, room.dM);
    const grand = Math.max(room.wM, room.dM);
    const alongX = room.wM >= room.dM;
    const yC = room.hM - 0.1;
    const n = Math.max(2, Math.min(6, Math.floor(grand / 2.2)));
    for (let ti = 1; ti <= n; ti++) {
      const tPos = -grand / 2 + (ti * grand) / (n + 1);
      const travers = new THREE.Mesh(
        new THREE.BoxGeometry(alongX ? 0.16 : petit - 0.1, 0.12, alongX ? petit - 0.1 : 0.16),
        matPierre
      );
      travers.position.set(alongX ? room.xM + tPos : room.xM, yC, alongX ? room.zM : room.zM + tPos);
      group.add(travers);
    }
    const lisse = new THREE.Mesh(
      new THREE.BoxGeometry(alongX ? grand - 0.06 : 0.14, 0.1, alongX ? 0.14 : grand - 0.06),
      matLaiton
    );
    lisse.position.set(room.xM, yC + 0.11, room.zM);
    group.add(lisse);
    return;
  }

  // Pavillons & salons : corniches pierre dorée
  const corY = room.hM - 0.1;
  const corN = new THREE.Mesh(new THREE.BoxGeometry(room.wM - 0.04, 0.1, 0.08), matPierre);
  corN.position.set(room.xM, corY, room.zM - room.dM * 0.5 + 0.05);
  group.add(corN);
  const corS = new THREE.Mesh(new THREE.BoxGeometry(room.wM - 0.04, 0.1, 0.08), matPierre);
  corS.position.set(room.xM, corY, room.zM + room.dM * 0.5 - 0.05);
  group.add(corS);
}

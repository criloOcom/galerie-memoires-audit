/**
 * Éclairage de galerie lisible (mode jour) + caissons / bandeaux lumineux.
 */
import * as THREE from 'three';
import type { Room } from './types';

export function createGalleryLights(scene: THREE.Scene): {
  hemi: THREE.HemisphereLight;
  key: THREE.DirectionalLight;
  fill: THREE.DirectionalLight;
  setDayMode: (day: boolean) => void;
} {
  scene.background = new THREE.Color('#e8e2d6');
  // Fog lointain : laisse SAL-042 (-106,6 m) lisible depuis le hall et à mi-couloir
  scene.fog = new THREE.Fog('#d8d2c7', 26, 148);

  const hemi = new THREE.HemisphereLight(0xfffdf8, 0x9a938a, 1.0);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xfffdf8, 1.0);
  key.position.set(6, 14, 4);
  scene.add(key);

  const fill = new THREE.DirectionalLight(0xdde6f2, 0.35);
  fill.position.set(-8, 6, -6);
  scene.add(fill);

  // Spot chaud local : lit le tapis / parquet en Clair-Obscur sans « cube noir »
  const warm = new THREE.PointLight(0xffb060, 0, 28, 1.6);
  warm.position.set(0, 3.2, 2);
  scene.add(warm);

  const setDayMode = (day: boolean) => {
    // Jour clair vs Clair-Obscur : salle sombre, encore lisible (pas un cube noir)
    scene.background = new THREE.Color(day ? '#d8d2c7' : '#0a0705');
    scene.fog = new THREE.Fog(day ? '#d8d2c7' : '#1a120c', day ? 26 : 12, day ? 148 : 80);
    hemi.color.set(day ? 0xfffdf8 : 0xc88850);
    hemi.groundColor.set(day ? 0x9a938a : 0x1a1008);
    hemi.intensity = day ? 1.0 : 0.45;
    key.color.set(day ? 0xfffdf8 : 0xffa040);
    key.intensity = day ? 1.0 : 0.8;
    key.position.set(day ? 6 : 0.5, day ? 14 : 4.2, day ? 4 : 1.2);
    fill.color.set(day ? 0xdde6f2 : 0x402010);
    fill.intensity = day ? 0.35 : 0.2;
    warm.intensity = day ? 0 : 2.2;
    warm.position.set(0, 3.0, 1.5);
  };

  return { hemi, key, fill, setDayMode };
}

/** Plafond à caissons lumineux (hall / salles) ou bandeau (couloir). */
export function buildCeilingLighting(room: Room): THREE.Group {
  const grp = new THREE.Group();
  grp.userData = { type: 'eclairage-plafond', roomId: room.id };

  if (room.estCouloir) {
    // Musée blanc : profils clairs et luminaires courts espacés (fini la lame continue)
    const matProfil = new THREE.MeshStandardMaterial({
      color: 0xe9e5dc,
      roughness: 0.55,
      metalness: 0.05
    });
    const matBandeau = new THREE.MeshBasicMaterial({ color: 0xfffdf7 });
    matBandeau.userData.glowDay = true;
    const yC = room.hM - 0.03;
    const poses = (longueur: number): number[] => {
      const pas = 3.2;
      const n = Math.max(1, Math.round(longueur / pas));
      const out: number[] = [];
      for (let i = 0; i < n; i++) out.push(-longueur / 2 + (i + 0.5) * (longueur / n));
      return out;
    };
    if (room.corridorAxe === 'NS' || room.corridorAxe === 'CROISEE') {
      for (const u of poses(room.dM)) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 1.5), matProfil);
        b.position.set(room.xM, yC, room.zM + u);
        grp.add(b);
        const l = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 1.42), matBandeau);
        l.position.set(room.xM, yC - 0.02, room.zM + u);
        grp.add(l);
      }
    }
    if (room.corridorAxe === 'EO' || room.corridorAxe === 'CROISEE') {
      for (const u of poses(room.wM)) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.04, 0.46), matProfil);
        b.position.set(room.xM + u, yC, room.zM);
        grp.add(b);
        const l = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.02, 0.3), matBandeau);
        l.position.set(room.xM + u, yC - 0.02, room.zM);
        grp.add(l);
      }
    }
    return grp;
  }

  const matCaisson = new THREE.MeshStandardMaterial({
    color: 0xebe6dc,
    roughness: 0.72,
    metalness: 0.04
  });
  const matGlow = new THREE.MeshBasicMaterial({ color: 0xfffdf8 });
  matGlow.userData.glowDay = true;
  const matBronze = new THREE.MeshStandardMaterial({
    color: 0x3b332b,
    roughness: 0.52,
    metalness: 0.35
  });

  const wVer = Math.max(2.0, room.wM * 0.72);
  const dVer = Math.max(2.0, room.dM * 0.72);
  const yBeam = room.hM - 0.085;
  const beamH = 0.17;

  [-dVer * 0.5, -dVer * 0.18, dVer * 0.18, dVer * 0.5].forEach((bz, idx) => {
    const bw = idx === 0 || idx === 3 ? 0.22 : 0.16;
    const b = new THREE.Mesh(new THREE.BoxGeometry(wVer + 0.22, beamH, bw), matCaisson);
    b.position.set(room.xM, yBeam, room.zM + bz);
    grp.add(b);
  });
  [-wVer * 0.5, -wVer * 0.18, wVer * 0.18, wVer * 0.5].forEach((bx, idx) => {
    const bw = idx === 0 || idx === 3 ? 0.22 : 0.16;
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, beamH, dVer + 0.22), matCaisson);
    b.position.set(room.xM + bx, yBeam, room.zM);
    grp.add(b);
  });

  // Panneaux lumineux dans les caissons
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(wVer * 0.7, dVer * 0.7), matGlow);
  glow.rotation.x = Math.PI / 2;
  glow.position.set(room.xM, room.hM - 0.02, room.zM);
  grp.add(glow);

  [-dVer * 0.18, dVer * 0.18].forEach((bz) => {
    const lb = new THREE.Mesh(new THREE.BoxGeometry(wVer, 0.016, 0.032), matBronze);
    lb.position.set(room.xM, room.hM - beamH - 0.006, room.zM + bz);
    grp.add(lb);
  });

  return grp;
}

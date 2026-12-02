/**
 * BAT-002 — La Rotonde & Salons d’Art (V2).
 * Port de construireArchitectureRotonde + creerTextureBoussoleRotonde (5dbef76).
 */
import * as THREE from 'three';
import type { Room } from '../types';

export function creerTextureBoussoleRotonde(): THREE.Texture {
  const N = 512;
  const c = document.createElement('canvas');
  c.width = N;
  c.height = N;
  const g = c.getContext('2d')!;
  const cx = N / 2;
  const cy = N / 2;
  g.clearRect(0, 0, N, N);
  g.fillStyle = 'rgba(216, 198, 162, 0.92)';
  g.beginPath();
  g.arc(cx, cy, 240, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#9C7836';
  g.lineWidth = 8;
  g.beginPath();
  g.arc(cx, cy, 232, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = '#B89550';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(cx, cy, 186, 0, Math.PI * 2);
  g.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(a) * 170, cy + Math.sin(a) * 170);
    g.strokeStyle = '#7B5C28';
    g.lineWidth = 5;
    g.stroke();
  }
  g.fillStyle = '#3B2B1C';
  g.beginPath();
  g.arc(cx, cy, 22, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#6E5020';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 20px Georgia, serif';
  g.fillText('LA ROTONDE · MÉMOIRES', cx, cy - 62);
  g.font = 'bold 17px sans-serif';
  g.fillText('NORD · MAÎTRES & HUILES', cx, 42);
  g.fillText('SUD · ENTRÉE', cx, N - 42);
  g.fillText('EST · ART AFRICAIN', cx + 104, cy);
  g.fillText('OUEST · SCULPTURES', cx - 104, cy);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function construireArchitectureRotonde(group: THREE.Group, room: Room): void {
  const matTravertin = new THREE.MeshStandardMaterial({ color: 0xdccdb0, roughness: 0.72, metalness: 0.03 });
  const matNoyer = new THREE.MeshStandardMaterial({ color: 0x4f3622, roughness: 0.56, metalness: 0.06 });
  const matLaiton = new THREE.MeshStandardMaterial({ color: 0xc29e53, roughness: 0.34, metalness: 0.68 });

  if (room.id === 'ROT-001') {
    const panW = 3.85;
    const panDepth = 0.42;
    const cornerDistX = room.wM * 0.5 - 1.38;
    const cornerDistZ = room.dM * 0.5 - 1.38;
    (
      [
        { sx: 1, sz: -1, ry: -Math.PI / 4 },
        { sx: -1, sz: -1, ry: Math.PI / 4 },
        { sx: 1, sz: 1, ry: Math.PI / 4 },
        { sx: -1, sz: 1, ry: -Math.PI / 4 }
      ] as const
    ).forEach((cSpec, idx) => {
      const cx = room.xM + cSpec.sx * cornerDistX;
      const cz = room.zM + cSpec.sz * cornerDistZ;
      const pan = new THREE.Mesh(new THREE.BoxGeometry(panW, room.hM, panDepth), matTravertin);
      pan.position.set(cx, room.hM * 0.5, cz);
      pan.rotation.y = cSpec.ry;
      pan.userData = { type: 'rotonde-pan-octogonal', roomId: room.id };
      group.add(pan);
      const pl = new THREE.Mesh(new THREE.BoxGeometry(panW + 0.04, 0.14, panDepth + 0.04), matNoyer);
      pl.position.set(cx, 0.07, cz);
      pl.rotation.y = cSpec.ry;
      group.add(pl);
      const cor = new THREE.Mesh(new THREE.BoxGeometry(panW + 0.06, 0.12, panDepth + 0.06), matTravertin);
      cor.position.set(cx, room.hM - 0.06, cz);
      cor.rotation.y = cSpec.ry;
      group.add(cor);
      // Habillage : œuvre peinte sur la face intérieure (plus de cloison beige vide)
      const mural = document.createElement('canvas');
      mural.width = 512;
      mural.height = 640;
      const mg = mural.getContext('2d')!;
      const hues = [28, 195, 145, 220];
      const hue = hues[idx % hues.length];
      const grd = mg.createLinearGradient(0, 0, 512, 640);
      grd.addColorStop(0, `hsl(${hue} 48% 46%)`);
      grd.addColorStop(0.55, `hsl(${(hue + 28) % 360} 40% 32%)`);
      grd.addColorStop(1, `hsl(${(hue + 55) % 360} 36% 22%)`);
      mg.fillStyle = grd;
      mg.fillRect(0, 0, 512, 640);
      mg.fillStyle = 'rgba(255,245,220,0.14)';
      mg.beginPath();
      mg.arc(180 + idx * 40, 220, 120, 0, Math.PI * 2);
      mg.fill();
      mg.fillStyle = 'rgba(20,16,12,0.35)';
      mg.fillRect(36, 520, 440, 72);
      mg.fillStyle = '#F7F0E4';
      mg.font = 'bold 28px Georgia, serif';
      mg.textAlign = 'center';
      mg.fillText('Salon Rotonde', 256, 562);
      const texM = new THREE.CanvasTexture(mural);
      texM.colorSpace = THREE.SRGBColorSpace;
      const cadre = new THREE.Mesh(
        new THREE.BoxGeometry(2.35, 2.85, 0.06),
        new THREE.MeshStandardMaterial({ color: 0x2b2118, roughness: 0.55, metalness: 0.12 })
      );
      const toile = new THREE.Mesh(
        new THREE.PlaneGeometry(2.15, 2.65),
        new THREE.MeshStandardMaterial({ map: texM, roughness: 0.86 })
      );
      toile.position.z = 0.04;
      const art = new THREE.Group();
      art.add(cadre);
      art.add(toile);
      // Face intérieure : vers le centre de la rotonde
      const inward = Math.atan2(room.xM - cx, room.zM - cz);
      art.position.set(cx + Math.sin(inward) * (panDepth * 0.5 + 0.04), 1.7, cz + Math.cos(inward) * (panDepth * 0.5 + 0.04));
      art.rotation.y = inward;
      art.userData = { type: 'rotonde-pan-oeuvre', roomId: room.id };
      group.add(art);
    });

    // Oculus plus lisible (tambour bas + anneau laiton + vitre claire)
    const tambR = Math.min(room.wM, room.dM) * 0.38;
    const tambour = new THREE.Mesh(
      new THREE.CylinderGeometry(tambR, tambR * 1.06, 0.42, 32, 1, true),
      matTravertin
    );
    tambour.position.set(room.xM, room.hM - 0.28, room.zM);
    tambour.userData = { type: 'rotonde-oculus', roomId: room.id };
    group.add(tambour);
    const anneau = new THREE.Mesh(
      new THREE.TorusGeometry(tambR * 0.82, 0.06, 12, 48),
      matLaiton
    );
    anneau.rotation.x = Math.PI / 2;
    anneau.position.set(room.xM, room.hM - 0.08, room.zM);
    group.add(anneau);
    const vitre = new THREE.Mesh(
      new THREE.CircleGeometry(tambR * 0.8, 32),
      new THREE.MeshBasicMaterial({ color: 0xfff4dc, transparent: true, opacity: 0.92, side: THREE.DoubleSide })
    );
    vitre.rotation.x = -Math.PI / 2;
    vitre.position.set(room.xM, room.hM - 0.04, room.zM);
    group.add(vitre);
    // Halo lumineux sous l’oculus
    const halo = new THREE.Mesh(
      new THREE.CircleGeometry(tambR * 0.95, 32),
      new THREE.MeshBasicMaterial({ color: 0xffe9c4, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.set(room.xM, room.hM - 0.5, room.zM);
    group.add(halo);

    const medaillon = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 3.8),
      new THREE.MeshStandardMaterial({
        map: creerTextureBoussoleRotonde(),
        transparent: true,
        roughness: 0.42,
        metalness: 0.38,
        depthWrite: false
      })
    );
    medaillon.rotation.x = -Math.PI / 2;
    medaillon.position.set(room.xM, 0.005, room.zM);
    medaillon.userData = { type: 'rotonde-boussole-sol', roomId: room.id };
    group.add(medaillon);

    // Grande cloison centrale habillée (vue depuis l’entrée) — jamais un carré noir
    const cloisonCanvas = document.createElement('canvas');
    cloisonCanvas.width = 768;
    cloisonCanvas.height = 960;
    const cg = cloisonCanvas.getContext('2d')!;
    const cgrd = cg.createLinearGradient(0, 0, 768, 960);
    cgrd.addColorStop(0, '#5a8fb0');
    cgrd.addColorStop(0.4, '#d4b07a');
    cgrd.addColorStop(0.7, '#3d6a4a');
    cgrd.addColorStop(1, '#c4784a');
    cg.fillStyle = cgrd;
    cg.fillRect(0, 0, 768, 960);
    cg.fillStyle = 'rgba(255,248,230,0.25)';
    cg.beginPath();
    cg.ellipse(390, 360, 200, 240, 0.25, 0, Math.PI * 2);
    cg.fill();
    cg.strokeStyle = '#B8985D';
    cg.lineWidth = 18;
    cg.strokeRect(24, 24, 720, 912);
    cg.fillStyle = 'rgba(24,18,12,0.45)';
    cg.fillRect(56, 790, 656, 110);
    cg.fillStyle = '#FAF6ED';
    cg.font = 'bold 34px Georgia, serif';
    cg.textAlign = 'center';
    cg.fillText('Rotonde · Accueil des collections', 384, 855);
    const cloisonTex = new THREE.CanvasTexture(cloisonCanvas);
    cloisonTex.colorSpace = THREE.SRGBColorSpace;
    const cloison = new THREE.Group();
    const cadre = new THREE.Mesh(
      new THREE.BoxGeometry(3.45, 3.65, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xc9b07a, roughness: 0.4, metalness: 0.35 })
    );
    cloison.add(cadre);
    const faceS = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 3.4),
      new THREE.MeshBasicMaterial({ map: cloisonTex, fog: false, side: THREE.DoubleSide })
    );
    faceS.position.z = 0.05;
    cloison.add(faceS);
    const faceN = faceS.clone();
    faceN.position.z = -0.05;
    cloison.add(faceN);
    // Décalée vers le nord + légèrement à l’est : l’entrée sud voit la pièce, pas un mur plein
    cloison.position.set(room.xM + 1.1, 1.85, room.minZ + Math.min(2.4, room.dM * 0.28));
    cloison.userData = { type: 'rotonde-cloison-centrale', roomId: room.id };
    group.add(cloison);
    return;
  }

  const trimY = room.hM - 0.045;
  const corN = new THREE.Mesh(new THREE.BoxGeometry(room.wM - 0.04, 0.09, 0.08), matTravertin);
  corN.position.set(room.xM, trimY, room.zM - room.dM * 0.5 + 0.04);
  group.add(corN);
  const corS = new THREE.Mesh(new THREE.BoxGeometry(room.wM - 0.04, 0.09, 0.08), matTravertin);
  corS.position.set(room.xM, trimY, room.zM + room.dM * 0.5 - 0.04);
  group.add(corS);
}

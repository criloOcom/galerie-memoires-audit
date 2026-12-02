/**
 * Textures procédurales canvas — parquet, enduit, tapis d’allée, ruban de guidage.
 * Aucun CDN, aucune image externe.
 */
import * as THREE from 'three';

const cache = new Map<string, THREE.Texture>();

function finish(tex: THREE.Texture): THREE.Texture {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function cached(key: string, build: () => THREE.Texture): THREE.Texture {
  const hit = cache.get(key);
  if (hit) return hit;
  const tex = finish(build());
  cache.set(key, tex);
  return tex;
}

/** Parquet bois clair (planchers du hall et des salles). */
export function textureParquetClair(): THREE.Texture {
  return cached('parquetClair', () => {
    const W = 512;
    const H = 512;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d')!;
    g.fillStyle = '#e4d4b4';
    g.fillRect(0, 0, W, H);
    const plankH = 36;
    for (let y = 0; y < H; y += plankH) {
      const row = Math.floor(y / plankH);
      for (let x = -80; x < W + 80; x += 118) {
        const ox = x + (row % 2 === 0 ? 0 : 59);
        const tone = 210 + ((row * 17 + Math.floor(ox / 13)) % 28);
        g.fillStyle = `rgb(${tone},${tone - 18},${tone - 48})`;
        g.fillRect(ox, y + 1, 114, plankH - 3);
        g.strokeStyle = 'rgba(120,90,50,0.18)';
        g.strokeRect(ox + 0.5, y + 1.5, 113, plankH - 4);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.repeat.set(4, 4);
    return tex;
  });
}

/** Enduit mural galerie (murs texturés). */
export function textureEnduitMur(): THREE.Texture {
  return cached('enduitMur', () => {
    const W = 512;
    const H = 512;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d')!;
    g.fillStyle = '#efe9df';
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 9000; i++) {
      const x = Math.random() * W;
      const y = Math.random() * H;
      const a = 0.015 + Math.random() * 0.04;
      g.fillStyle = `rgba(140,120,95,${a})`;
      g.fillRect(x, y, 1.5, 1.5);
    }
    g.fillStyle = 'rgba(255,255,255,0.08)';
    g.fillRect(0, 0, W, 8);
    const tex = new THREE.CanvasTexture(c);
    tex.repeat.set(2, 2);
    return tex;
  });
}

/** Plafond clair (caissons / bandeaux). */
export function texturePlafondClair(): THREE.Texture {
  return cached('plafondClair', () => {
    const W = 256;
    const H = 256;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d')!;
    g.fillStyle = '#f4efe6';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(180,160,130,0.25)';
    g.lineWidth = 4;
    g.strokeRect(18, 18, W - 36, H - 36);
    g.strokeRect(48, 48, W - 96, H - 96);
    return new THREE.CanvasTexture(c);
  });
}

/** Tapis architectural du grand couloir (filets laiton). */
export function textureAlleeCouloirCroix(): THREE.Texture {
  return cached('alleeCouloirCroix', () => {
    const W = 256;
    const H = 512;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d')!;
    g.fillStyle = '#3a3732';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#45413b';
    for (let y = 0; y < H; y += 64) g.fillRect(24, y + 4, W - 48, 56);
    g.fillStyle = '#B8985D';
    g.fillRect(6, 0, 6, H);
    g.fillRect(W - 12, 0, 6, H);
    g.fillStyle = '#E2C68D';
    g.fillRect(16, 0, 3, H);
    g.fillRect(W - 19, 0, 3, H);
    const tex = new THREE.CanvasTexture(c);
    tex.repeat.set(1, 8);
    return tex;
  });
}

/** Ruban de guidage coloré (flèches). */
export function textureRubanGuidageSol(hexCouleur = '#D4A84F'): THREE.Texture {
  return cached(`ruban:${hexCouleur}`, () => {
    const W = 256;
    const H = 64;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d')!;
    g.fillStyle = '#F7F3EA';
    g.fillRect(0, 0, W, H);
    g.fillStyle = hexCouleur;
    g.fillRect(0, 6, W, H - 12);
    g.fillStyle = 'rgba(255,255,255,0.20)';
    g.fillRect(0, 30, W, 4);
    g.strokeStyle = '#FBF8F1';
    g.lineWidth = 6;
    [43, 128, 213].forEach((cx) => {
      g.beginPath();
      g.moveTo(cx - 12, 16);
      g.lineTo(cx + 8, 32);
      g.lineTo(cx - 12, 48);
      g.stroke();
    });
    const tex = new THREE.CanvasTexture(c);
    tex.repeat.set(6, 1);
    return tex;
  });
}

export function disposeTextureCache(): void {
  for (const tex of cache.values()) tex.dispose();
  cache.clear();
}

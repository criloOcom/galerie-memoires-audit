/**
 * Matériaux PBR procéduraux — parquet clair fin, murs chauds, plinthes.
 */
import * as THREE from 'three';

const cache = new Map<string, THREE.Texture>();

function finish(tex: THREE.Texture, repeatX = 1, repeatY = 1): THREE.Texture {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function cached(key: string, build: () => THREE.Texture): THREE.Texture {
  const hit = cache.get(key);
  if (hit) return hit;
  const tex = build();
  cache.set(key, tex);
  return tex;
}

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

/** Parquet bois clair fin (lames longues satinées) — pas un carrelage. */
export function textureParquetClair(): THREE.Texture {
  return cached('parquetFin2', () => {
    const N = 512;
    const c = document.createElement('canvas');
    c.width = N;
    c.height = N;
    const g = c.getContext('2d')!;
    const im = g.createImageData(N, N);
    // Lames longues et étroites (style galerie) : joints horizontaux discrets seulement
    const plankH = 18;
    for (let y = 0; y < N; y++) {
      const band = Math.floor(y / plankH);
      const edgeY = y % plankH === 0;
      const stagger = (band % 2) * 160 + ((band * 29) % 40);
      for (let x = 0; x < N; x++) {
        const sx = (x + stagger) % N;
        const plankId = band * 11 + Math.floor(sx / 180);
        const edgeX = sx % 180 === 0;
        const tint = (((plankId * 37) % 13) - 6) * 1.6;
        const fy = (y * Math.PI * 2 * 64) / N;
        const fx = (x * Math.PI * 2 * 1.5) / N;
        const fiber = Math.sin(fy + Math.sin(fx + plankId) * 2.2) * 3.2;
        const joint = edgeY || edgeX;
        const p = (y * N + x) * 4;
        // Teinte chêne clair #D6C99E, joints fins mats
        const lum = joint ? -18 : tint + fiber + 3;
        im.data[p] = clampByte(214 + lum);
        im.data[p + 1] = clampByte(201 + lum * 0.92);
        im.data[p + 2] = clampByte(158 + lum * 0.78);
        im.data[p + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);
    return finish(new THREE.CanvasTexture(c), 4.5, 4.5);
  });
}

/** Enduit mural chaud (ivoire / blanc mat), grain fin. */
export function textureEnduitMur(hex = '#F4F2EB'): THREE.Texture {
  return cached(`enduit:${hex}`, () => {
    const N = 256;
    const c = document.createElement('canvas');
    c.width = N;
    c.height = N;
    const g = c.getContext('2d')!;
    g.fillStyle = hex;
    g.fillRect(0, 0, N, N);
    for (let i = 0; i < 9000; i++) {
      const x = Math.random() * N;
      const y = Math.random() * N;
      g.fillStyle = `rgba(120,110,95,${0.008 + Math.random() * 0.022})`;
      g.fillRect(x, y, 1.2, 1.2);
    }
    // Rebond sol très discret : le mur reste blanc de musée
    const grd = g.createLinearGradient(0, N * 0.65, 0, N);
    grd.addColorStop(0, 'rgba(210,190,160,0)');
    grd.addColorStop(1, 'rgba(210,190,160,0.03)');
    g.fillStyle = grd;
    g.fillRect(0, 0, N, N);
    return finish(new THREE.CanvasTexture(c), 1.6, 1.6);
  });
}

export function texturePlafondClair(): THREE.Texture {
  return cached('plafond', () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d')!;
    g.fillStyle = '#f7f2ea';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(170,150,120,0.22)';
    g.lineWidth = 5;
    g.strokeRect(20, 20, 216, 216);
    return finish(new THREE.CanvasTexture(c), 1, 1);
  });
}

export function textureAlleeCouloirCroix(): THREE.Texture {
  return cached('allee', () => {
    const W = 256;
    const H = 512;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d')!;
    g.fillStyle = '#2f2c28';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#3a3732';
    for (let y = 0; y < H; y += 64) g.fillRect(22, y + 4, W - 44, 56);
    g.fillStyle = '#B8985D';
    g.fillRect(5, 0, 5, H);
    g.fillRect(W - 10, 0, 5, H);
    g.fillStyle = '#E2C68D';
    g.fillRect(14, 0, 2.5, H);
    g.fillRect(W - 17, 0, 2.5, H);
    return finish(new THREE.CanvasTexture(c), 1, 10);
  });
}

/** Ruban guidage : jaune / vert / rouge avec chevrons blancs >>> nets. */
export function textureRubanGuidageSol(hex: string): THREE.Texture {
  return cached(`rubanChevron3:${hex}`, () => {
    const W = 256;
    const H = 64;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d')!;
    g.fillStyle = hex;
    g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,0.18)';
    g.fillRect(0, 0, W, 4);
    g.fillRect(0, H - 4, W, 4);
    // Chevrons >>> blancs très marqués (parité visuelle ref 38a540aa)
    const drawChevron = (cx: number, fill: string, scale = 1) => {
      g.fillStyle = fill;
      g.beginPath();
      g.moveTo(cx - 18 * scale, 8);
      g.lineTo(cx + 14 * scale, 32);
      g.lineTo(cx - 18 * scale, 56);
      g.lineTo(cx - 6 * scale, 56);
      g.lineTo(cx + 10 * scale, 32);
      g.lineTo(cx - 6 * scale, 8);
      g.closePath();
      g.fill();
    };
    [24, 72, 120, 168, 216].forEach((cx) => {
      drawChevron(cx + 2, 'rgba(0,0,0,0.45)', 1.05);
      drawChevron(cx, '#FFFFFF', 1);
    });
    return finish(new THREE.CanvasTexture(c), 1, 1);
  });
}

export function textureCuirCapitonne(ton: 'cognac' | 'noir' | 'bordeaux' = 'cognac'): THREE.Texture {
  return cached(`cuir:${ton}`, () => {
    const N = 256;
    const base = ton === 'noir' ? '#1a1614' : ton === 'bordeaux' ? '#4E2227' : '#6b3a22';
    const c = document.createElement('canvas');
    c.width = N;
    c.height = N;
    const g = c.getContext('2d')!;
    g.fillStyle = base;
    g.fillRect(0, 0, N, N);
    const step = 36;
    for (let y = step / 2; y < N; y += step) {
      for (let x = step / 2; x < N; x += step) {
        const grd = g.createRadialGradient(x, y, 2, x, y, 14);
        grd.addColorStop(0, 'rgba(255,220,180,0.18)');
        grd.addColorStop(0.45, 'rgba(0,0,0,0)');
        grd.addColorStop(1, 'rgba(0,0,0,0.28)');
        g.fillStyle = grd;
        g.beginPath();
        g.arc(x, y, 14, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = 'rgba(255,230,200,0.35)';
        g.beginPath();
        g.arc(x, y, 2.2, 0, Math.PI * 2);
        g.fill();
      }
    }
    return finish(new THREE.CanvasTexture(c), 1.2, 1.2);
  });
}

export function textureOmbreContactBanquette(): THREE.Texture {
  return cached('ombreBanquette', () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const g = c.getContext('2d')!;
    const grd = g.createRadialGradient(128, 64, 10, 128, 64, 110);
    grd.addColorStop(0, 'rgba(0,0,0,0.35)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
}

/** Ombre de contact d'un volume (socle, vitrine, tablette de masque). */
export function textureOmbreVolume(): THREE.Texture {
  return cached('ombreVolume', () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d')!;
    const grd = g.createRadialGradient(128, 128, 8, 128, 128, 124);
    grd.addColorStop(0, 'rgba(0,0,0,0.42)');
    grd.addColorStop(0.55, 'rgba(0,0,0,0.18)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
}

/** Occlusion ambiante murale (angles + cimaise + plinthe). */
export function textureAoMur(verriere = false): THREE.Texture {  return cached(`aoMur:${verriere ? 'v' : '0'}`, () => {
    const N = 128;
    const c = document.createElement('canvas');
    c.width = N;
    c.height = N;
    const g = c.getContext('2d')!;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, N, N);
    g.globalCompositeOperation = 'darken';
    const deep = 'rgb(202,190,174)';
    const mid = 'rgb(238,230,218)';
    const base = 'rgb(208,196,180)';
    const gL = g.createLinearGradient(0, 0, 22, 0);
    gL.addColorStop(0, deep);
    gL.addColorStop(0.45, mid);
    gL.addColorStop(1, 'rgb(255,255,255)');
    g.fillStyle = gL;
    g.fillRect(0, 0, 24, N);
    const gR = g.createLinearGradient(N, 0, N - 22, 0);
    gR.addColorStop(0, deep);
    gR.addColorStop(0.45, mid);
    gR.addColorStop(1, 'rgb(255,255,255)');
    g.fillStyle = gR;
    g.fillRect(N - 24, 0, 24, N);
    const gT = g.createLinearGradient(0, 0, 0, Math.round(N * 0.34));
    gT.addColorStop(0, verriere ? mid : deep);
    gT.addColorStop(0.45, mid);
    gT.addColorStop(1, 'rgb(255,255,255)');
    g.fillStyle = gT;
    g.fillRect(0, 0, N, Math.round(N * 0.36));
    const gB = g.createLinearGradient(0, N, 0, N - 18);
    gB.addColorStop(0, base);
    gB.addColorStop(0.55, mid);
    gB.addColorStop(1, 'rgb(255,255,255)');
    g.fillStyle = gB;
    g.fillRect(0, N - 20, N, 20);
    g.globalCompositeOperation = 'source-over';
    [0.22, 0.5, 0.78].forEach((hx) => {
      const cx = N * hx;
      const cy = N * 0.21;
      const hr = N * 0.17;
      const gr = g.createRadialGradient(cx, cy, 2, cx, cy, hr);
      gr.addColorStop(0, 'rgba(255,252,244,0.42)');
      gr.addColorStop(0.6, 'rgba(255,250,238,0.16)');
      gr.addColorStop(1, 'rgba(255,250,238,0)');
      g.fillStyle = gr;
      g.fillRect(Math.max(0, cx - hr), 0, hr * 2, Math.round(N * 0.39));
    });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.NoColorSpace;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  });
}

/** AO sol : ombre de contact en périmètre. */
export function textureAoPerimetre(intensite = 0.62): THREE.Texture {
  return cached(`aoPerim:${intensite}`, () => {
    const N = 128;
    const c = document.createElement('canvas');
    c.width = N;
    c.height = N;
    const g = c.getContext('2d')!;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, N, N);
    g.globalCompositeOperation = 'multiply';
    const edge = Math.round(255 * intensite);
    const deepEdge = Math.max(48, Math.round(edge * 0.72));
    const midByte = Math.min(242, Math.max(edge + 20, Math.round(edge + (255 - edge) * 0.46)));
    const colDeep = `rgb(${deepEdge},${Math.max(0, deepEdge - 4)},${Math.max(0, deepEdge - 9)})`;
    const col = `rgb(${edge},${Math.max(0, edge - 4)},${Math.max(0, edge - 9)})`;
    const colMid = `rgb(${midByte},${Math.max(0, midByte - 2)},${Math.max(0, midByte - 5)})`;
    (
      [
        [0, 0, 30, 0, 0, 0, 32, N],
        [N, 0, N - 30, 0, N - 32, 0, 32, N],
        [0, 0, 0, 30, 0, 0, N, 32],
        [0, N, 0, N - 30, 0, N - 32, N, 32]
      ] as number[][]
    ).forEach((d) => {
      const gr = g.createLinearGradient(d[0], d[1], d[2], d[3]);
      gr.addColorStop(0, colDeep);
      gr.addColorStop(0.08, col);
      gr.addColorStop(0.32, colMid);
      gr.addColorStop(1, 'rgb(255,255,255)');
      g.fillStyle = gr;
      g.fillRect(d[4], d[5], d[6], d[7]);
    });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.NoColorSpace;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  });
}

/** Rebond de lumière sol → bas de mur (bande chaude). */
export function textureRebondSolMur(): THREE.Texture {
  return cached('rebondSolMur', () => {
    const N = 128;
    const c = document.createElement('canvas');
    c.width = N;
    c.height = N;
    const g = c.getContext('2d')!;
    g.clearRect(0, 0, N, N);
    const grd = g.createLinearGradient(0, N, 0, N * 0.55);
    grd.addColorStop(0, 'rgba(232,190,120,0.38)');
    grd.addColorStop(0.45, 'rgba(232,190,120,0.12)');
    grd.addColorStop(1, 'rgba(232,190,120,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, N, N);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  });
}

export function disposeMaterialCache(): void {
  for (const t of cache.values()) t.dispose();
  cache.clear();
}

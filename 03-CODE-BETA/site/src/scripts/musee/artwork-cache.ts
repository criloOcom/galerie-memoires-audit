/**
 * Correctif P0 galerie-memoires#61 — gestion mémoire des textures d'œuvres.
 *
 * Avant : 1 CanvasTexture 512×512 par œuvre (~622 Mo VRAM synchrones) +
 * chargement immédiat de toutes les images → crash navigateur au boot.
 *
 * Après :
 *  - 1 placeholder UNIQUE partagé par toutes les œuvres (256×256) ;
 *  - chargement paresseux : une œuvre n'est chargée que quand la caméra
 *    est à moins de ARTWORK_LOAD_DISTANCE mètres ;
 *  - cache LRU borné (ARTWORK_CACHE_CAP textures) : au-delà, la texture
 *    la plus ancienne est .dispose() et les matériaux concernés retombent
 *    sur le placeholder partagé.
 */
import * as THREE from 'three';
import { warpOntoCanvas, type NormalizedCorners } from '../../lib/perspectiveWarp';

export const ARTWORK_CACHE_CAP = 50;
export const ARTWORK_LOAD_DISTANCE = 12; // m
export const ARTWORK_EVICT_DISTANCE = 30; // m

let _placeholder: THREE.Texture | null = null;

/** Placeholder unique partagé (créé une seule fois, 256×256). */
export function placeholderPartagee(): THREE.Texture {
  if (_placeholder) return _placeholder;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  // Panneau neutre : ni texte « Œuvre », ni brun criard. L'image réelle
  // remplace cette texture dès qu'elle est chargée.
  g.fillStyle = '#d8d2c6';
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(90, 80, 70, 0.35)';
  g.lineWidth = 3;
  g.strokeRect(18, 18, 220, 220);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  _placeholder = tex;
  return tex;
}

/** URL de la vignette 16 px, ou chaîne vide si l'image n'en a pas. */
export function thumbUrlFor(url: string): string {
  if (url.startsWith('/media/')) return `/media/lqip/${url.slice('/media/'.length)}`;
  if (url.startsWith('/images/volumes/')) return `/images/volumes/lqip/${url.slice('/images/volumes/'.length)}`;
  return '';
}

export interface ArtworkRef {
  /** Salle d'appartenance : sert au filtrage par portails (v95). */
  room?: string;
  /** Recadrage 4 coins normalisé, si la photo en possède un. */
  crop?: NormalizedCorners;
  /** Vignette 16 px, affichée avant la texture nette. */
  thumb?: string;
  url: string;
  mat: THREE.MeshBasicMaterial;
  position: THREE.Vector3;
  state: 'pending' | 'loading' | 'ready';
}

type CacheEntry = { tex: THREE.Texture; refs: Set<ArtworkRef>; bytes: number };

/** Convertit le recadrage {tl:{x,y}…} du classeur en coins normalisés. */
export function normaliserRecadrage(value: unknown): NormalizedCorners | undefined {
  const r = value as { tl?: { x?: number; y?: number }; tr?: { x?: number; y?: number }; br?: { x?: number; y?: number }; bl?: { x?: number; y?: number } } | null;
  if (!r?.tl || !r?.tr || !r?.br || !r?.bl) return undefined;
  const point = (p: { x?: number; y?: number }): readonly [number, number] => [Number(p.x), Number(p.y)] as const;
  const corners = { tl: point(r.tl), tr: point(r.tr), br: point(r.br), bl: point(r.bl) };
  for (const [x, y] of [corners.tl, corners.tr, corners.br, corners.bl]) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return undefined;
    if (x < -0.01 || x > 1.01 || y < -0.01 || y > 1.01) return undefined;
  }
  return corners;
}

export class ArtworkCache {
  private loader: THREE.TextureLoader;
  private cap: number;
  private maxBytes: number;
  private bytes = 0;
  private currentRoom?: string;
  private loadDistance: number;
  private evictDistance: number;
  /** Map = ordre d'insertion → LRU (la plus ancienne en premier). */
  private cache = new Map<string, CacheEntry>();
  /** URLs en cours de chargement : évite tout double loader.load sur œuvres multi-accrochées. */
  private inFlight = new Map<string, Set<ArtworkRef>>();
  private pending: ArtworkRef[] = [];
  private getPlaceholder: () => THREE.Texture;
  private maxLoadsPerUpdate: number;
  private thumbs = new Map<string, THREE.Texture>();
  private thumbInFlight = new Set<string>();
  private gen = 0;
  private tmpCam = new THREE.Vector3();

  constructor(
    loader: THREE.TextureLoader,
    opts: {
      cap?: number;
      maxBytes?: number;
      loadDistance?: number;
      evictDistance?: number;
      placeholder?: () => THREE.Texture;
      maxLoadsPerUpdate?: number;
    } = {}
  ) {
    this.loader = loader;
    this.cap = opts.cap ?? ARTWORK_CACHE_CAP;
    this.maxBytes = opts.maxBytes ?? 0;
    this.loadDistance = opts.loadDistance ?? ARTWORK_LOAD_DISTANCE;
    this.evictDistance = opts.evictDistance ?? ARTWORK_EVICT_DISTANCE;
    this.getPlaceholder = opts.placeholder ?? placeholderPartagee;
    // Évite une rafale de décodages/dessins canvas au premier rendu.
    this.maxLoadsPerUpdate = Math.max(1, opts.maxLoadsPerUpdate ?? 6);
  }

  /** Enregistre une œuvre à charger paresseusement. */
  register(ref: ArtworkRef): void {
    ref.state = 'pending';
    ref.thumb = thumbUrlFor(ref.url);
    ref.mat.map = this.getPlaceholder();
    ref.mat.needsUpdate = true;
    this.pending.push(ref);
  }

  /** Priorise le chargement d'une œuvre ciblée (cartel, lien direct). */
  prioritize(url?: string): void {
    if (!url) return;
    const index = this.pending.findIndex((ref) => ref.url === url);
    if (index < 0) return;
    const [ref] = this.pending.splice(index, 1);
    this.ensureThumb(ref);
    this.load(ref);
  }

  /** Charge la vignette 16 px et l'applique si la texture nette n'est pas là. */
  private ensureThumb(ref: ArtworkRef): void {
    const url = ref.thumb;
    if (!url) return;
    const hit = this.thumbs.get(url);
    if (hit) {
      if (ref.mat.map === this.getPlaceholder()) {
        ref.mat.map = hit;
        ref.mat.needsUpdate = true;
      }
      return;
    }
    if (this.thumbInFlight.has(url)) return;
    this.thumbInFlight.add(url);
    this.loader.load(
      url,
      (t) => {
        this.thumbInFlight.delete(url);
        t.colorSpace = THREE.SRGBColorSpace;
        this.thumbs.set(url, t);
        for (const r of this.pending) {
          if (r.thumb === url && r.mat.map === this.getPlaceholder()) {
            r.mat.map = t;
            r.mat.needsUpdate = true;
          }
        }
      },
      undefined,
      () => this.thumbInFlight.delete(url)
    );
  }

  /** À appeler depuis la boucle de rendu (throttlée) avec la position caméra. */
  update(
    camPos: { x: number; y: number; z: number },
    frustum?: THREE.Frustum,
    rooms?: Set<string>,
    currentRoom?: string
  ): void {
    this.currentRoom = currentRoom;
    this.tmpCam.set(camPos.x, camPos.y, camPos.z);
    // 1. charger les œuvres proches en attente
    const rest: ArtworkRef[] = [];
    let budget = this.maxLoadsPerUpdate;
    for (const ref of this.pending) {
      const d = ref.position.distanceTo(this.tmpCam);
      // On ne charge que ce que la caméra voit, ou ce qui est tout proche.
      const visible = !frustum || d <= 5 || frustum.containsPoint(ref.position);
      // Portails : on ne charge que la salle courante et les salles vues
      // à travers une ou deux portes, comme la v95.
      const porteOuverte = !rooms || !ref.room || rooms.has(ref.room);
      if (d <= this.loadDistance && visible && porteOuverte) {
        // Vignette seulement pour la salle courante ou les objets très proches :
        // éviter 1 700 requêtes au démarrage.
        if (ref.room === currentRoom || d <= 8) this.ensureThumb(ref);
        if (budget > 0) {
          this.load(ref);
          budget--;
        } else {
          rest.push(ref);
        }
      } else rest.push(ref);
    }
    this.pending = rest;
    // 2. éviction (distance puis cap LRU)
    this.evict(this.tmpCam);
  }

  private load(ref: ArtworkRef): void {
    const hit = this.cache.get(ref.url);
    if (hit) {
      this.cache.delete(ref.url);
      this.cache.set(ref.url, hit); // refresh LRU
      this.attach(hit, ref);
      return;
    }
    if (ref.state === 'loading') return;
    ref.state = 'loading';
    const waiting = this.inFlight.get(ref.url);
    if (waiting) {
      waiting.add(ref);
      return;
    }
    const group = new Set<ArtworkRef>([ref]);
    this.inFlight.set(ref.url, group);
    const loadGen = this.gen;
    this.loader.setCrossOrigin('anonymous');
    this.loader.load(
      ref.url,
      (t) => {
        const refs = this.inFlight.get(ref.url);
        this.inFlight.delete(ref.url);
        if (loadGen !== this.gen || !refs) {
          t.dispose();
          return;
        }
        // Recadrage 4 coins : on redresse l'image sur un canvas avant le GPU.
        // Si le redressement échoue, on garde la photo d'origine.
        let tex = t;
        const crop = [...refs].find((r) => r.crop)?.crop;
        if (crop) {
          try {
            const source = t.image as HTMLImageElement;
            const c = document.createElement('canvas');
            warpOntoCanvas(source, crop, c, 512);
            tex = new THREE.CanvasTexture(c);
            tex.colorSpace = THREE.SRGBColorSpace;
            t.dispose();
          } catch {
            tex = t;
          }
        }
        // Réduction GPU : une photo de 1600 px ne doit pas occuper 12 Mo de VRAM
        // pour un cadre de 1,4 m. On plafonne à 512 px avant l'envoi au GPU.
        const img = t.image as { width?: number; height?: number } & CanvasImageSource;
        const iw = Number(img?.width) || 0;
        const ih = Number(img?.height) || 0;
        if (tex === t && iw > 0 && ih > 0) {
          const max = 512;
          const scale = Math.min(1, max / Math.max(iw, ih));
          if (scale < 1) {
            const c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(iw * scale));
            c.height = Math.max(1, Math.round(ih * scale));
            c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
            tex = new THREE.CanvasTexture(c);
            tex.colorSpace = THREE.SRGBColorSpace;
            t.dispose();
          }
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        const prev = this.cache.get(ref.url);
        if (prev) {
          t.dispose();
          for (const r of refs) this.attach(prev, r);
          return;
        }
        const entry: CacheEntry = {
          tex,
          refs: new Set(),
          bytes: this.tailleTexture(tex)
        };
        this.bytes += entry.bytes;
        this.cache.set(ref.url, entry);
        for (const r of refs) this.attach(entry, r);
        this.evict(ref.position);
      },
      undefined,
      () => {
        const refs = this.inFlight.get(ref.url);
        this.inFlight.delete(ref.url);
        if (loadGen !== this.gen || !refs) return;
        for (const r of refs) {
          r.state = 'pending';
          r.mat.map = this.getPlaceholder();
          r.mat.needsUpdate = true;
        }
      }
    );
  }

  private attach(entry: CacheEntry, ref: ArtworkRef): void {
    entry.refs.add(ref);
    ref.mat.map = entry.tex;
    ref.mat.needsUpdate = true;
    ref.state = 'ready';
  }

  private tailleTexture(tex: THREE.Texture): number {
    const img = tex.image as { width?: number; height?: number } | null;
    const w = Number(img?.width) || 0;
    const h = Number(img?.height) || 0;
    return w > 0 && h > 0 ? w * h * 4 * 1.334 : 0;
  }

  private evict(camPos: THREE.Vector3): void {
    for (const [url, entry] of [...this.cache]) {
      const d = entry.refs.size
        ? Math.min(...[...entry.refs].map((r) => r.position.distanceTo(camPos)))
        : Infinity;
      if (d > this.evictDistance) this.drop(url, entry);
    }
    while (
      this.cache.size > this.cap ||
      (this.maxBytes > 0 && this.bytes > this.maxBytes)
    ) {
      let choisi = '';
      for (const [url, entry] of this.cache) {
        const epingle = this.currentRoom
          ? [...entry.refs].some((r) => r.room === this.currentRoom)
          : false;
        if (!epingle) {
          choisi = url;
          break;
        }
      }
      if (!choisi) {
        const oldest = this.cache.keys().next();
        if (oldest.done) break;
        choisi = oldest.value;
      }
      this.drop(choisi, this.cache.get(choisi)!);
    }
  }

  private drop(url: string, entry: CacheEntry): void {
    for (const ref of entry.refs) {
      if (ref.mat.map === entry.tex) {
        const thumb = ref.thumb ? this.thumbs.get(ref.thumb) : null;
        ref.mat.map = thumb || this.getPlaceholder();
        ref.mat.needsUpdate = true;
        if (!thumb) this.ensureThumb(ref);
      }
      ref.state = 'pending';
      this.pending.push(ref);
    }
    entry.tex.dispose();
    this.bytes = Math.max(0, this.bytes - entry.bytes);
    this.cache.delete(url);
  }

  /** Libère tout (changement de bâtiment / fermeture). */
  disposeAll(): void {
    this.gen++;
    this.inFlight.clear();
    for (const [url, entry] of [...this.cache]) this.drop(url, entry);
    this.pending = [];
  }

  get size(): number {
    return this.cache.size;
  }
  get pendingCount(): number {
    return this.pending.length;
  }
}

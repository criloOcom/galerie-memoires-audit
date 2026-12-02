/**
 * Entrée Grand Musée — multi-bâtiments BAT-001…004.
 * Zéro Apps Script, zéro window.google, zéro gstatic, zéro CDN.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildBatWorld } from './architecture';
import { bindHud } from './hud';
import { createGalleryLights } from './lighting';
import { bindKeyboard, createNavState, findRoomAt, integrateWalk, resolveCollisions, type KeyMap, type NavState } from './navigation';
import type { BootOptions, BuiltWorld, MuseeApi, Room } from './types';
import { applyVisiteBootFailure } from './visite-fallback';

export { applyVisiteBootFailure } from './visite-fallback';

function syncSize(
  renderer: THREE.WebGLRenderer,
  camera: THREE.PerspectiveCamera,
  stage: HTMLElement
): void {
  const w = Math.max(stage.clientWidth, 320);
  const h = Math.max(stage.clientHeight, 320);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}

/** Trackpad tactile bas-gauche : pilote les mêmes touches que le clavier. */
function monterTrackpad(stage: HTMLElement, keys: KeyMap): () => void {
  const pad = document.createElement('div');
  pad.className = 'gm-trackpad';
  pad.setAttribute('role', 'group');
  pad.setAttribute('aria-label', 'Trackpad de déplacement');
  const stick = document.createElement('div');
  stick.className = 'gm-trackpad__stick';
  pad.appendChild(stick);
  Object.assign(pad.style, {
    position: 'fixed',
    left: '16px',
    bottom: '104px',
    width: '88px',
    height: '88px',
    borderRadius: '50%',
    background: 'rgba(20, 16, 12, 0.55)',
    border: '1px solid rgba(226, 198, 141, 0.55)',
    boxShadow: '0 6px 18px rgba(0, 0, 0, 0.35)',
    touchAction: 'none',
    zIndex: '60',
    display: 'grid',
    placeItems: 'center',
    backdropFilter: 'blur(4px)'
  } as Partial<CSSStyleDeclaration>);
  Object.assign(stick.style, {
    width: '38px',
    height: '38px',
    borderRadius: '50%',
    background: 'radial-gradient(circle at 35% 30%, #f3e7cd, #b8985d)',
    border: '1px solid rgba(255, 255, 255, 0.45)',
    transition: 'transform 60ms linear'
  } as Partial<CSSStyleDeclaration>);
  stage.appendChild(pad);

  const rayon = 28;
  let actif = -1;
  const pousser = (e: PointerEvent) => {
    const r = pad.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    if (d > rayon) {
      dx = (dx / d) * rayon;
      dy = (dy / d) * rayon;
    }
    stick.style.transform = `translate(${dx}px, ${dy}px)`;
    keys.KeyW = dy < -rayon * 0.3;
    keys.KeyS = dy > rayon * 0.3;
    keys.KeyA = dx < -rayon * 0.3;
    keys.KeyD = dx > rayon * 0.3;
  };
  const relacher = (e: PointerEvent) => {
    if (e.pointerId !== actif) return;
    actif = -1;
    stick.style.transform = 'translate(0, 0)';
    keys.KeyW = false;
    keys.KeyS = false;
    keys.KeyA = false;
    keys.KeyD = false;
    e.stopPropagation();
  };
  pad.addEventListener('pointerdown', (e) => {
    actif = e.pointerId;
    pad.setPointerCapture(e.pointerId);
    e.stopPropagation();
    e.preventDefault();
    pousser(e);
  });
  pad.addEventListener('pointermove', (e) => {
    if (e.pointerId !== actif) return;
    e.stopPropagation();
    pousser(e);
  });
  pad.addEventListener('pointerup', relacher);
  pad.addEventListener('pointercancel', relacher);
  return () => pad.remove();
}

export async function bootMusee(options: BootOptions): Promise<MuseeApi> {
  const { stage, onRoomChange } = options;
  stage.replaceChildren();

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  // P0 #61 : DPR plafonné à 1,5 (était 2)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // Fidélité des blancs et des terres : Neutral Tone Mapping plutôt qu'ACES.
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = false;
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  // Environnement PBR partagé : laiton, verre et cadres ont un reflet crédible.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  scene.environmentIntensity = 0.35;
  pmrem.dispose();
  const camera = new THREE.PerspectiveCamera(58, 1, 0.08, 220);
  syncSize(renderer, camera, stage);

  const lights = createGalleryLights(scene);
  lights.setDayMode(true);

  let batId = 'BAT-001';
  let world: BuiltWorld = await buildBatWorld(batId);
  scene.add(world.group);

  const hall0 = world.rooms.find((r) => !r.estCouloir) || world.rooms[0];
  let nav: NavState = createNavState(hall0);
  const isMobile = () =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 720px)').matches;
  const placeEntry = (entry: Room) => {
    nav = createNavState(entry);
    const mobile = isMobile();
    if (mobile) {
      camera.fov = 70;
      camera.updateProjectionMatrix();
      nav.pitch = -0.22;
      nav.yaw = 0;
      // Recul max : mur sud + FOV large → fronton / pièce entiers
      nav.z = entry.maxZ - 0.55;
      nav.x = entry.xM;
      if (entry.id.startsWith('ROT-')) {
        nav.x = entry.xM - 1.8;
        nav.yaw = 0.65;
        nav.z = entry.maxZ - 0.55;
      } else if (entry.id.startsWith('V3P-')) {
        nav.yaw = 0.12;
        nav.pitch = -0.25;
      }
    } else if (entry.id.startsWith('V4P-') || entry.id.startsWith('ROT-') || entry.id.startsWith('V3P-')) {
      nav.z = entry.zM + Math.min(3.2, entry.dM * 0.35) + 0.35;
      nav.yaw = 0;
      nav.pitch = -0.18;
    } else {
      nav.z = Math.min(nav.z + 0.35, entry.maxZ - 0.8);
    }
  };
  placeEntry(hall0);

  const keys: KeyMap = {};
  const unbindKeys = bindKeyboard(keys);
  // Trackpad visible sur tous les appareils, comme la pré-production Apps Script.
  const retirerTrackpad = monterTrackpad(stage, keys);

  let lookDragging = false;
  let lastX = 0;
  let lastY = 0;
  let downX = 0;
  let downY = 0;
  let lastTap: { at: number; x: number; y: number } | null = null;
  let lastTouchAt = -Infinity;
  let selectionVersion = 0;
  const raycaster = new THREE.Raycaster();
  const frustum = new THREE.Frustum();
  const projScreen = new THREE.Matrix4();
  let workSlugs: Record<string, string> | null = null;

  const cartelEl = document.getElementById('visiteCartel');
  const cartelTitle = document.getElementById('visiteCartelTitle');
  const cartelMeta = document.getElementById('visiteCartelMeta');
  const cartelLink = document.getElementById('visiteCartelLink') as HTMLAnchorElement | null;
  document.getElementById('visiteCartelClose')?.addEventListener('click', () => {
    selectionVersion++;
    cartelEl?.classList.add('is-hidden');
  });

  const slugForWork = async (id: string | undefined): Promise<string | null> => {
    if (!id || !/^\d+$/.test(id)) return null;
    if (!workSlugs) {
      const res = await fetch('/visite-data/work-slugs.json');
      if (!res.ok) throw new Error(`Chargement des fiches impossible (${res.status})`);
      workSlugs = await res.json() as Record<string, string>;
    }
    return workSlugs[id] || null;
  };

  const toNdc = (clientX: number, clientY: number) => {
    const r = stage.getBoundingClientRect();
    return new THREE.Vector2(
      ((clientX - r.left) / Math.max(1, r.width)) * 2 - 1,
      -((clientY - r.top) / Math.max(1, r.height)) * 2 + 1
    );
  };

  const walkToFloor = (clientX: number, clientY: number) => {
    raycaster.setFromCamera(toNdc(clientX, clientY), camera);
    const hits = raycaster.intersectObjects(world.group.children, true);
    const sol = hits.find((h) => h.object?.userData?.type === 'sol' && h.distance < 22);
    if (!sol) return;
    const dx = sol.point.x - nav.x;
    const dz = sol.point.z - nav.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.2) return;
    const maxStep = Math.min(dist, 12);
    const tx = nav.x + (dx / dist) * maxStep;
    const tz = nav.z + (dz / dist) * maxStep;
    const resolved = resolveCollisions(tx, tz, world.collisions, world.doors);
    nav.x = resolved.x;
    nav.z = resolved.z;
    const room = findRoomAt(world.rooms, nav.x, nav.z);
    if (room && room.id !== nav.roomId) {
      nav.roomId = room.id;
      notifyRoom(room.id, room.nom);
      hud.setCurrentRoom(room.id);
    }
  };

  const inspectPainting = async (clientX: number, clientY: number) => {
    raycaster.setFromCamera(toNdc(clientX, clientY), camera);
    const hits = raycaster.intersectObjects(world.group.children, true);
    const hit = hits.find((h) => h.object?.userData?.work && h.distance < 18);
    if (!hit) return;
    const work = hit.object.userData.work as { id?: string; titre?: string; type?: string };
    const pos = new THREE.Vector3();
    hit.object.getWorldPosition(pos);
    const norm = new THREE.Vector3(0, 0, 1).transformDirection(hit.object.matrixWorld);
    const resolved = resolveCollisions(pos.x + norm.x * 1.55, pos.z + norm.z * 1.55, world.collisions, world.doors);
    nav.x = resolved.x;
    nav.z = resolved.z;
    nav.yaw = Math.atan2(norm.x, norm.z);
    nav.pitch = 0;
    const room = findRoomAt(world.rooms, nav.x, nav.z);
    if (room && room.id !== nav.roomId) {
      nav.roomId = room.id;
      notifyRoom(room.id, room.nom);
      hud.setCurrentRoom(room.id);
    }
    const titre = work.titre || String(work.id || 'Œuvre');
    if (cartelTitle) cartelTitle.textContent = titre;
    if (cartelMeta) cartelMeta.textContent = work.type || 'Collection Galerie Mémoires';
    const selection = ++selectionVersion;
    if (cartelLink) {
      cartelLink.href = '/fr/oeuvres/';
      cartelLink.textContent = 'Voir le catalogue';
    }
    cartelEl?.classList.remove('is-hidden');
    try {
      const slug = await slugForWork(work.id);
      if (selection === selectionVersion && slug && cartelLink) {
        cartelLink.href = `/fr/oeuvres/${encodeURIComponent(slug)}/`;
        cartelLink.textContent = 'Voir la fiche complète';
      }
    } catch (error) {
      console.warn('Impossible de retrouver la fiche de l’œuvre', error);
    }
  };

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    lookDragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    downX = e.clientX;
    downY = e.clientY;
    stage.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!lookDragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    nav.yaw -= dx * 0.005;
    nav.pitch = Math.max(-1.2, Math.min(0.85, nav.pitch - dy * 0.004));
  };
  const onPointerUp = (e: PointerEvent) => {
    lookDragging = false;
    try {
      stage.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    if (Math.hypot(e.clientX - downX, e.clientY - downY) >= 6) {
      lastTap = null;
      return;
    }
    if (e.pointerType === 'touch') {
      const now = performance.now();
      lastTouchAt = now;
      if (lastTap && now - lastTap.at < 300 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30) {
        lastTap = null;
        walkToFloor(e.clientX, e.clientY);
      } else {
        lastTap = { at: now, x: e.clientX, y: e.clientY };
        void inspectPainting(e.clientX, e.clientY);
      }
    } else {
      lastTap = null;
      void inspectPainting(e.clientX, e.clientY);
    }
  };
  const onDblClick = (e: MouseEvent) => {
    if (performance.now() - lastTouchAt < 700) return;
    walkToFloor(e.clientX, e.clientY);
  };
  stage.addEventListener('pointerdown', onPointerDown);
  stage.addEventListener('pointermove', onPointerMove);
  stage.addEventListener('pointerup', onPointerUp);
  stage.addEventListener('dblclick', onDblClick);

  let visibleRooms: Set<string> | undefined;
  const notifyRoom = (roomId: string, nom: string) => {
    world.chargerVolumesSalle?.(roomId);
    visibleRooms = world.setRoomsVisible?.(roomId) || new Set([roomId]);
    onRoomChange?.(roomId, nom);
    const label = document.getElementById('visite-salle-nom');
    if (label) label.textContent = nom;
    const pill = document.getElementById('pillMurs');
    if (pill) {
      const salles = world.rooms.filter((r) => !r.estCouloir).length;
      pill.textContent = String(salles);
      const lab = pill.parentElement?.querySelector('.visite-pill__label');
      if (lab) lab.textContent = 'salles';
    }
  };
  notifyRoom(hall0.id, hall0.nom);

  const hud = bindHud({
    getRooms: () => world.rooms,
    getRoomId: () => nav.roomId,
    setPose: (pose) => {
      if (pose.x != null) nav.x = pose.x;
      if (pose.y != null) nav.y = pose.y;
      if (pose.z != null) nav.z = pose.z;
      if (pose.yaw != null) nav.yaw = pose.yaw;
      if (pose.pitch != null) nav.pitch = pose.pitch;
    },
    setDayMode: (day) => lights.setDayMode(day),
    setFov: (fov) => {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    },
    getSalleDetails: (roomId) => world.salleDetails?.(roomId) ?? null,
    onGotoRoom: (room) => notifyRoom(room.id, room.nom)
  });
  hud.setRooms(world.rooms, hall0.id);
  // Optique : 35 mm bureau / grand-angle mobile (pièce lisible)
  camera.fov = isMobile() ? 62 : 42;
  camera.updateProjectionMatrix();

  let raf = 0;
  let last = performance.now();
  let lastArtworkUpdate = 0;
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    integrateWalk(nav, keys, dt, world.rooms, world.doors, world.collisions, (room) => {
      notifyRoom(room.id, room.nom);
      hud.setCurrentRoom(room.id);
    });
    camera.position.set(nav.x, nav.y, nav.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = nav.yaw;
    camera.rotation.x = nav.pitch;
    projScreen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(projScreen);
    // Les volumes ne sont dessinés que s'ils sont dans le champ de la caméra.
    for (const g of world.volumeGroups || []) {
      g.visible =
        g.position.distanceToSquared(camera.position) < 24 * 24 &&
        frustum.containsPoint(g.position);
    }
    // P0 #61 : chargement paresseux des œuvres (throttlé à 2,5 Hz)
    if (now - lastArtworkUpdate > 400) {
      lastArtworkUpdate = now;
      world.artworkCache?.update(camera.position, frustum, visibleRooms, nav.roomId);
      world.volumeCache?.update(camera.position, frustum, visibleRooms, nav.roomId);
    }
    // Volumes 3D : les images de statues pivotent face à la caméra (v95).
    const billboards = world.volumesBillboard;
    if (billboards && billboards.length) {
      const cx = camera.position.x;
      const cz = camera.position.z;
      for (const m of billboards) {
        m.rotation.y = Math.atan2(cx - m.parent!.position.x, cz - m.parent!.position.z);
      }
    }
    renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  const onResize = () => syncSize(renderer, camera, stage);
  window.addEventListener('resize', onResize);
  requestAnimationFrame(() => {
    syncSize(renderer, camera, stage);
    requestAnimationFrame(() => syncSize(renderer, camera, stage));
  });

  document.documentElement.classList.add('gm-visite-ready');
  document.getElementById('visite3d')?.classList.add('ouverte');
  document.getElementById('visite-loading')?.classList.add('is-hidden');

  const placeInEntry = (rooms: Room[]) => {
    const entry =
      rooms.find((r) => r.id === 'SAL-001' || r.id === 'ROT-001' || r.id === 'V3P-001' || r.id === 'V4P-001') ||
      rooms[0];
    placeEntry(entry);
    notifyRoom(entry.id, entry.nom);
  };

  const changerBatiment = async (id: string) => {
    if (!id || id === batId) return;
    const loading = document.getElementById('visite-loading');
    if (loading) {
      loading.classList.remove('is-hidden');
      loading.textContent = `Ouverture ${id}…`;
    }
    world.artworkCache?.disposeAll();
    world.volumeCache?.disposeAll();
    scene.remove(world.group);
    world.group.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
    });
    selectionVersion++;
    cartelEl?.classList.add('is-hidden');
    batId = id;
    world = await buildBatWorld(batId);
    scene.add(world.group);
    placeInEntry(world.rooms);
    hud.setRooms(world.rooms, nav.roomId);
    const selEl = document.getElementById('visiteBatimentSelect') as HTMLSelectElement | null;
    if (selEl) selEl.value = batId;
    if (loading) loading.classList.add('is-hidden');
  };

  const sel = document.getElementById('visiteBatimentSelect') as HTMLSelectElement | null;
  if (sel) {
    sel.addEventListener('change', () => {
      void changerBatiment(sel.value);
    });
  }

  const api: MuseeApi = {
    getCameraPosition: () => ({ x: nav.x, y: nav.y, z: nav.z }),
    getRoomId: () => nav.roomId,
    stepForward: (dist = 1.2) => {
      const tx = nav.x - Math.sin(nav.yaw) * dist;
      const tz = nav.z - Math.cos(nav.yaw) * dist;
      const res = resolveCollisions(tx, tz, world.collisions, world.doors);
      nav.x = res.x;
      nav.z = res.z;
      const room = findRoomAt(world.rooms, nav.x, nav.z);
      if (room && room.id !== nav.roomId) {
        nav.roomId = room.id;
        notifyRoom(room.id, room.nom);
        hud.setCurrentRoom(room.id);
      }
    },
    setPose: (pose) => {
      if (pose.x != null) nav.x = pose.x;
      if (pose.y != null) nav.y = pose.y;
      if (pose.z != null) nav.z = pose.z;
      if (pose.yaw != null) nav.yaw = pose.yaw;
      if (pose.pitch != null) nav.pitch = pose.pitch;
      camera.position.set(nav.x, nav.y, nav.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = nav.yaw;
      camera.rotation.x = nav.pitch;
    },
    pump: (dt: number, steps: number) => {
      const stepDt = Math.min(0.05, Math.max(0.001, dt));
      for (let i = 0; i < steps; i++) {
        integrateWalk(nav, keys, stepDt, world.rooms, world.doors, world.collisions, (room) => {
          notifyRoom(room.id, room.nom);
        });
      }
      camera.position.set(nav.x, nav.y, nav.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = nav.yaw;
      camera.rotation.x = nav.pitch;
    },
    getPressedCodes: () => Object.keys(keys).filter((code) => keys[code]),
    hasTextures: () => ({
      sol: !!world.textures.sol?.image,
      mur: !!world.textures.mur?.image,
      plafond: !!world.textures.plafond?.image
    }),
    getStats: () => {
      const stats: Record<string, number> = {};
      world.group.traverse((obj) => {
        const type = (obj.userData as { type?: string } | undefined)?.type;
        if (!type) return;
        stats[type] = (stats[type] || 0) + 1;
      });
      return stats;
    },
    setFov: (fov: number) => {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    },
    getRoomBounds: () => {
      const r = world.rooms.find((x) => x.id === nav.roomId);
      if (!r) return null;
      return { id: r.id, xM: r.xM, zM: r.zM, minZ: r.minZ, maxZ: r.maxZ, dM: r.dM, wM: r.wM };
    },
    setDayMode: (day: boolean) => {
      lights.setDayMode(day);
      // Assombrit uniquement les caissons/bandeaux (MeshBasic glow), pas les panneaux
      const seen = new Set<THREE.Material>();
      world.group.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const raw of mats) {
          const mat = raw as THREE.MeshBasicMaterial;
          if (!mat || !mat.isMeshBasicMaterial || !mat.userData?.glowDay) continue;
          if (seen.has(mat)) continue;
          seen.add(mat);
          if (!mat.userData._dayColor) mat.userData._dayColor = mat.color.clone();
          if (day) mat.color.copy(mat.userData._dayColor);
          else mat.color.setRGB(0.65, 0.45, 0.25);
          mat.needsUpdate = true;
        }
      });
      const btn = document.getElementById('visiteBtnClairObscur');
      if (btn) {
        btn.setAttribute('aria-pressed', day ? 'false' : 'true');
        btn.textContent = day ? 'Jour clair' : 'Clair-Obscur';
        btn.title = day ? 'Passer en éclairage Clair-Obscur' : 'Revenir en éclairage Jour clair';
        btn.classList.toggle('is-actif', !day);
      }
    },
    dispose: () => {
      cancelAnimationFrame(raf);
      world.artworkCache?.disposeAll();
      world.volumeCache?.disposeAll();
      hud.dispose();
      unbindKeys();
      retirerTrackpad?.();
      window.removeEventListener('resize', onResize);
      stage.removeEventListener('pointerdown', onPointerDown);
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerup', onPointerUp);
      stage.removeEventListener('dblclick', onDblClick);
      renderer.dispose();
      stage.replaceChildren();
    }
  };

  document.getElementById('visiteBtnAvancer')?.addEventListener('click', () => api.stepForward());
  (window as unknown as { GM_MUSEE: MuseeApi }).GM_MUSEE = api;
  (window as unknown as { GM_CHANGER_BATIMENT: (id: string) => Promise<void> }).GM_CHANGER_BATIMENT =
    changerBatiment;

  return api;
}

async function autoBoot(): Promise<void> {
  const stage = document.getElementById('visite-stage');
  if (!stage) return;
  try {
    await bootMusee({
      stage,
      onRoomChange: (id, nom) => {
        const meta = document.getElementById('visite-meta');
        if (meta) meta.textContent = `${id} · ${nom}`;
      }
    });
  } catch (err) {
    applyVisiteBootFailure(document, err);
  }
}

autoBoot();

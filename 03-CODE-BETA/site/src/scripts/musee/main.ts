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

/** Visibilité de secours (bâtiments sans setRoomsVisible) : BFS 2 sauts sur les portes, règle v95. */
function sallesVisiblesDepuis(rooms: Room[], doors: { a: string; b: string }[], roomId: string): Set<string> {
  const visibles = new Set<string>([roomId]);
  let frontiere = [roomId];
  for (let saut = 0; saut < 2; saut++) {
    const suivante: string[] = [];
    for (const d of doors) {
      for (const [a, b] of [[d.a, d.b], [d.b, d.a]] as [string, string][]) {
        if (frontiere.includes(a) && !visibles.has(b)) {
          visibles.add(b);
          suivante.push(b);
        }
      }
    }
    frontiere = suivante;
    if (!frontiere.length) break;
  }
  return visibles;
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

  // Marqueur de destination : anneau doré au sol, visible pendant la marche.
  const markerGeometry = new THREE.RingGeometry(0.36, 0.5, 40);
  const markerMaterial = new THREE.MeshBasicMaterial({
    color: 0xd9b26a,
    transparent: true,
    opacity: 0.95,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const marker = new THREE.Mesh(markerGeometry, markerMaterial);
  marker.rotation.x = -Math.PI / 2;
  marker.position.y = 0.03;
  marker.visible = false;
  marker.renderOrder = 2;
  scene.add(marker);
  let markerStart = 0;
  let markerDuration = 0;
  let markerUntil = 0;
  const cacherMarqueur = () => {
    marker.visible = false;
    markerUntil = 0;
    delete stage.dataset.walk;
  };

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
  let slugsPromise: Promise<void> | null = null;

  type Pose = { x: number; y: number; z: number; yaw: number; pitch: number };
  let transition: { from: Pose; to: Pose; start: number; duration: number } | null = null;
  let previousPose: Pose | null = null;
  const reduceMotion = () =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const currentPose = (): Pose => ({ x: nav.x, y: nav.y, z: nav.z, yaw: nav.yaw, pitch: nav.pitch });
  const angleCourt = (from: number, to: number) => {
    let d = (to - from) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  };
  const cancelTransition = () => { transition = null; };
  const goToPose = (pose: Partial<Pose>, options?: { smooth?: boolean; duration?: number }) => {
    const to: Pose = { ...currentPose(), ...pose };
    if (!options?.smooth || reduceMotion()) {
      transition = null;
      nav.x = to.x;
      nav.y = to.y;
      nav.z = to.z;
      nav.yaw = to.yaw;
      nav.pitch = to.pitch;
      return;
    }
    transition = {
      from: currentPose(),
      to,
      start: performance.now(),
      duration: options.duration ?? 850
    };
  };

  const cartelEl = document.getElementById('visiteCartel');
  const cartelTitle = document.getElementById('visiteCartelTitle');
  const cartelMeta = document.getElementById('visiteCartelMeta');
  const cartelLink = document.getElementById('visiteCartelLink') as HTMLAnchorElement | null;
  const cartelImage = document.getElementById('visiteCartelImage') as HTMLImageElement | null;
  const cartelArtiste = document.getElementById('visiteCartelArtiste');
  const cartelRetour = document.getElementById('visiteCartelRetour');
  const fermerCartel = () => {
    selectionVersion++;
    cartelEl?.classList.add('is-hidden');
    previousPose = null;
    if (cartelRetour) cartelRetour.hidden = true;
  };
  document.getElementById('visiteCartelClose')?.addEventListener('click', fermerCartel);
  cartelRetour?.addEventListener('click', () => {
    if (!previousPose) return;
    goToPose(previousPose, { smooth: true, duration: 800 });
    fermerCartel();
    cartelEl?.classList.add('is-hidden');
  });
  cartelImage?.addEventListener('error', () => {
    cartelImage.hidden = true;
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && cartelEl && !cartelEl.classList.contains('is-hidden')) {
      fermerCartel();
    }
  });

  const chargerSlugs = (): Promise<void> => {
    if (workSlugs) return Promise.resolve();
    if (!slugsPromise) {
      slugsPromise = fetch('/visite-data/work-slugs.json')
        .then(async (res) => {
          if (!res.ok) throw new Error(`Chargement des fiches impossible (${res.status})`);
          workSlugs = (await res.json()) as Record<string, string>;
        })
        .catch((error) => {
          console.warn('Fiches indisponibles', error);
          slugsPromise = null;
        });
    }
    return slugsPromise;
  };

  const slugForWork = async (id: string | undefined): Promise<string | null> => {
    if (!id || !/^\d+$/.test(id)) return null;
    await chargerSlugs();
    return workSlugs?.[id] || null;
  };

  const toNdc = (clientX: number, clientY: number) => {
    const r = stage.getBoundingClientRect();
    return new THREE.Vector2(
      ((clientX - r.left) / Math.max(1, r.width)) * 2 - 1,
      -((clientY - r.top) / Math.max(1, r.height)) * 2 + 1
    );
  };

  const walkToFloor = (clientX: number, clientY: number) => {
    cancelTransition();
    cacherMarqueur();
    raycaster.setFromCamera(toNdc(clientX, clientY), camera);
    const hits = raycaster.intersectObjects(world.group.children, true);
    // Le tapis et les allées n'ont pas le type 'sol' : on prend le sol derrière.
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
    const distance = Math.hypot(resolved.x - nav.x, resolved.z - nav.z);
    if (distance < 0.2) return;
    // Marqueur de destination, puis marche fluide (v95 : 0,38 à 0,76 s).
    marker.position.set(resolved.x, 0.03, resolved.z);
    marker.visible = true;
    stage.dataset.walk = '1';
    markerStart = performance.now();
    markerDuration = Math.max(1000, Math.min(1600, distance * 150));
    markerUntil = markerStart + markerDuration;
    goToPose(
      { x: resolved.x, z: resolved.z },
      { smooth: true, duration: Math.max(380, Math.min(760, distance * 90)) }
    );
    const room = findRoomAt(world.rooms, resolved.x, resolved.z);
    if (room && room.id !== nav.roomId) {
      nav.roomId = room.id;
      notifyRoom(room.id, room.nom);
      hud.setCurrentRoom(room.id);
    }
  };

  type CartelWork = {
    id?: string;
    titre?: string;
    type?: string;
    artiste?: string;
    annee?: string;
    photo?: string;
    url?: string;
    largeurCm?: number;
    hauteurCm?: number;
  };

  const afficherCartel = async (object: THREE.Object3D, work: CartelWork) => {
    hud.fermerPanneaux();
    world.artworkCache?.prioritize(work.url);
    world.volumeCache?.prioritize(work.url);
    const pos = new THREE.Vector3();
    object.getWorldPosition(pos);
    const norm = new THREE.Vector3(0, 0, 1).transformDirection(object.matrixWorld);
    const resolved = resolveCollisions(pos.x + norm.x * 1.55, pos.z + norm.z * 1.55, world.collisions, world.doors);
    const dejaOuvert = !!cartelEl && !cartelEl.classList.contains('is-hidden');
    if (!dejaOuvert) previousPose = currentPose();
    goToPose(
      {
        x: resolved.x,
        z: resolved.z,
        yaw: Math.atan2(norm.x, norm.z),
        pitch: Math.max(-0.25, Math.min(0.25, Math.atan2(pos.y - nav.y, 1.55)))
      },
      { smooth: true, duration: 900 }
    );
    const room = findRoomAt(world.rooms, resolved.x, resolved.z);
    if (room && room.id !== nav.roomId) {
      nav.roomId = room.id;
      notifyRoom(room.id, room.nom);
      hud.setCurrentRoom(room.id);
    }
    const titre = work.titre || String(work.id || 'Œuvre');
    if (cartelTitle) cartelTitle.textContent = titre;
    if (cartelArtiste) cartelArtiste.textContent = work.artiste || '';
    if (cartelMeta) {
      const details = [work.type, work.annee].filter(Boolean).join(' · ');
      const dims =
        work.largeurCm && work.hauteurCm ? `${work.largeurCm} × ${work.hauteurCm} cm` : '';
      cartelMeta.textContent = [details, dims].filter(Boolean).join(' · ') || 'Collection Galerie Mémoires';
    }
    if (cartelImage) {
      if (work.photo) {
        cartelImage.hidden = false;
        cartelImage.src = work.photo;
        cartelImage.alt = `Aperçu de ${titre}`;
      } else {
        cartelImage.hidden = true;
        cartelImage.removeAttribute('src');
      }
    }
    if (cartelRetour) cartelRetour.hidden = !previousPose;
    const selection = ++selectionVersion;
    let slug: string | null = null;
    try {
      slug = await slugForWork(work.id);
    } catch (error) {
      console.warn('Impossible de retrouver la fiche de l’œuvre', error);
    }
    if (selection !== selectionVersion) return;
    if (cartelLink) {
      if (slug) {
        cartelLink.href = `/fr/oeuvres/${encodeURIComponent(slug)}/`;
        cartelLink.textContent = 'Voir la fiche complète';
      } else {
        cartelLink.href = '/fr/oeuvres/';
        cartelLink.textContent = 'Voir le catalogue';
      }
    }
    cartelEl?.classList.remove('is-hidden');
    cartelEl?.focus?.({ preventScroll: true });
  };

  const inspectPainting = async (clientX: number, clientY: number) => {
    raycaster.setFromCamera(toNdc(clientX, clientY), camera);
    const hits = raycaster.intersectObjects(world.group.children, true);
    const hit = hits.find((h) => h.object?.userData?.work && h.distance < 18);
    if (!hit) return;
    await afficherCartel(hit.object, hit.object.userData.work as CartelWork);
  };

  const trouverOeuvre = (id: string): THREE.Object3D | null => {
    let trouve: THREE.Object3D | null = null;
    world.group.traverse((obj) => {
      if (trouve) return;
      const work = (obj.userData as { work?: CartelWork } | undefined)?.work;
      if (work?.id && String(work.id) === String(id)) trouve = obj;
    });
    return trouve;
  };

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    cancelTransition();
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
  window.addEventListener('keydown', (event) => {
    if (/^(Arrow|Key[WASDZQ])/.test(event.code)) cancelTransition();
  });

  let visibleRooms: Set<string> | undefined;
  const notifyRoom = (roomId: string, nom: string) => {
    if (cartelEl && !cartelEl.classList.contains('is-hidden')) {
      selectionVersion++;
      previousPose = null;
      cartelEl.classList.add('is-hidden');
    }
    world.chargerVolumesSalle?.(roomId);
    visibleRooms = world.setRoomsVisible?.(roomId) || sallesVisiblesDepuis(world.rooms, world.doors, roomId);
    // Cloisons v95 des salles visibles à travers les portes (sans leurs volumes).
    world.setCloisonsVisibles?.([...visibleRooms], roomId);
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
      cancelTransition();
      cacherMarqueur();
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
    getCircuits: () => ({
      segments: world.circuitSegments || [],
      pastilles: world.circuitPastilles || []
    }),
    getPose: () => ({ x: nav.x, z: nav.z, yaw: nav.yaw }),
    onGotoRoom: (room) => notifyRoom(room.id, room.nom),
    onPanelOpen: () => {
      selectionVersion++;
      previousPose = null;
      cartelEl?.classList.add('is-hidden');
    }
  });
  hud.setRooms(world.rooms, hall0.id);
  void chargerSlugs();
  // Optique : 35 mm bureau / grand-angle mobile (pièce lisible)
  camera.fov = isMobile() ? 62 : 42;
  camera.updateProjectionMatrix();

  let raf = 0;
  let last = performance.now();
  let lastArtworkUpdate = 0;
  let lastMinimapPose = 0;
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (transition) {
      const t = Math.min(1, (now - transition.start) / Math.max(1, transition.duration));
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const { from, to } = transition;
      nav.x = from.x + (to.x - from.x) * e;
      nav.y = from.y + (to.y - from.y) * e;
      nav.z = from.z + (to.z - from.z) * e;
      nav.yaw = from.yaw + angleCourt(from.yaw, to.yaw) * e;
      nav.pitch = from.pitch + (to.pitch - from.pitch) * e;
      if (t >= 1) transition = null;
    } else {
      integrateWalk(nav, keys, dt, world.rooms, world.doors, world.collisions, (room) => {
        notifyRoom(room.id, room.nom);
        hud.setCurrentRoom(room.id);
      });
    }
    camera.position.set(nav.x, nav.y, nav.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = nav.yaw;
    camera.rotation.x = nav.pitch;
    if (now - lastMinimapPose > 250) {
      lastMinimapPose = now;
      hud.setCameraPose(nav.x, nav.z, nav.yaw);
    }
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
    if (marker.visible) {
      const t = Math.min(1, (now - markerStart) / Math.max(1, markerDuration));
      marker.scale.setScalar(1 + t * 0.35);
      markerMaterial.opacity = 0.95 * (1 - t);
      if (t >= 1 || now >= markerUntil) {
        marker.visible = false;
        delete stage.dataset.walk;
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

  const NOMS_BATIMENTS: Record<string, string> = {
    'BAT-001': 'Le Grand Musée en Croix',
    'BAT-002': 'La Rotonde & Salons d’Art',
    'BAT-003': 'Le Palais-Atrium',
    'BAT-004': 'Le Cloître Doré',
    'BAT-005': 'Le Pavillon des Décennies'
  };
  const messageChargement = (texte: string) => {
    const loading = document.getElementById('visite-loading');
    const texteEl = document.getElementById('visite-loading-texte');
    if (loading) loading.classList.remove('is-hidden');
    if (texteEl) texteEl.textContent = texte;
    else if (loading) loading.textContent = texte;
  };

  document.documentElement.classList.add('gm-visite-ready');
  document.getElementById('visite3d')?.classList.add('ouverte');
  // Garder l'indicateur pendant les derniers préparatifs de textures :
  // le premier chargement peut bloquer brièvement le fil principal.
  messageChargement('Derniers préparatifs…');
  window.setTimeout(() => {
    document.getElementById('visite-loading')?.classList.add('is-hidden');
  }, 1400);

  const placeInEntry = (rooms: Room[]) => {
    const entry =
      rooms.find((r) => r.id === 'SAL-001' || r.id === 'ROT-001' || r.id === 'V3P-001' || r.id === 'V4P-001') ||
      rooms[0];
    placeEntry(entry);
    notifyRoom(entry.id, entry.nom);
  };

  const changerBatiment = async (id: string) => {
    if (!id || id === batId) return;
    cancelTransition();
    cacherMarqueur();
    previousPose = null;
    messageChargement(`Ouverture de ${NOMS_BATIMENTS[id] || id}…`);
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
    document.getElementById('visite-loading')?.classList.add('is-hidden');
    messageChargement('Ouverture du musée…');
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
    focusWork: (id: string) => {
      const objet = trouverOeuvre(id);
      if (!objet) return false;
      const work = (objet.userData as { work?: CartelWork }).work;
      if (!work) return false;
      void afficherCartel(objet, work);
      return true;
    },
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
      cancelTransition();
      cacherMarqueur();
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
      cacherMarqueur();
      markerGeometry.dispose();
      markerMaterial.dispose();
      scene.remove(marker);
      renderer.dispose();
      stage.replaceChildren();
    }
  };

  document.getElementById('visiteBtnAvancer')?.addEventListener('click', () => api.stepForward());
  (window as unknown as { GM_MUSEE: MuseeApi }).GM_MUSEE = api;
  (window as unknown as { GM_CHANGER_BATIMENT: (id: string) => Promise<void> }).GM_CHANGER_BATIMENT =
    changerBatiment;

  // Lien direct vers une œuvre : /fr/visite/?oeuvre=<id>&batiment=BAT-001
  const params = new URLSearchParams(window.location.search);
  const oeuvreParam = params.get('oeuvre');
  const batParam = params.get('batiment');
  if (oeuvreParam) {
    window.setTimeout(async () => {
      if (batParam && batParam !== batId) await changerBatiment(batParam);
      api.focusWork(oeuvreParam);
    }, 650);
  }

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

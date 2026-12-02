'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { transformSync } = require('esbuild');

async function createMuseum(slugs) {
  const source = fs.readFileSync(path.join(__dirname, '../../src/scripts/musee/main.ts'), 'utf8');
  const compiled = transformSync(source, { loader: 'ts', format: 'cjs' }).code;
  const listeners = {};
  const stage = {
    clientWidth: 900, clientHeight: 600,
    dataset: {},
    replaceChildren() {}, appendChild() {}, setPointerCapture() {}, releasePointerCapture() {},
    addEventListener(type, fn) { listeners[type] = fn; },
    removeEventListener() {}, getBoundingClientRect() { return { left: 0, top: 0, width: 900, height: 600 }; },
  };
  const link = { href: '', textContent: '' };
  const cartelClasses = new Set(['is-hidden']);
  const cartel = {
    classList: {
      add(name) { cartelClasses.add(name); },
      remove(name) { cartelClasses.delete(name); },
      contains(name) { return cartelClasses.has(name); },
      toggle(name, force) {
        const actif = force === undefined ? !cartelClasses.has(name) : force;
        if (actif) cartelClasses.add(name); else cartelClasses.delete(name);
        return actif;
      },
    },
  };
  const title = { textContent: '' };
  const artiste = { textContent: '' };
  const meta = { textContent: '' };
  const elements = {
    visiteCartel: cartel,
    visiteCartelTitle: title,
    visiteCartelArtiste: artiste,
    visiteCartelMeta: meta,
    visiteCartelLink: link,
  };
  const room = { id: 'SAL-001', nom: 'Hall', xM: 0, zM: 0, maxZ: 10, dM: 10 };
  const workMesh = {
    userData: {
      work: {
        id: '123',
        titre: 'Masque Dogon',
        artiste: 'Dogon',
        type: 'Statue',
        annee: 'XIXe siècle',
        photo: '/media/masque.webp',
        largeurCm: 50,
        hauteurCm: 40,
      },
    },
    matrixWorld: {},
    getWorldPosition(p) { p.x = 1; p.y = 1.5; p.z = 1; },
  };
  const world = {
    rooms: [room],
    group: {
      children: [],
      traverse(cb) { cb(workMesh); },
    },
    doors: [],
    collisions: [],
    textures: {},
  };
  let hits = [];
  let now = 1000;
  let walks = 0;
  class Vector3 { constructor(x = 0, y = 0, z = 0) { Object.assign(this, { x, y, z }); } transformDirection() { return this; } }
  class Raycaster { setFromCamera() {} intersectObjects() { return hits; } }
  class Camera { constructor() { this.position = { set() {} }; this.rotation = {}; } updateProjectionMatrix() {} }
  class Renderer { constructor() { this.domElement = { style: {} }; this.shadowMap = {}; } setPixelRatio() {} setSize() {} render() {} dispose() {} }
  class Pmrem { fromScene() { return { texture: {} }; } dispose() {} }
  class Mesh {
    constructor(geometry, material) {
      this.geometry = geometry || { dispose() {} };
      this.material = material || { dispose() {} };
      this.position = { set() {}, x: 0, y: 0, z: 0 };
      this.rotation = { x: 0, y: 0, z: 0 };
      this.scale = { setScalar() {} };
      this.visible = true;
      this.renderOrder = 0;
    }
  }
  const three = {
    WebGLRenderer: Renderer,
    Mesh,
    RingGeometry: class { dispose() {} },
    MeshBasicMaterial: class { constructor() { this.opacity = 1; } dispose() {} },
    DoubleSide: 2,
    PerspectiveCamera: Camera,
    Scene: class { add() {} remove() {} },
    PMREMGenerator: Pmrem,
    NeutralToneMapping: 'neutral',
    Frustum: class { setFromProjectionMatrix() {} containsPoint() { return true; } },
    Matrix4: class { multiplyMatrices() {} },
    Raycaster,
    Vector3,
    Vector2: class {},
    SRGBColorSpace: 'srgb',
  };
  const nav = { createNavState: () => ({ x: 0, y: 1.6, z: 0, yaw: 0, pitch: 0, roomId: room.id }), bindKeyboard: () => () => {}, findRoomAt: () => room, integrateWalk() {}, resolveCollisions: (x, z) => { walks++; return { x, z }; } };
  const mocks = {
    three,
    'three/examples/jsm/environments/RoomEnvironment.js': { RoomEnvironment: class {} },
    './architecture': { buildBatWorld: async () => world },
    './lighting': { createGalleryLights: () => ({ setDayMode() {} }) },
    './navigation': nav,
    './hud': { bindHud: () => ({ setRooms() {}, setCurrentRoom() {}, fermerPanneaux() {}, dispose() {} }) },
    './visite-fallback': { applyVisiteBootFailure() {} },
  };
  const module = { exports: {} };
  const context = {
    module,
    exports: module.exports,
    require: (name) => { if (!(name in mocks)) throw Error(name); return mocks[name]; },
    console,
    performance: { now: () => now },
    URLSearchParams,
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
    document: {
      getElementById: (id) => elements[id] || null,
      querySelector: () => null,
      createElement: () => ({
        className: '',
        style: {},
        dataset: {},
        classList: { add() {}, remove() {}, toggle() {} },
        setAttribute() {},
        removeAttribute() {},
        appendChild() {},
        addEventListener() {},
        removeEventListener() {},
        remove() {},
        setPointerCapture() {},
        releasePointerCapture() {},
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 88, height: 88 }),
      }),
      documentElement: { classList: { add() {} } },
    },
    window: {
      devicePixelRatio: 1,
      matchMedia: () => ({ matches: false }),
      addEventListener() {},
      removeEventListener() {},
      setTimeout: () => 0,
      clearTimeout: () => {},
      location: { search: '' },
    },
    fetch: async () => ({ ok: true, json: async () => slugs }),
  };
  vm.runInNewContext(compiled, context);
  const api = await module.exports.bootMusee({ stage });
  const event = (pointerType, x = 450, y = 400) => ({ button: 0, pointerId: 1, pointerType, clientX: x, clientY: y });
  function click(pointerType, x = 450, y = 400) { const e = event(pointerType, x, y); listeners.pointerdown(e); listeners.pointerup(e); }
  return {
    click,
    dblclick: () => listeners.dblclick({ clientX: 450, clientY: 400 }),
    advance: (ms) => { now += ms; },
    setHits: (value) => { hits = value; },
    resetPosition: () => api.setPose({ x: 0, z: 0 }),
    getWalks: () => walks,
    focusWork: (id) => api.focusWork(id),
    title,
    artiste,
    meta,
    link,
  };
}

const floor = [{ object: { userData: { type: 'sol' } }, distance: 1, point: { x: 0, z: -5 } }];
const painting = (id) => [{ object: { userData: { work: { id, titre: 'Même titre' } }, matrixWorld: {}, getWorldPosition: (p) => { p.x = 1; p.z = 1; } }, distance: 1 }];

test('chaque identifiant d’œuvre conduit à sa propre fiche, sans deviner pour un identifiant retiré', async () => {
  const app = await createMuseum({ '123': 'masque-a', '456': 'masque-b', '-RETRAIT-': 'incorrect' });
  for (const [id, expected] of [['123', '/fr/oeuvres/masque-a/'], ['456', '/fr/oeuvres/masque-b/'], ['-RETRAIT-', '/fr/oeuvres/']]) {
    app.setHits(painting(id)); app.click('mouse');
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(app.link.href, expected);
  }
});

test('un double-clic souris et un double-tap tactile déclenchent chacun un seul déplacement', async () => {
  const app = await createMuseum({});
  app.setHits(floor);
  app.click('mouse'); app.advance(100); app.click('mouse'); app.dblclick();
  assert.equal(app.getWalks(), 1);
  app.resetPosition(); app.advance(1000); app.click('touch'); app.advance(100); app.click('touch'); app.dblclick();
  assert.equal(app.getWalks(), 2);
});

test('un lien direct ?oeuvre ouvre le cartel de la bonne œuvre', async () => {
  const app = await createMuseum({ '123': 'masque-dogon' });
  assert.equal(app.focusWork('123'), true);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(app.title.textContent, 'Masque Dogon');
  assert.equal(app.artiste.textContent, 'Dogon');
  assert.match(app.meta.textContent, /Statue/);
  assert.match(app.meta.textContent, /50 × 40 cm/);
  assert.equal(app.link.href, '/fr/oeuvres/masque-dogon/');
  assert.equal(app.focusWork('inconnue'), false);
});

test('un tapis sans type sol laisse le rayon trouver le sol derrière', async () => {
  const app = await createMuseum({});
  app.setHits([
    { object: { userData: { type: 'tapis' } }, distance: 0.5, point: { x: 0, z: -5 } },
    ...floor,
  ]);
  app.dblclick();
  assert.equal(app.getWalks(), 1);
});

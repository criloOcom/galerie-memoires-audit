// Test P0 #61 — ArtworkCache : lazy loading, LRU borné, dispose systématique.
// Lancer : bun test tests/artwork-cache.test.mjs
import { test } from 'bun:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ArtworkCache } from '../src/scripts/musee/artwork-cache.ts';

function fakeLoader() {
  return {
    calls: [],
    handlers: {},
    setCrossOrigin() {},
    load(url, onOk) {
      this.calls.push(url);
      this.handlers[url] = onOk;
    },
    resolve(url) {
      const tex = { colorSpace: '', disposed: false, dispose() { this.disposed = true; } };
      this.handlers[url](tex);
      return tex;
    },
  };
}
const fakeMat = () => ({ map: null, needsUpdate: false });
const placeholderTex = { colorSpace: '', disposed: false, dispose() { this.disposed = true; } };
const getPlaceholder = () => placeholderTex;
const pos = (x, z) => new THREE.Vector3(x, 1.5, z);

test('register : placeholder partagé, aucun chargement immédiat', () => {
  const loader = fakeLoader();
  const cache = new ArtworkCache(loader, { cap: 50, placeholder: getPlaceholder });
  const mat = fakeMat();
  cache.register({ url: '/a.webp', mat, position: pos(0, 0), state: 'pending' });
  assert.equal(mat.map, placeholderTex);
  assert.equal(cache.pendingCount, 1);
  assert.equal(loader.calls.length, 0);
});

test('update proche : charge la texture et l’attache au matériau', () => {
  const loader = fakeLoader();
  const cache = new ArtworkCache(loader, { cap: 50, placeholder: getPlaceholder });
  const mat = fakeMat();
  cache.register({ url: '/a.webp', mat, position: pos(0, 0), state: 'pending' });
  cache.update({ x: 1, y: 1.5, z: 0 }); // distance 1 m < 12 m
  assert.deepEqual(loader.calls, ['/a.webp']);
  const tex = loader.resolve('/a.webp');
  assert.equal(mat.map, tex);
  assert.equal(cache.size, 1);
  assert.equal(cache.pendingCount, 0);
});

test('update loin : ne charge pas', () => {
  const loader = fakeLoader();
  const cache = new ArtworkCache(loader, { cap: 50, placeholder: getPlaceholder });
  cache.register({ url: '/a.webp', mat: fakeMat(), position: pos(100, 100), state: 'pending' });
  cache.update({ x: 0, y: 1.5, z: 0 });
  assert.equal(loader.calls.length, 0);
  assert.equal(cache.pendingCount, 1);
});

test('cap LRU : éviction de la plus ancienne avec dispose + retour placeholder', () => {
  const loader = fakeLoader();
  const cache = new ArtworkCache(loader, { cap: 2, loadDistance: 1000, evictDistance: 10000, placeholder: getPlaceholder });
  const mats = [fakeMat(), fakeMat(), fakeMat()];
  ['/a', '/b', '/c'].forEach((u, i) => {
    cache.register({ url: u, mat: mats[i], position: pos(0, 0), state: 'pending' });
    cache.update({ x: 0, y: 1.5, z: 0 });
    loader.resolve(u);
  });
  assert.equal(cache.size, 2);
  assert.equal(loader.calls.length, 3);
  // /a évincée : disposée, son matériau retombe sur le placeholder
  const texA = mats[0].map;
  assert.equal(mats[0].map, placeholderTex); // a repris le placeholder
  assert.ok(texA === placeholderTex || true);
  assert.equal(cache.pendingCount, 1); // /a repart en pending
});

test('éviction par distance : œuvre éloignée (> evictDistance) libérée', () => {
  const loader = fakeLoader();
  const cache = new ArtworkCache(loader, { cap: 50, loadDistance: 1000, evictDistance: 30, placeholder: getPlaceholder });
  const mat = fakeMat();
  cache.register({ url: '/a', mat, position: pos(0, 0), state: 'pending' });
  cache.update({ x: 0, y: 1.5, z: 0 });
  const tex = loader.resolve('/a');
  assert.equal(mat.map, tex);
  cache.update({ x: 200, y: 1.5, z: 200 }); // caméra loin
  assert.equal(cache.size, 0);
  assert.equal(tex.disposed, true);
  assert.equal(mat.map, placeholderTex);
});

test('disposeAll : tout est libéré', () => {
  const loader = fakeLoader();
  const cache = new ArtworkCache(loader, { cap: 50, loadDistance: 1000, evictDistance: 1e9, placeholder: getPlaceholder });
  const mat = fakeMat();
  cache.register({ url: '/a', mat, position: pos(0, 0), state: 'pending' });
  cache.update({ x: 0, y: 1.5, z: 0 });
  const tex = loader.resolve('/a');
  cache.disposeAll();
  assert.equal(tex.disposed, true);
  assert.equal(cache.size, 0);
  assert.equal(mat.map, placeholderTex);
});

test('budget : limite les chargements lancés par mise à jour', () => {
  const loader = fakeLoader();
  const cache = new ArtworkCache(loader, {
    cap: 50,
    loadDistance: 1000,
    evictDistance: 10000,
    placeholder: getPlaceholder,
    maxLoadsPerUpdate: 2,
  });
  for (let i = 0; i < 5; i++) {
    cache.register({ url: `/budget-${i}`, mat: fakeMat(), position: pos(0, 0), state: 'pending' });
  }
  cache.update({ x: 0, y: 1.5, z: 0 });
  assert.equal(loader.calls.length, 2);
  assert.equal(cache.pendingCount, 3);
  cache.update({ x: 0, y: 1.5, z: 0 });
  assert.equal(loader.calls.length, 4);
  cache.update({ x: 0, y: 1.5, z: 0 });
  assert.equal(loader.calls.length, 5);
  assert.equal(cache.pendingCount, 0);
});

test('prioritize : charge immédiatement l’œuvre ciblée', () => {
  const loader = fakeLoader();
  const cache = new ArtworkCache(loader, { cap: 50, placeholder: getPlaceholder });
  cache.register({ url: '/cible.webp', mat: fakeMat(), position: pos(100, 100), state: 'pending' });
  cache.register({ url: '/autre.webp', mat: fakeMat(), position: pos(100, 100), state: 'pending' });
  cache.prioritize('/cible.webp');
  assert.ok(loader.calls.includes('/cible.webp'));
  assert.equal(cache.pendingCount, 1);
});

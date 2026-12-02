'use strict';

/**
 * Trois preuves Chef : Clair-Obscur allumé, panneau VOUS ÊTES ICI, barre drapeaux V2/V3/V4.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { withBrowser } = require('./lib/cdp.cjs');

const BASE = (process.env.BASE_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const OUT = path.join(__dirname, 'captures', 'final');
const OUT_SITE = path.join(__dirname, '..', '..', 'captures', 'final');

function assertBarreDrapeaux(bar, bat) {
  assert.ok(bar.length >= 3, `${bat} barre vide: ${JSON.stringify(bar)}`);
  assert.ok(
    !bar.some((t) => t.includes('☀') || t.includes('✨') || t.includes('🏺') || t.includes('⭐')),
    `${bat} encore étoile/punaise: ${JSON.stringify(bar)}`,
  );
  assert.ok(
    bar.every((t) => /[\u{1F1E6}-\u{1F1FF}]{2}/u.test(t)),
    `${bat} pas de drapeau emoji: ${JSON.stringify(bar)}`,
  );
}

test('jalon3 : sombre + VOUS ÊTES ICI + drapeaux barre', async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(OUT_SITE, { recursive: true });

  await withBrowser(async (page) => {
    await page.send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await page.goto(`${BASE}/fr/visite/`, 6000);

    const deadline = Date.now() + 35000;
    while (Date.now() < deadline) {
      const ok = await page.evaluate(
        () =>
          !!window.GM_MUSEE &&
          typeof window.GM_MUSEE.setDayMode === 'function' &&
          document.documentElement.classList.contains('gm-visite-ready'),
      );
      if (ok) break;
      await new Promise((r) => setTimeout(r, 250));
    }

    // 1) Clair-Obscur vraiment allumé (salle sombre lisible)
    await page.evaluate(() => {
      window.GM_MUSEE.setDayMode(false);
      window.GM_MUSEE.setPose({ x: 0, y: 1.62, z: 3.4, yaw: 0, pitch: -0.12 });
    });
    await new Promise((r) => setTimeout(r, 800));
    const sombreUi = await page.evaluate(() => {
      const b = document.getElementById('visiteBtnClairObscur');
      return { text: b?.textContent || '', pressed: b?.getAttribute('aria-pressed') };
    });
    assert.equal(sombreUi.pressed, 'true');
    assert.match(sombreUi.text, /Clair-Obscur/i);
    const p1 = path.join(OUT, 'preuve-clair-obscur.png');
    await page.screenshot(p1);

    // 2) Panneau VOUS ÊTES ICI lisible (mur ouest, face caméra)
    await page.evaluate(() => {
      window.GM_MUSEE.setDayMode(true);
      window.GM_MUSEE.setPose({ x: -2.0, y: 1.55, z: -0.5, yaw: Math.PI / 2, pitch: -0.02 });
    });
    await new Promise((r) => setTimeout(r, 500));
    const p2 = path.join(OUT, 'preuve-vous-etes-ici.png');
    await page.screenshot(p2);

    // 3) Drapeaux sur Rotonde, Palais et Cloître (pas étoile/punaise)
    for (const bat of ['BAT-002', 'BAT-003', 'BAT-004']) {
      await page.evaluate(async (id) => {
        await window.GM_CHANGER_BATIMENT(id);
      }, bat);
      await new Promise((r) => setTimeout(r, 1000));
      await page.evaluate(() => {
        const bouton = document.getElementById('visiteBtnSalles');
        if (bouton?.getAttribute('aria-pressed') !== 'true') bouton?.click();
      });
      await new Promise((r) => setTimeout(r, 300));
      const bar = await page.evaluate(() => {
        const lignes = [...document.querySelectorAll('#visiteSallesListe button > span:first-child')].slice(0, 5);
        return lignes.map((c) => c.textContent || '');
      });
      assertBarreDrapeaux(bar, bat);
    }

    // Capture barre Rotonde (une des trois demandées)
    await page.evaluate(async () => {
      await window.GM_CHANGER_BATIMENT('BAT-002');
    });
    await new Promise((r) => setTimeout(r, 900));
    await page.evaluate(() => {
      window.GM_MUSEE.setPose({ x: 0.2, y: 1.58, z: 2.0, yaw: 0.4, pitch: 0.15 });
    });
    await new Promise((r) => setTimeout(r, 400));
    const p3 = path.join(OUT, 'preuve-barre-drapeaux.png');
    await page.screenshot(p3);

    for (const src of [p1, p2, p3]) {
      fs.copyFileSync(src, path.join(OUT_SITE, path.basename(src)));
    }
  });
});

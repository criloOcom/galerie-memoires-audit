# visite-data — Snapshot du moteur 3D + plan daté

## Plan de salle (tâche 4.4)

- `plan-export.json` — export daté généré depuis `site/src/data/salles/plan.json` (même source que `/admin/salles/`).
- Champ `exportedAt` / `exportedAtLabel` : date de l’export Sheets figé.
- Mode : `export-daté` (pas de lecture directe du classeur au runtime).
- Régénérer : `node scripts/export-visite-plan.mjs` (copie aussi dans `src/data/visite/`).

## Géométrie 3D (moteur natif)

Données de lecture générées depuis l'application Apps Script existante (v105) :

- `bootstrap.json` — catalogue complet (1 101 œuvres, options, KPI).
- `murs/BAT-001.json` à `BAT-004.json` — 4 bâtiments, 72 salles, 288 murs, accrochages et volumes.
- `volumes-index.json`, `work-slugs.json`

Le snapshot 3D alimente le catalogue natif et la scène. Il ne remplace pas la source Google Sheets ; `plan-export.json` porte la date affichée sur `/fr/visite/`.

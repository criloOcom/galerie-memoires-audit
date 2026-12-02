/**
 * Export daté du plan de salle pour la visite publique (tâche 4.4).
 * Source : site/src/data/salles/plan.json (même export Sheets que /admin/salles/).
 * Ce n’est pas une lecture directe du classeur au runtime.
 * Aucune écriture classeur.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const planPath = path.join(root, 'src/data/salles/plan.json');
const outDir = path.join(root, 'src/data/visite');
const outPublic = path.join(root, 'public/visite-data');
const outFile = path.join(outDir, 'plan-export.json');
const outPublicFile = path.join(outPublic, 'plan-export.json');

const plan = JSON.parse(await readFile(planPath, 'utf8'));

const exportedAt = String(plan.measured_at || new Date().toISOString());
const exportedAtLabel = String(
  plan.measured_at_label ||
    new Intl.DateTimeFormat('fr-FR', {
      timeZone: 'Europe/Paris',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }).format(new Date(exportedAt))
);

const doc = {
  kind: 'visite-plan-export',
  mode: 'export-daté',
  exportedAt,
  exportedAtLabel,
  source: 'site/src/data/salles/plan.json',
  sourceMode: plan.mode || null,
  sourceNote:
    'Export daté du plan de salle (lecture Sheets figée). Pas de lecture directe du classeur au runtime.',
  classeur: plan.classeur || null,
  counts: {
    batiments: Array.isArray(plan.batiments) ? plan.batiments.length : 0,
    pieces: Array.isArray(plan.pieces) ? plan.pieces.length : 0,
    murs: Array.isArray(plan.murs) ? plan.murs.length : 0,
    accrochages: Array.isArray(plan.accrochages) ? plan.accrochages.length : 0,
    volumes: Array.isArray(plan.volumes) ? plan.volumes.length : 0,
    jonctions: Array.isArray(plan.jonctions) ? plan.jonctions.length : 0
  },
  batiments: plan.batiments || [],
  pieces: plan.pieces || [],
  murs: plan.murs || [],
  accrochages: plan.accrochages || [],
  volumes: plan.volumes || [],
  jonctions: plan.jonctions || []
};

const json = `${JSON.stringify(doc, null, 2)}\n`;
await mkdir(outDir, { recursive: true });
await mkdir(outPublic, { recursive: true });
await writeFile(outFile, json, 'utf8');
await writeFile(outPublicFile, json, 'utf8');

console.log(
  JSON.stringify(
    {
      ok: true,
      exportedAt,
      exportedAtLabel,
      counts: doc.counts,
      files: [path.relative(root, outFile), path.relative(root, outPublicFile)]
    },
    null,
    2
  )
);

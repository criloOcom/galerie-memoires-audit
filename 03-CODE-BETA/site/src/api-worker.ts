/**
 * Worker API — porte /api/* et en-têtes de sécurité sur tout le site.
 * Ne remplace pas et ne déploie pas src/worker.ts (base D1).
 */
import referentiels from './data/referentiels-nouvelle-oeuvre.json';
import {
  appendJournalEntries as appendJournalFile,
  bindJournalKv,
  popLatestEntry,
  readJournalDoc
} from './journal-store.mjs';
import {
  createReferentiel,
  isSheet,
  listReferentiel,
  patchReferentiel
} from './referentiels-store.mjs';
import {
  findDuplicate,
  IMAGE_FIRST_DATA_ROW,
  IMAGE_IDS,
  IMAGE_SHEET,
  listImagesPage,
  listLocalImageRowsForWork,
  mediaUrlFor,
  nextOrdre,
  replaceImageLocal,
  updateImageUrlLocal,
  upsertImageLocal
} from './image-sheet-store.mjs';
import { applyMediaRenames, planMediaRenames } from './media-rename.mjs';
import { getMedia, putMedia, WEBP_TYPE } from './media-store.mjs';
import {
  getSallesPlan,
  moveAccrochage,
  resetAccrochagePosition,
  setAccrochagePosition,
  setMurActif,
  setMurChamps,
  WRITABLE_COLUMNS
} from './salles-store.mjs';
import {
  mergeBat,
  parseMursStatut,
  parseAccrochagesStatut,
  parseJonctionsStatut,
  parseVolumes
} from './visite-live.mjs';
import { detecterLigneMarqueurs } from './sheet-layout.mjs';
import { rangeIn, SHEET_GIDS, sheetTitlesFromMetadata } from './sheet-ids.mjs';
import { rateLimitAdmin, withSecurityHeaders } from './security-headers';
import worksData from './data/full-works.json';
import visiteExportMeta from './data/visite/plan-export.json';

interface JournalKv {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
}

interface MediaKv {
  get(key: string, options?: { type?: string }): Promise<ArrayBuffer | string | null>;
  put(
    key: string,
    value: ArrayBuffer | Uint8Array | string,
    options?: { httpMetadata?: Record<string, string> }
  ): Promise<void>;
  delete?(key: string): Promise<void>;
}

interface Env {
  ASSETS: { fetch: (request: Request) => Promise<Response> };
  SHEETS_MCP_TOKEN?: string;
  ADMIN_ACCESS_KEY?: string;
  /** Journal KV — binding JOURNAL (même namespace que MEDIA). Clés journaux/salles/<id>.json */
  JOURNAL?: JournalKv;
  /** WebP allégés (KV). Binding wrangler : MEDIA */
  MEDIA?: MediaKv;
}

const SPREADSHEET_ID = '1oey5Ga-7ge0VUYm060RKvbRsXz4c35MXZDGl7vZctxQ';
const MCP_URL = 'https://mcp-google-sheets-cf.crilo-com.workers.dev/mcp';

/**
 * Colonnes Œuvre confirmées par relecture classeur (A1107 vide, A1106 = 8082005639691258507).
 * Écriture autorisée uniquement ici — index 0-based attendu après découverte ligne 2.
 */
const WRITE_IDS = {
  id: 'Yhn6L52r', // A
  type: 'Yx343cfD', // Z
  qui: '9Xe94Tbk', // AC
  collection: '3qeg4C3F', // AM
  annee: 'pLPe93k8', // AK
  detail: 'sD9w53iT', // AL
  vendue: '8KS2bk4a' // AO
} as const;

/** Colonnes Œuvre éditables phase 2 (06-champs-autorises.md) — 6 clés, hors A. */
const EDITABLE_WRITE_IDS = [
  WRITE_IDS.type,
  WRITE_IDS.qui,
  WRITE_IDS.collection,
  WRITE_IDS.annee,
  WRITE_IDS.detail,
  WRITE_IDS.vendue
] as const;

const EDITABLE_WRITE_ID_SET = new Set<string>(EDITABLE_WRITE_IDS);

const EXPECTED_COL_INDEX: Record<(typeof WRITE_IDS)[keyof typeof WRITE_IDS], number> = {
  Yhn6L52r: 0, // A
  Yx343cfD: 25, // Z
  '9Xe94Tbk': 28, // AC
  '3qeg4C3F': 38, // AM
  pLPe93k8: 36, // AK
  sD9w53iT: 37, // AL
  '8KS2bk4a': 40 // AO
};

/** Interdits confirmés : AN -Fx-, mesures AH/AI/AJ -Num-, titre, photos, etc. */
const FORBIDDEN_WRITE_IDS = new Set([
  'jT3Z5j5j', // AN -Fx-
  '66tRyTp7', // AH H
  '2Yvx3e5V', // AI L
  '6VgdG7z5', // AJ De
  'nKYaXRvj' // titre
]);

const FORBIDDEN_PREFIX = /^[=+\-@]/;

const CATALOG_ASSET = '/catalogue-oeuvres.json';
const CATALOG_TTL_MS = 60_000;
const PUBLIC_ROUTES = [
  '/api/health',
  '/api/public/catalog',
  '/api/admin/session',
  '/api/admin/parametres',
  '/api/admin/parametres/test-sheets',
  '/api/admin/parametres/sync-status',
  '/api/admin/nouvelle-oeuvre',
  '/api/admin/works',
  '/api/admin/works/:id',
  '/api/admin/works/:id/annuler',
  '/api/admin/referentiels/:sheet',
  '/api/admin/referentiels/:sheet/:id',
  '/api/admin/upload',
  '/api/admin/image',
  '/api/admin/salles',
  '/api/admin/salles/accrochages/:id',
  '/api/admin/salles/murs/:id',
  '/media/:name',
  '/api/inquiries'
] as const;

const IMAGE_SHEET_NAME = IMAGE_SHEET;
const IMAGE_EXPECTED_COL: Record<string, number> = {
  [IMAGE_IDS.photo]: 0, // A
  [IMAGE_IDS.url]: 2, // C
  [IMAGE_IDS.ordre]: 3, // D
  [IMAGE_IDS.oeuvre]: 7 // H
};

type JournalEntry = {
  qui: string;
  quand: string;
  champ: string;
  ancienne: string;
  nouvelle: string;
  annulation?: boolean;
};

type JournalDoc = {
  id: string;
  /** Clé logique KV : journaux/salles/<id>.json */
  path: string;
  entries: JournalEntry[];
};

function journalActor(request: Request): string {
  const email = accessEmail(request);
  if (email) return email;
  return 'admin';
}

async function readJournal(_env: Env, id: string): Promise<JournalDoc> {
  return readJournalDoc(id);
}

async function appendJournalEntries(
  _env: Env,
  id: string,
  entries: JournalEntry[]
): Promise<JournalDoc> {
  return appendJournalFile(id, entries);
}

function cellTextForField(field: string, raw: string | boolean): string {
  if (field === WRITE_IDS.vendue) {
    if (typeof raw === 'boolean') return raw ? 'Oui' : 'Non';
    const t = String(raw ?? '').trim();
    if (t === 'Oui' || t === 'oui' || t === '1' || t === 'true') return 'Oui';
    if (t === 'Non' || t === 'non' || t === '0' || t === 'false' || t === '') return 'Non';
    return t;
  }
  return String(raw ?? '').trim();
}

type CatalogMemo = { expires: number; body: string };
let catalogMemo: CatalogMemo | null = null;

const json = (data: unknown, status = 200, cacheControl = 'no-store') =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheControl,
      'X-Robots-Tag': 'noindex, nofollow'
    }
  });

function jsonCached(body: string): Response {
  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': `public, max-age=${Math.floor(CATALOG_TTL_MS / 1000)}, s-maxage=300`,
      'X-Robots-Tag': 'noindex, nofollow'
    }
  });
}

function methodNotAllowed(): Response {
  return json({ error: 'Méthode non autorisée.' }, 405);
}

function unauthorized(): Response {
  return json({ error: 'Accès refusé.' }, 401);
}

function requireAdmin(request: Request, env: Env): Response | null {
  if (!isAuthorized(request, env)) {
    return unauthorized();
  }
  return null;
}

function presentedAdminCode(request: Request): string {
  const headerCode = (request.headers.get('X-Admin-Code') || '').trim();
  if (headerCode) return headerCode;
  const auth = request.headers.get('Authorization') || '';
  const match = auth.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : '';
}

/** Comparaison en temps constant (pas de short-circuit sur la longueur exacte du secret). */
function timingSafeEqualString(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const left = enc.encode(a);
  const right = enc.encode(b);
  const len = Math.max(left.length, right.length, 1);
  let diff = left.length === right.length ? 0 : 1;
  for (let i = 0; i < len; i++) {
    const x = i < left.length ? left[i] : 0;
    const y = i < right.length ? right[i] : 0;
    diff |= x ^ y;
  }
  return diff === 0;
}

// Adresses autorisées à administrer une fois Cloudflare Access posé.
const ACCESS_EMAILS = new Set([
  'crilo.com@gmail.com',
  'contact@crilocom.com',
  'marcberthalon@gmail.com'
]);

function accessEmail(request: Request): string {
  // En-tête posé par Cloudflare Access après authentification par code e-mail.
  return (request.headers.get('Cf-Access-Authenticated-User-Email') || '').trim().toLowerCase();
}

function isAuthorized(request: Request, env: Env): boolean {
  // 1) Session Cloudflare Access sur /admin et /api/admin : l'identité est vérifiée en amont.
  const email = accessEmail(request);
  if (email && ACCESS_EMAILS.has(email)) return true;
  // Ne jamais accepter un simple en-tête JWT non vérifié : il peut être forgé
  // si le Worker est atteint hors de Cloudflare Access. Le repli code reste.

  // 2) Repli : code administrateur partagé, conservé pour les appels hors Access.
  const expected = env.ADMIN_ACCESS_KEY;
  if (!expected) return false;
  const presented = presentedAdminCode(request);
  if (!presented) return false;
  return timingSafeEqualString(presented, expected);
}

function dangereux(valeur: string): boolean {
  const texte = String(valeur || '').trim();
  return texte !== '' && FORBIDDEN_PREFIX.test(texte);
}

function colLetter(index: number): string {
  let n = index + 1;
  let out = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

/** Construit une plage A1 citée pour un titre d'onglet résolu par gid (Règle R4). */
function a1In(sheetTitle: string, colIndex: number, row: number): string {
  return rangeIn(sheetTitle, `${colLetter(colIndex)}${row}`);
}

async function resolveSheetTitleByGid(env: Env, gid: number): Promise<string> {
  const titles = await loadSheetTitles(env);
  return titleForGid(titles, gid);
}

/** Extrait les lignes `data:` d'un flux SSE MCP ; ignore [DONE] ; parse le JSON-RPC. */
function extractSseDataJsonRpc(body: string): unknown {
  let last: unknown = null;
  for (const line of body.split(/\r?\n/)) {
    if (!line.startsWith('data:')) continue;
    const raw = line.startsWith('data: ') ? line.slice(6) : line.slice(5);
    if (!raw || raw === '[DONE]') continue;
    last = JSON.parse(raw);
  }
  if (last == null) {
    throw new Error('Flux MCP sans data JSON-RPC');
  }
  return last;
}

async function readMcpPayload(response: Response): Promise<any> {
  const ctype = (response.headers.get('content-type') || '').toLowerCase();
  if (ctype.includes('text/event-stream')) {
    return extractSseDataJsonRpc(await response.text());
  }
  if (ctype.includes('application/json')) {
    return response.json();
  }
  const body = await response.text();
  const trimmed = body.trimStart();
  if (trimmed.startsWith('event:') || trimmed.startsWith('data:')) {
    return extractSseDataJsonRpc(body);
  }
  return JSON.parse(body);
}

async function mcpCall(env: Env, name: string, args: Record<string, unknown>, id: string) {
  if (!env.SHEETS_MCP_TOKEN) {
    throw new Error('Secret Worker manquant pour le relais classeur.');
  }
  const response = await fetch(MCP_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.SHEETS_MCP_TOKEN}`,
      'User-Agent': 'OpenBot-Worker-Client/1.0'
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id,
      method: 'tools/call',
      params: { name, arguments: args }
    })
  });
  if (!response.ok) {
    throw new Error(`Relais classeur HTTP ${response.status}`);
  }
  const payload = await readMcpPayload(response);
  if (payload?.error) {
    throw new Error(String(payload.error.message || payload.error));
  }
  const text = payload?.result?.content?.[0]?.text;
  if (typeof text === 'string') {
    try {
      return JSON.parse(text);
    } catch {
      return { raw: text };
    }
  }
  return payload?.result ?? payload;
}

function mapColumns(headerRows: string[][]): Map<string, number> {
  const map = new Map<string, number>();
  for (const row of headerRows.slice(0, 3)) {
    row.forEach((cell, index) => {
      const id = String(cell || '').trim();
      if (id && !map.has(id)) map.set(id, index);
    });
  }
  return map;
}

function requireCol(map: Map<string, number>, id: string): number {
  if (FORBIDDEN_WRITE_IDS.has(id)) {
    throw new Error(`Colonne interdite : ${id}`);
  }
  const index = map.get(id);
  if (index === undefined) {
    throw new Error(`Colonne absente du classeur : ${id}`);
  }
  const expected = EXPECTED_COL_INDEX[id as keyof typeof EXPECTED_COL_INDEX];
  if (expected !== undefined && index !== expected) {
    throw new Error(`Colonne ${id} déplacée (index ${index}, attendu ${expected}).`);
  }
  return index;
}

function existingIds(columnA: string[][]): Set<string> {
  const set = new Set<string>();
  for (const row of columnA) {
    const id = String(row?.[0] || '').trim();
    if (id) set.add(id);
  }
  return set;
}

function lastFilledRow(columnA: string[][]): number {
  let last = 0;
  columnA.forEach((row, index) => {
    if (String(row?.[0] || '').trim()) last = index + 1;
  });
  return last;
}

function newWorkId(used: Set<string>): string {
  for (let attempt = 0; attempt < 32; attempt++) {
    const bytes = crypto.getRandomValues(new Uint8Array(24));
    let digits = String((bytes[0] % 9) + 1);
    for (let i = 1; i < 19; i++) digits += String(bytes[i] % 10);
    if (
      /^\d{19}$/.test(digits) &&
      !used.has(digits) &&
      digits !== '8jcCMe46' &&
      digits !== '-RETRAIT-'
    ) {
      return digits;
    }
  }
  throw new Error('Impossible de générer un identifiant d’œuvre libre.');
}

const quoiIds = new Set(referentiels.quoi.map((item) => item.id));
const quiIds = new Set(referentiels.qui.map((item) => item.id));
const collectionIds = new Set(referentiels.collection.map((item) => item.id));

function validateBody(body: any) {
  const type = String(body?.Yx343cfD ?? '').trim();
  const qui = String(body?.['9Xe94Tbk'] ?? '').trim();
  const collection = String(body?.['3qeg4C3F'] ?? '').trim();
  const annee = String(body?.pLPe93k8 ?? '').trim();
  const detail = String(body?.sD9w53iT ?? '').trim();
  const vendueRaw = body?.['8KS2bk4a'];
  const vendue = vendueRaw === true || vendueRaw === 'Oui' || vendueRaw === 'oui' || vendueRaw === 1 || vendueRaw === '1';

  if (!type || !quoiIds.has(type)) {
    return { error: 'Type (Yx343cfD) obligatoire : id Quoi existant.' };
  }
  if (!qui || !quiIds.has(qui)) {
    return { error: 'Qui (9Xe94Tbk) obligatoire : id Qui existant.' };
  }
  if (collection && !collectionIds.has(collection)) {
    return { error: 'Collection (3qeg4C3F) : id inexistant.' };
  }
  if (dangereux(annee)) {
    return { error: 'L’année ne peut pas commencer par =, +, - ou @.' };
  }
  if (dangereux(detail)) {
    return { error: 'Le détail ne peut pas commencer par =, +, - ou @.' };
  }

  return {
    value: {
      Yx343cfD: type,
      '9Xe94Tbk': qui,
      '3qeg4C3F': collection,
      pLPe93k8: annee,
      sD9w53iT: detail,
      '8KS2bk4a': vendue
    }
  };
}

async function handleNouvelleOeuvre(request: Request, env: Env): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
  }
  if (request.method !== 'POST') {
    return json({ error: 'Méthode non autorisée.' }, 405);
  }
  if (!isAuthorized(request, env)) {
    return json({ error: 'Accès refusé.' }, 401);
  }

  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return json({ error: 'JSON invalide.' }, 400);
  }

  const checked = validateBody(body);
  if ('error' in checked && checked.error) {
    return json({ error: checked.error }, 400);
  }
  const data = checked.value!;

  try {
    const oeuvreTitle = await resolveSheetTitleByGid(env, SHEET_GIDS.oeuvre);
    const header = await mcpCall(
      env,
      'sheets_get_values',
      { spreadsheet_id: SPREADSHEET_ID, range: rangeIn(oeuvreTitle, '1:3') },
      'hdr'
    );
    const headerRows: string[][] = header?.values || [];
    const cols = mapColumns(headerRows);
    const colId = requireCol(cols, WRITE_IDS.id);
    const colType = requireCol(cols, WRITE_IDS.type);
    const colQui = requireCol(cols, WRITE_IDS.qui);
    const colCollection = requireCol(cols, WRITE_IDS.collection);
    const colAnnee = requireCol(cols, WRITE_IDS.annee);
    const colDetail = requireCol(cols, WRITE_IDS.detail);
    const colVendue = requireCol(cols, WRITE_IDS.vendue);

    // Garde-fou : uniquement ces 7 cellules, jamais AN / mesures / titre / photos.
    const allowedIndexes = new Set([colId, colType, colQui, colCollection, colAnnee, colDetail, colVendue]);
    if (allowedIndexes.size !== 7) {
      throw new Error('Collision d’index de colonnes autorisées.');
    }

    const columnA = await mcpCall(
      env,
      'sheets_get_values',
      { spreadsheet_id: SPREADSHEET_ID, range: rangeIn(oeuvreTitle, 'A:A') },
      'cola'
    );
    const used = existingIds(columnA?.values || []);
    const last = lastFilledRow(columnA?.values || []);
    const row = Math.max(last + 1, 4);
    // Pas de copie de la ligne 1106 : cellule A cible doit être vide.
    const targetA = String(columnA?.values?.[row - 1]?.[0] || '').trim();
    if (targetA) {
      throw new Error(`Ligne ${row} déjà occupée en A.`);
    }
    const id = newWorkId(used);

    const writes: Array<{ id: string; range: string; values: string[][] }> = [
      { id: WRITE_IDS.id, range: a1In(oeuvreTitle, colId, row), values: [[id]] },
      { id: WRITE_IDS.type, range: a1In(oeuvreTitle, colType, row), values: [[data.Yx343cfD]] },
      { id: WRITE_IDS.qui, range: a1In(oeuvreTitle, colQui, row), values: [[data['9Xe94Tbk']]] },
      { id: WRITE_IDS.collection, range: a1In(oeuvreTitle, colCollection, row), values: [[data['3qeg4C3F']]] },
      { id: WRITE_IDS.annee, range: a1In(oeuvreTitle, colAnnee, row), values: [[data.pLPe93k8]] },
      { id: WRITE_IDS.detail, range: a1In(oeuvreTitle, colDetail, row), values: [[data.sD9w53iT]] },
      { id: WRITE_IDS.vendue, range: a1In(oeuvreTitle, colVendue, row), values: [[data['8KS2bk4a'] ? 'Oui' : 'Non']] }
    ];

    for (const write of writes) {
      if (FORBIDDEN_WRITE_IDS.has(write.id)) {
        throw new Error(`Refus d’écrire la colonne interdite ${write.id}.`);
      }
    }

    for (const [index, write] of writes.entries()) {
      await mcpCall(
        env,
        'sheets_update_values',
        {
          spreadsheet_id: SPREADSHEET_ID,
          range: write.range,
          values: write.values
        },
        `w${index}`
      );
    }

    // Relecture ciblée de A{row} seulement (pas de plage large).
    const verify = await mcpCall(
      env,
      'sheets_get_values',
      {
        spreadsheet_id: SPREADSHEET_ID,
        range: a1In(oeuvreTitle, colId, row)
      },
      'verify'
    );
    const writtenId = String(verify?.values?.[0]?.[0] || '').trim();
    if (writtenId !== id) {
      return json({ error: 'Écriture refusée : pas de réponse du classeur.' }, 502);
    }

    return json({ ok: true, id, row });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Écriture refusée : pas de réponse du classeur.';
    return json({ error: message }, 502);
  }
}

function handleHealth(): Response {
  return json({ ok: true, service: 'galerie-memoires-api', routes: [...PUBLIC_ROUTES] });
}

async function loadCatalogPayload(request: Request, env: Env): Promise<{ body: string } | { error: string; status: number }> {
  const now = Date.now();
  if (catalogMemo && catalogMemo.expires > now) {
    return { body: catalogMemo.body };
  }

  const assetUrl = new URL(CATALOG_ASSET, request.url);
  const assetRes = await env.ASSETS.fetch(new Request(assetUrl, { method: 'GET' }));
  if (!assetRes.ok) {
    return { error: 'Catalogue public indisponible.', status: 502 };
  }

  let raw: unknown;
  try {
    raw = await assetRes.json();
  } catch {
    return { error: 'Catalogue public illisible.', status: 502 };
  }

  const works = Array.isArray(raw) ? raw : [];
  const body = JSON.stringify({
    works,
    source: 'catalogue-oeuvres.json',
    count: works.length
  });
  catalogMemo = { expires: now + CATALOG_TTL_MS, body };
  return { body };
}

async function handlePublicCatalog(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return methodNotAllowed();
  }
  const loaded = await loadCatalogPayload(request, env);
  if ('error' in loaded) {
    return json({ error: loaded.error }, loaded.status);
  }
  if (request.method === 'HEAD') {
    return new Response(null, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': `public, max-age=${Math.floor(CATALOG_TTL_MS / 1000)}, s-maxage=300`,
        'X-Robots-Tag': 'noindex, nofollow'
      }
    });
  }
  return jsonCached(loaded.body);
}

function findRowById(columnA: string[][], id: string): number | null {
  for (let index = 0; index < columnA.length; index++) {
    if (String(columnA[index]?.[0] || '').trim() === id) {
      return index + 1;
    }
  }
  return null;
}

function cellOf(row: string[] | undefined, index: number): string {
  return String(row?.[index] ?? '').trim();
}

function mediaLabelsFromBody(body: any): { authorLabel: string; titleLabel: string } {
  return {
    authorLabel: String(body?.authorLabel ?? '').trim(),
    titleLabel: String(body?.titleLabel ?? '').trim()
  };
}

async function renameWorkMedias(
  env: Env,
  workId: string,
  authorLabel: string,
  titleLabel: string
): Promise<{ planned: number; renamed: number; failed: number; results: unknown[] }> {
  const rows = await listLocalImageRowsForWork(workId);
  const steps = planMediaRenames({ workId, authorLabel, titleLabel, rows });
  if (!steps.length) {
    return { planned: 0, renamed: 0, failed: 0, results: [] };
  }
  const applied = await applyMediaRenames(env, steps, {
    updateUrl: async (photoId: string, url: string, name: string) => {
      await updateImageUrlLocal(photoId, url, name);
    }
  });
  return {
    planned: steps.length,
    renamed: applied.renamed,
    failed: applied.failed,
    results: applied.results
  };
}

function validatePatchBody(body: any) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'JSON invalide.' };
  }

  for (const key of Object.keys(body)) {
    if (key === 'expected' || key === 'authorLabel' || key === 'titleLabel') continue;
    if (FORBIDDEN_WRITE_IDS.has(key) || key === WRITE_IDS.id) {
      return { error: `Champ interdit : ${key}` };
    }
  }

  const value: Record<string, string> = {};

  if (body.Yx343cfD !== undefined) {
    const type = String(body.Yx343cfD ?? '').trim();
    if (dangereux(type)) {
      return { error: 'Type (Yx343cfD) ne peut pas commencer par =, +, - ou @.' };
    }
    if (!type || !quoiIds.has(type)) {
      return { error: 'Type (Yx343cfD) obligatoire : id Quoi existant.' };
    }
    value.Yx343cfD = type;
  }
  if (body['9Xe94Tbk'] !== undefined) {
    const qui = String(body['9Xe94Tbk'] ?? '').trim();
    if (dangereux(qui)) {
      return { error: 'Qui (9Xe94Tbk) ne peut pas commencer par =, +, - ou @.' };
    }
    if (!qui || !quiIds.has(qui)) {
      return { error: 'Qui (9Xe94Tbk) obligatoire : id Qui existant.' };
    }
    value['9Xe94Tbk'] = qui;
  }
  if (body['3qeg4C3F'] !== undefined) {
    const collection = String(body['3qeg4C3F'] ?? '').trim();
    if (dangereux(collection)) {
      return { error: 'Collection (3qeg4C3F) ne peut pas commencer par =, +, - ou @.' };
    }
    if (collection && !collectionIds.has(collection)) {
      return { error: 'Collection (3qeg4C3F) : id inexistant.' };
    }
    value['3qeg4C3F'] = collection;
  }
  if (body.pLPe93k8 !== undefined) {
    const annee = String(body.pLPe93k8 ?? '').trim();
    if (dangereux(annee)) {
      return { error: 'L’année ne peut pas commencer par =, +, - ou @.' };
    }
    value.pLPe93k8 = annee;
  }
  if (body.sD9w53iT !== undefined) {
    const detail = String(body.sD9w53iT ?? '').trim();
    if (dangereux(detail)) {
      return { error: 'Le détail ne peut pas commencer par =, +, - ou @.' };
    }
    value.sD9w53iT = detail;
  }
  if (body['8KS2bk4a'] !== undefined) {
    value['8KS2bk4a'] = cellTextForField(WRITE_IDS.vendue, body['8KS2bk4a']);
  }

  if (Object.keys(value).length === 0) {
    return { error: 'Aucun champ autorisé à modifier.' };
  }

  const expectedRaw = body.expected;
  if (expectedRaw === undefined || expectedRaw === null || typeof expectedRaw !== 'object' || Array.isArray(expectedRaw)) {
    return { error: 'expected requis : valeurs lues avant écriture (contrôle de conflit).' };
  }
  const expected: Record<string, string> = {};
  for (const field of Object.keys(value)) {
    if (!EDITABLE_WRITE_ID_SET.has(field)) {
      return { error: `Champ non éditable : ${field}` };
    }
    if (!Object.prototype.hasOwnProperty.call(expectedRaw, field)) {
      return { error: `expected manquant pour ${field}.` };
    }
    expected[field] = cellTextForField(field, expectedRaw[field]);
  }

  return { value, expected, ...mediaLabelsFromBody(body) };
}

async function handleAdminWorksList(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return methodNotAllowed();
  }
  const denied = requireAdmin(request, env);
  if (denied) return denied;

  try {
    const oeuvreTitle = await resolveSheetTitleByGid(env, SHEET_GIDS.oeuvre);
    const header = await mcpCall(
      env,
      'sheets_get_values',
      { spreadsheet_id: SPREADSHEET_ID, range: rangeIn(oeuvreTitle, '1:3') },
      'works-hdr'
    );
    const headerRows: string[][] = header?.values || [];
    const cols = mapColumns(headerRows);
    const colId = requireCol(cols, WRITE_IDS.id);
    const colType = requireCol(cols, WRITE_IDS.type);
    const colQui = requireCol(cols, WRITE_IDS.qui);
    const colCollection = requireCol(cols, WRITE_IDS.collection);
    const colAnnee = requireCol(cols, WRITE_IDS.annee);
    const colDetail = requireCol(cols, WRITE_IDS.detail);
    const colVendue = requireCol(cols, WRITE_IDS.vendue);

    const lastCol = Math.max(colId, colType, colQui, colCollection, colAnnee, colDetail, colVendue);
    const grid = await mcpCall(
      env,
      'sheets_get_values',
      { spreadsheet_id: SPREADSHEET_ID, range: rangeIn(oeuvreTitle, `A4:${colLetter(lastCol)}`) },
      'works-grid'
    );
    const rows: string[][] = grid?.values || [];
    const works = [];
    for (let i = 0; i < rows.length; i++) {
      const id = cellOf(rows[i], colId);
      if (!id) continue;
      works.push({
        id,
        row: i + 4,
        Yx343cfD: cellOf(rows[i], colType),
        '9Xe94Tbk': cellOf(rows[i], colQui),
        '3qeg4C3F': cellOf(rows[i], colCollection),
        pLPe93k8: cellOf(rows[i], colAnnee),
        sD9w53iT: cellOf(rows[i], colDetail),
        '8KS2bk4a': cellOf(rows[i], colVendue)
      });
    }
    return json({ works, count: works.length });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Lecture refusée : pas de réponse du classeur.';
    return json({ error: message }, 502);
  }
}

async function resolveEditableColumns(env: Env): Promise<{
  oeuvreTitle: string;
  cols: Map<string, number>;
  colId: number;
  fieldToCol: Record<string, number>;
}> {
  const oeuvreTitle = await resolveSheetTitleByGid(env, SHEET_GIDS.oeuvre);
  const header = await mcpCall(
    env,
    'sheets_get_values',
    { spreadsheet_id: SPREADSHEET_ID, range: rangeIn(oeuvreTitle, '1:3') },
    'patch-hdr'
  );
  const headerRows: string[][] = header?.values || [];
  const cols = mapColumns(headerRows);
  const colId = requireCol(cols, WRITE_IDS.id);
  const fieldToCol: Record<string, number> = {
    Yx343cfD: requireCol(cols, WRITE_IDS.type),
    '9Xe94Tbk': requireCol(cols, WRITE_IDS.qui),
    '3qeg4C3F': requireCol(cols, WRITE_IDS.collection),
    pLPe93k8: requireCol(cols, WRITE_IDS.annee),
    sD9w53iT: requireCol(cols, WRITE_IDS.detail),
    '8KS2bk4a': requireCol(cols, WRITE_IDS.vendue)
  };
  return { oeuvreTitle, cols, colId, fieldToCol };
}

async function findWorkRow(env: Env, oeuvreTitle: string, id: string): Promise<number | null> {
  const columnA = await mcpCall(
    env,
    'sheets_get_values',
    { spreadsheet_id: SPREADSHEET_ID, range: rangeIn(oeuvreTitle, 'A:A') },
    'patch-cola'
  );
  const row = findRowById(columnA?.values || [], id);
  if (row == null || row < 4) return null;
  return row;
}

async function readCurrentFieldValues(
  env: Env,
  oeuvreTitle: string,
  row: number,
  fieldToCol: Record<string, number>,
  fields: string[]
): Promise<Record<string, string>> {
  const current: Record<string, string> = {};
  for (const field of fields) {
    const col = fieldToCol[field];
    if (col === undefined) throw new Error(`Colonne absente pour ${field}.`);
    const cell = await mcpCall(
      env,
      'sheets_get_values',
      { spreadsheet_id: SPREADSHEET_ID, range: a1In(oeuvreTitle, col, row) },
      `read-${field}`
    );
    current[field] = cellTextForField(field, String(cell?.values?.[0]?.[0] ?? ''));
  }
  return current;
}

async function handleAdminWorkPatch(request: Request, env: Env, id: string): Promise<Response> {
  if (request.method !== 'PATCH') {
    return methodNotAllowed();
  }
  const denied = requireAdmin(request, env);
  if (denied) return denied;
  if (!id) {
    return json({ error: 'Identifiant d’œuvre manquant.' }, 400);
  }

  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return json({ error: 'JSON invalide.' }, 400);
  }

  const checked = validatePatchBody(body);
  if ('error' in checked && checked.error) {
    return json({ error: checked.error }, 400);
  }
  const data = checked.value!;
  const expected = checked.expected!;
  const authorLabel = checked.authorLabel || '';
  const titleLabel = checked.titleLabel || '';
  const qui = journalActor(request);
  const quand = new Date().toISOString();

  // Sans relais Sheets : simulation locale (journal + renommage médias). Aucune écriture classeur.
  if (!env.SHEETS_MCP_TOKEN) {
    const fields = Object.keys(data);
    const journalEntries: JournalEntry[] = fields.map((field) => ({
      qui,
      quand,
      champ: field,
      ancienne: expected[field] ?? '',
      nouvelle: data[field]
    }));
    const journal = await appendJournalEntries(env, id, journalEntries);
    const mediaRename = await renameWorkMedias(env, id, authorLabel, titleLabel);
    return json({
      ok: true,
      id,
      mode: 'local',
      updated: fields,
      journalPath: journal.path,
      journalCount: journal.entries.length,
      mediaRename
    });
  }

  try {
    const { oeuvreTitle, colId, fieldToCol } = await resolveEditableColumns(env);
    const row = await findWorkRow(env, oeuvreTitle, id);
    if (row == null) {
      return json({ error: 'Œuvre introuvable.' }, 404);
    }

    const fields = Object.keys(data);
    const current = await readCurrentFieldValues(env, oeuvreTitle, row, fieldToCol, fields);
    for (const field of fields) {
      if (current[field] !== expected[field]) {
        return json(
          {
            error: 'conflit : le classeur a changé',
            conflit: true,
            champ: field,
            attendu: expected[field],
            actuel: current[field]
          },
          409
        );
      }
    }

    const writes: Array<{ id: string; range: string; values: string[][]; field: string; ancienne: string; nouvelle: string }> =
      [];
    for (const field of fields) {
      if (!EDITABLE_WRITE_ID_SET.has(field) || FORBIDDEN_WRITE_IDS.has(field) || field === WRITE_IDS.id) {
        throw new Error(`Refus d’écrire le champ ${field}.`);
      }
      const col = fieldToCol[field];
      if (col === undefined) throw new Error(`Refus d’écrire le champ ${field}.`);
      const nouvelle = data[field];
      if (dangereux(nouvelle)) {
        return json({ error: `Valeur refusée pour ${field} : préfixe =, +, - ou @.` }, 400);
      }
      writes.push({
        id: field,
        range: a1In(oeuvreTitle, col, row),
        values: [[nouvelle]],
        field,
        ancienne: current[field],
        nouvelle
      });
    }

    for (const [index, write] of writes.entries()) {
      await mcpCall(
        env,
        'sheets_update_values',
        {
          spreadsheet_id: SPREADSHEET_ID,
          range: write.range,
          values: write.values
        },
        `p${index}`
      );
    }

    const verify = await mcpCall(
      env,
      'sheets_get_values',
      { spreadsheet_id: SPREADSHEET_ID, range: a1In(oeuvreTitle, colId, row) },
      'patch-verify'
    );
    const writtenId = String(verify?.values?.[0]?.[0] || '').trim();
    if (writtenId !== id) {
      return json({ error: 'Écriture refusée : pas de réponse du classeur.' }, 502);
    }

    const journalEntries: JournalEntry[] = writes.map((w) => ({
      qui,
      quand,
      champ: w.field,
      ancienne: w.ancienne,
      nouvelle: w.nouvelle
    }));
    const journal = await appendJournalEntries(env, id, journalEntries);
    const mediaRename = await renameWorkMedias(env, id, authorLabel, titleLabel);

    return json({
      ok: true,
      id,
      row,
      updated: fields,
      journalPath: journal.path,
      journalCount: journal.entries.length,
      mediaRename
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Écriture refusée : pas de réponse du classeur.';
    return json({ error: message }, 502);
  }
}

async function handleAdminWorkAnnuler(request: Request, env: Env, id: string): Promise<Response> {
  if (request.method !== 'POST') {
    return methodNotAllowed();
  }
  const denied = requireAdmin(request, env);
  if (denied) return denied;
  if (!id) {
    return json({ error: 'Identifiant d’œuvre manquant.' }, 400);
  }

  try {
    const doc = await readJournal(env, id);
    const last = doc.entries.length ? doc.entries[0] : null;
    if (!last) {
      return json({ error: 'Aucune modification à annuler.' }, 400);
    }
    if (!EDITABLE_WRITE_ID_SET.has(last.champ) || last.champ === WRITE_IDS.id) {
      return json({ error: `Champ interdit à annuler : ${last.champ}` }, 400);
    }
    if (dangereux(last.ancienne)) {
      return json({ error: 'Annulation refusée : ancienne valeur dangereuse.' }, 400);
    }

    const { oeuvreTitle, colId, fieldToCol } = await resolveEditableColumns(env);
    const row = await findWorkRow(env, oeuvreTitle, id);
    if (row == null) {
      return json({ error: 'Œuvre introuvable.' }, 404);
    }

    const col = fieldToCol[last.champ];
    if (col === undefined) {
      return json({ error: `Colonne absente pour ${last.champ}.` }, 502);
    }

    const currentMap = await readCurrentFieldValues(env, oeuvreTitle, row, fieldToCol, [last.champ]);
    const actuel = currentMap[last.champ];
    if (actuel !== last.nouvelle) {
      return json(
        {
          error: 'conflit : le classeur a changé',
          conflit: true,
          champ: last.champ,
          attendu: last.nouvelle,
          actuel
        },
        409
      );
    }

    await mcpCall(
      env,
      'sheets_update_values',
      {
        spreadsheet_id: SPREADSHEET_ID,
        range: a1In(oeuvreTitle, col, row),
        values: [[last.ancienne]]
      },
      'annuler'
    );

    const verify = await mcpCall(
      env,
      'sheets_get_values',
      { spreadsheet_id: SPREADSHEET_ID, range: a1In(oeuvreTitle, colId, row) },
      'annuler-verify'
    );
    const writtenId = String(verify?.values?.[0]?.[0] || '').trim();
    if (writtenId !== id) {
      return json({ error: 'Écriture refusée : pas de réponse du classeur.' }, 502);
    }

    const popped = await popLatestEntry(id);
    const journal = popped.doc;

    return json({
      ok: true,
      id,
      row,
      restored: { champ: last.champ, valeur: last.ancienne },
      journalPath: journal.path,
      journalCount: journal.entries.length
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Annulation refusée : pas de réponse du classeur.';
    return json({ error: message }, 502);
  }
}

async function handleInquiries(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return methodNotAllowed();
  }
  const denied = requireAdmin(request, env);
  if (denied) return denied;

  // Pas de D1 sur ce worker ; le classeur catalogue n'a pas d'onglet Demandes (contrat 2026-11-11).
  return json({ inquiries: [], count: 0, source: null });
}

function handleAdminSession(request: Request, env: Env): Response {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return json({ error: 'Méthode non autorisée.' }, 405);
  }
  if (!isAuthorized(request, env)) {
    return json({ error: 'Accès refusé.' }, 401);
  }
  return json({ ok: true, admin: true });
}

/**
 * GET /api/admin/parametres — état accès / synchro sans secret.
 */
function handleAdminParametres(request: Request, env: Env): Response {
  if (request.method === 'DELETE') {
    return json({ error: 'Suppression interdite.' }, 405);
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return methodNotAllowed();
  }
  const denied = requireAdmin(request, env);
  if (denied) return denied;

  const email = accessEmail(request);
  const relayHost = (() => {
    try {
      return new URL(MCP_URL).host;
    } catch {
      return 'mcp-google-sheets-cf.crilo-com.workers.dev';
    }
  })();

  return json({
    ok: true,
    access: {
      protects: ['/admin', '/api/admin'],
      emails: [...ACCESS_EMAILS],
      email: email || null,
      jwtPresent: Boolean((request.headers.get('Cf-Access-Jwt-Assertion') || '').trim())
    },
    sheets: {
      relayHost,
      tokenConfigured: Boolean(env.SHEETS_MCP_TOKEN),
      controlGid: SHEET_GIDS.oeuvre,
      spreadsheetId: SPREADSHEET_ID
    },
    // Aucun secret (ADMIN_ACCESS_KEY / SHEETS_MCP_TOKEN) dans la réponse.
    secretsExposed: false
  });
}

/**
 * POST /api/admin/parametres/test-sheets — lecture seule A1 sur gid oeuvre via le relais.
 * Aucune écriture classeur.
 */
async function handleAdminParametresTestSheets(request: Request, env: Env): Promise<Response> {
  if (request.method === 'DELETE') {
    return json({ error: 'Suppression interdite.' }, 405);
  }
  if (request.method !== 'POST') return methodNotAllowed();
  const denied = requireAdmin(request, env);
  if (denied) return denied;

  if (!env.SHEETS_MCP_TOKEN) {
    return json(
      { error: 'Relais classeur non configuré (jeton absent). Aucune lecture effectuée.' },
      503
    );
  }

  try {
    const oeuvreTitle = await resolveSheetTitleByGid(env, SHEET_GIDS.oeuvre);
    const range = rangeIn(oeuvreTitle, 'A1');
    const result = await mcpCall(
      env,
      'sheets_get_values',
      { spreadsheet_id: SPREADSHEET_ID, range },
      'param-test-a1'
    );
    const value = result?.values?.[0]?.[0] ?? '';
    return json({
      ok: true,
      gid: SHEET_GIDS.oeuvre,
      range,
      value: String(value),
      write: false
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Lecture classeur refusée.';
    return json({ error: message }, 502);
  }
}

/**
 * GET /api/admin/parametres/sync-status — vérification de fraîcheur et résolution par gid.
 * Strictement lecture seule : aucune écriture dans le classeur.
 */
async function handleAdminParametresSyncStatus(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') return methodNotAllowed();
  const denied = requireAdmin(request, env);
  if (denied) return denied;

  const exportedAt = String((visiteExportMeta as { exportedAt?: string }).exportedAt || '');
  const exportedAtLabel = String((visiteExportMeta as { exportedAtLabel?: string }).exportedAtLabel || exportedAt);
  const ageHours = exportedAt
    ? Math.max(0, Math.round(((Date.now() - Date.parse(exportedAt)) / 3600000) * 10) / 10)
    : null;

  if (!env.SHEETS_MCP_TOKEN) {
    return json({
      ok: true,
      write: false,
      liveChecked: false,
      exportedAt,
      exportedAtLabel,
      ageHours,
      localWorksCount: Array.isArray(worksData) ? worksData.length : 0,
      resolvedCount: 0
    });
  }

  try {
    const titles = await loadSheetTitles(env, true);
    const resolvedTitles: Record<string, string> = {};
    for (const [role, gid] of Object.entries(SHEET_GIDS)) {
      const t = titles.get(Number(gid));
      if (t) resolvedTitles[role] = t;
    }
    return json({
      ok: true,
      write: false,
      liveChecked: true,
      exportedAt,
      exportedAtLabel,
      ageHours,
      localWorksCount: Array.isArray(worksData) ? worksData.length : 0,
      resolvedCount: Object.keys(resolvedTitles).length,
      resolvedTitles
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Vérification lecture seule impossible.';
    return json({ error: message, write: false }, 502);
  }
}

async function handleReferentielCollection(request: Request, env: Env, sheet: string): Promise<Response> {
  if (!isSheet(sheet)) return json({ error: 'Référentiel inconnu.' }, 404);
  const denied = requireAdmin(request, env);
  if (denied) return denied;

  if (request.method === 'GET' || request.method === 'HEAD') {
    try {
      const data = await listReferentiel(sheet);
      if (request.method === 'HEAD') return new Response(null, { status: 200 });
      return json(data);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Lecture référentiel impossible.';
      return json({ error: message }, 502);
    }
  }

  if (request.method !== 'POST') return methodNotAllowed();

  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return json({ error: 'JSON invalide.' }, 400);
  }
  const result = await createReferentiel(sheet, body, journalActor(request));
  if (result.status !== 200) {
    return json({ error: result.error, ...(result.conflit ? { conflit: true } : {}) }, result.status);
  }
  return json(result.body);
}

async function handleReferentielItem(
  request: Request,
  env: Env,
  sheet: string,
  id: string
): Promise<Response> {
  if (!isSheet(sheet)) return json({ error: 'Référentiel inconnu.' }, 404);
  if (request.method === 'DELETE') {
    return json({ error: 'Suppression interdite.' }, 405);
  }
  if (request.method !== 'PATCH') return methodNotAllowed();
  const denied = requireAdmin(request, env);
  if (denied) return denied;
  if (!id) return json({ error: 'Identifiant manquant.' }, 400);

  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return json({ error: 'JSON invalide.' }, 400);
  }
  const result = await patchReferentiel(sheet, id, body, journalActor(request));
  if (result.status !== 200) {
    const payload: Record<string, unknown> = { error: result.error };
    if (result.conflit) {
      payload.conflit = true;
      payload.champ = result.champ;
      payload.attendu = result.attendu;
      payload.actuel = result.actuel;
    }
    return json(payload, result.status);
  }
  return json(result.body);
}

function decodeBase64ToBytes(raw: string): Uint8Array {
  const cleaned = String(raw || '').replace(/^data:image\/webp;base64,/i, '');
  const bin = atob(cleaned);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function newPhotoIdLocal(used: Set<string>): string {
  for (let attempt = 0; attempt < 32; attempt++) {
    const bytes = crypto.getRandomValues(new Uint8Array(8));
    const id = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 12);
    if (id && !used.has(id) && id !== '-RETRAIT-') return id;
  }
  throw new Error('Impossible de générer un id photo.');
}

/**
 * GET /api/admin/image — liste paginée (lecture).
 * POST /api/admin/image — crée une ligne, ou remplace (body.action=replace) sans casser photoId/œuvre.
 * Pas de DELETE.
 */
async function handleAdminImage(request: Request, env: Env): Promise<Response> {
  if (request.method === 'DELETE') {
    return json({ error: 'Suppression de ligne Image interdite.' }, 405);
  }

  if (request.method === 'GET') {
    const denied = requireAdmin(request, env);
    if (denied) return denied;
    const url = new URL(request.url);
    const page = url.searchParams.get('page');
    const pageSize = url.searchParams.get('pageSize');
    const q = url.searchParams.get('q') || url.searchParams.get('search') || '';
    const filter = url.searchParams.get('filter') || 'all';
    const listing = await listImagesPage(
      {
        page: page ? Number(page) : 1,
        pageSize: pageSize ? Number(pageSize) : undefined,
        q,
        filter
      },
      env
    );
    return json(listing);
  }

  if (request.method !== 'POST') return methodNotAllowed();
  const denied = requireAdmin(request, env);
  if (denied) return denied;

  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return json({ error: 'JSON invalide.' }, 400);
  }

  const action = String(body?.action || '').trim().toLowerCase();
  if (action === 'replace') {
    const photoId = String(body?.photoId || body?.[IMAGE_IDS.photo] || '').trim();
    const name = String(body?.name || body?.filename || '').trim();
    const bytes = Number(body?.bytes ?? body?.poids ?? 0) || 0;
    const width = Number(body?.width ?? body?.largeur ?? 0) || 0;
    const height = Number(body?.height ?? body?.hauteur ?? 0) || 0;
    if (!photoId) return json({ error: 'Identifiant photo manquant.' }, 400);
    if (!name) return json({ error: 'Nom de fichier manquant.' }, 400);
    const result = await replaceImageLocal(
      { photoId, name, bytes, width, height, env },
      journalActor(request)
    );
    if (result.status !== 200) return json({ error: result.error }, result.status);
    return json({ ...result.body, mode: 'local' });
  }

  const workId = String(body?.workId || body?.oeuvreId || body?.[IMAGE_IDS.oeuvre] || '').trim();
  const name = String(body?.name || body?.filename || '').trim();
  const bytes = Number(body?.bytes ?? body?.poids ?? 0) || 0;
  const width = Number(body?.width ?? body?.largeur ?? 0) || 0;
  const height = Number(body?.height ?? body?.hauteur ?? 0) || 0;

  if (!workId) return json({ error: 'Identifiant d’œuvre manquant.' }, 400);
  if (!name) return json({ error: 'Nom de fichier manquant.' }, 400);

  const url = mediaUrlFor(name);
  const actor = journalActor(request);

  // Sans relais : magasin local uniquement (aucune écriture classeur).
  if (!env.SHEETS_MCP_TOKEN) {
    const result = await upsertImageLocal({ workId, name, bytes, width, height }, actor);
    if (result.status !== 200) return json({ error: result.error }, result.status);
    return json({ ...result.body, mode: 'local' });
  }

  try {
    const imageTitle = await resolveSheetTitleByGid(env, SHEET_GIDS.image);
    const header = await mcpCall(
      env,
      'sheets_get_values',
      { spreadsheet_id: SPREADSHEET_ID, range: rangeIn(imageTitle, '1:3') },
      'img-hdr'
    );
    const headerRows: string[][] = header?.values || [];
    const cols = mapColumns(headerRows);
    for (const [id, expected] of Object.entries(IMAGE_EXPECTED_COL)) {
      const index = cols.get(id);
      if (index === undefined) throw new Error(`Colonne Image absente : ${id}`);
      if (index !== expected) {
        throw new Error(`Colonne Image ${id} déplacée (index ${index}, attendu ${expected}).`);
      }
    }
    const colPhoto = IMAGE_EXPECTED_COL[IMAGE_IDS.photo];
    const colUrl = IMAGE_EXPECTED_COL[IMAGE_IDS.url];
    const colOrdre = IMAGE_EXPECTED_COL[IMAGE_IDS.ordre];
    const colOeuvre = IMAGE_EXPECTED_COL[IMAGE_IDS.oeuvre];

    // Prélecture ciblée A:H — anti-doublon (H + URL) sans réécriture de masse.
    const grid = await mcpCall(
      env,
      'sheets_get_values',
      { spreadsheet_id: SPREADSHEET_ID, range: rangeIn(imageTitle, 'A:H') },
      'img-grid'
    );
    const values: string[][] = grid?.values || [];
    const usedPhoto = new Set<string>();
    const existingRows: Array<{ photoId: string; url: string; ordre: number; oeuvreId: string; row: number }> =
      [];
    let last = 0;
    values.forEach((row, index) => {
      const photoId = String(row?.[colPhoto] || '').trim();
      const rowUrl = String(row?.[colUrl] || '').trim();
      const oeuvreId = String(row?.[colOeuvre] || '').trim();
      const ordre = Number(row?.[colOrdre]) || 0;
      const rowNum = index + 1;
      if (photoId) {
        usedPhoto.add(photoId);
        last = rowNum;
      }
      if (rowNum >= IMAGE_FIRST_DATA_ROW && (photoId || oeuvreId || rowUrl)) {
        existingRows.push({ photoId, url: rowUrl, ordre, oeuvreId, row: rowNum });
      }
    });

    const dup = findDuplicate(
      existingRows.map((r) => ({ oeuvreId: r.oeuvreId, url: r.url, photoId: r.photoId, ordre: r.ordre, row: r.row })),
      workId,
      url
    );
    if (dup) {
      return json({
        ok: true,
        created: false,
        duplicate: true,
        photoId: dup.photoId,
        row: dup.row,
        oeuvreId: workId,
        url,
        ordre: dup.ordre,
        mode: 'sheets',
        baselineIntact: true
      });
    }

    const photoId = newPhotoIdLocal(usedPhoto);
    const ordre = nextOrdre(
      existingRows.map((r) => ({ oeuvreId: r.oeuvreId, ordre: r.ordre })),
      workId
    );
    const row = Math.max(last + 1, IMAGE_FIRST_DATA_ROW);

    const writes: Array<{ id: string; range: string; values: string[][] }> = [
      { id: IMAGE_IDS.photo, range: a1In(imageTitle, colPhoto, row), values: [[photoId]] },
      { id: IMAGE_IDS.url, range: a1In(imageTitle, colUrl, row), values: [[url]] },
      { id: IMAGE_IDS.ordre, range: a1In(imageTitle, colOrdre, row), values: [[String(ordre)]] },
      { id: IMAGE_IDS.oeuvre, range: a1In(imageTitle, colOeuvre, row), values: [[workId]] }
    ];

    for (const [index, write] of writes.entries()) {
      await mcpCall(
        env,
        'sheets_update_values',
        {
          spreadsheet_id: SPREADSHEET_ID,
          range: write.range,
          values: write.values
        },
        `img-w${index}`
      );
    }

    const verify = await mcpCall(
      env,
      'sheets_get_values',
      { spreadsheet_id: SPREADSHEET_ID, range: rangeIn(imageTitle, `A${row}:H${row}`) },
      'img-verify'
    );
    const vrow = verify?.values?.[0] || [];
    if (String(vrow[colPhoto] || '').trim() !== photoId || String(vrow[colOeuvre] || '').trim() !== workId) {
      return json({ error: 'Écriture Image refusée : relecture incohérente.' }, 502);
    }

    await appendJournalEntries(env, `image-${workId}`, [
      {
        qui: actor,
        quand: new Date().toISOString(),
        champ: IMAGE_IDS.url,
        ancienne: '',
        nouvelle: url,
        onglet: IMAGE_SHEET_NAME,
        pk: photoId,
        oeuvreId: workId,
        ordre,
        bytes,
        width,
        height
      } as JournalEntry
    ]);

    return json({
      ok: true,
      created: true,
      duplicate: false,
      photoId,
      row,
      oeuvreId: workId,
      url,
      ordre,
      bytes,
      width,
      height,
      mode: 'sheets',
      baselineIntact: true
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Écriture Image refusée.';
    return json({ error: message }, 502);
  }
}

async function handleAdminUpload(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') return methodNotAllowed();
  const denied = requireAdmin(request, env);
  if (denied) return denied;

  const ctype = (request.headers.get('content-type') || '').toLowerCase();
  let name = '';
  let bytes: Uint8Array | null = null;
  let ifExists = false;

  try {
    if (ctype.includes('multipart/form-data')) {
      const form = await request.formData();
      const file = form.get('file');
      name = String(form.get('name') || '').trim();
      const flag = form.get('ifExists');
      ifExists = flag === '1' || flag === 'true' || flag === true;
      if (file && typeof file === 'object' && 'arrayBuffer' in file) {
        const f = file as File;
        if (f.type && f.type !== WEBP_TYPE) {
          return json({ error: 'Type refusé : image/webp uniquement. L’original n’est pas accepté.' }, 400);
        }
        bytes = new Uint8Array(await f.arrayBuffer());
        if (!name) name = f.name || '';
      }
    } else if (ctype.includes('application/json')) {
      const body: any = await request.json();
      name = String(body?.name || '').trim();
      ifExists = Boolean(body?.ifExists);
      if (body?.webpBase64) bytes = decodeBase64ToBytes(String(body.webpBase64));
      else if (typeof body?.bytes === 'string') bytes = decodeBase64ToBytes(body.bytes);
    } else if (ctype.includes('image/webp') || ctype.includes('application/octet-stream')) {
      name = String(request.headers.get('x-media-name') || '').trim();
      const flag = request.headers.get('x-if-exists') || '';
      ifExists = flag === '1' || flag.toLowerCase() === 'true';
      bytes = new Uint8Array(await request.arrayBuffer());
    } else {
      return json({ error: 'Content-Type non supporté. Envoyez un WebP (multipart, JSON base64 ou binaire).' }, 400);
    }
  } catch {
    return json({ error: 'Corps illisible.' }, 400);
  }

  if (!bytes) return json({ error: 'Aucun WebP reçu. L’original ne doit pas être transmis.' }, 400);
  if (!name) return json({ error: 'Nom de fichier manquant.' }, 400);

  try {
    const result = await putMedia(env, name, bytes, { contentType: WEBP_TYPE, ifExists });
    if (!result.ok) return json({ error: result.error }, result.status || 400);
    return json(result.body);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Upload refusé.';
    return json({ error: message }, 400);
  }
}

function worksIndexForSalles(): Map<string, { title: string; image: string; slug: string }> {
  const map = new Map<string, { title: string; image: string; slug: string }>();
  const list = Array.isArray(worksData) ? (worksData as any[]) : [];
  for (const w of list) {
    const id = String(w?.legacyId || '').trim();
    if (!id) continue;
    map.set(id, {
      title: String(w.title || ''),
      image: Array.isArray(w.images) && w.images[0] ? String(w.images[0]) : '',
      slug: String(w.slug || '')
    });
  }
  return map;
}

/** GET /api/admin/salles — plan local (bâtiments → pièces → murs → accrochages). */
let adminBatsCache: { at: number; murs: Map<string, any>; accrochages: Map<string, any> } | null = null;

async function chargerBatsAdmin(env: Env): Promise<{ murs: Map<string, any>; accrochages: Map<string, any> }> {
  const now = Date.now();
  if (adminBatsCache && now - adminBatsCache.at < 60_000) return adminBatsCache;
  const murs = new Map<string, any>();
  const accrochages = new Map<string, any>();
  await Promise.all(
    ['BAT-001', 'BAT-002', 'BAT-003', 'BAT-004'].map(async (bat) => {
      const res = await env.ASSETS.fetch(
        new Request(`https://assets.local/visite-data/murs/${bat}.json`, { method: 'GET' })
      );
      if (!res.ok) return;
      const data = await res.json();
      for (const m of data.murs || []) murs.set(String(m.id), m);
      for (const a of data.accrochages || []) accrochages.set(String(a.id), a);
    })
  );
  try {
    // Les colonnes bêta (positions, géométrie) priment sur le fichier figé.
    const live = await getLiveSheets(env, frais);
    for (const m of live.murs as any[]) murs.set(String(m.id), m);
    for (const a of live.accrochages as any[]) accrochages.set(String(a.id), a);
  } catch {
    /* le fichier figé reste la référence */
  }
  adminBatsCache = { at: now, murs, accrochages };
  return adminBatsCache;
}

async function handleAdminSalles(request: Request, env: Env): Promise<Response> {
  if (request.method === 'DELETE') {
    return json({ error: 'Suppression interdite sur le plan de salle.' }, 405);
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') return methodNotAllowed();
  const denied = requireAdmin(request, env);
  if (denied) return denied;
  try {
    const plan = await getSallesPlan(worksIndexForSalles());
    try {
      const bats = await chargerBatsAdmin(env);
      for (const m of plan.murs || []) {
        const b = bats.murs.get(String(m.id));
        if (!b) continue;
        m.largeur = b.largeur;
        m.hauteur = b.hauteur;
        m.cimaise = b.cimaise;
        m.arche = b.arche;
        m.enduit = b.enduit;
      }
      for (const a of plan.accrochages || []) {
        const b = bats.accrochages.get(String(a.id));
        if (!b) continue;
        a.x = b.x;
        a.y = b.y;
        a.largeur = b.largeur;
        a.hauteur = b.hauteur;
        a.cadre = b.cadre;
      }
    } catch {
      /* le plan reste lisible sans la géométrie */
    }
    return json({ ...plan, writableColumns: WRITABLE_COLUMNS });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Plan illisible.';
    return json({ error: message }, 502);
  }
}

/** Cache mémoire des titres d'onglets (5 min), résolus par gid. */
let sheetTitleCache: { at: number; titles: Map<number, string> } | null = null;

async function loadSheetTitles(env: Env, force = false): Promise<Map<number, string>> {
  const now = Date.now();
  if (!force && sheetTitleCache && now - sheetTitleCache.at < 5 * 60 * 1000) {
    return sheetTitleCache.titles;
  }
  const payload = await mcpCall(
    env,
    'sheets_get_spreadsheet',
    { spreadsheet_id: SPREADSHEET_ID },
    'sheet-meta'
  );
  const meta = sheetTitlesFromMetadata(payload);
  const titles = new Map<number, string>();
  for (const [gid, entry] of meta) titles.set(gid, entry.title);
  sheetTitleCache = { at: now, titles };
  return titles;
}

function titleForGid(titles: Map<number, string>, gid: number): string {
  const title = titles.get(Number(gid));
  if (!title) throw new Error(`Onglet introuvable pour le gid ${gid}.`);
  return title;
}

/** Relais Sheets par gid (aucune écriture si jeton absent, aucun nom d'onglet en dur). */
/** Marqueurs -ID- / -Txt- / -Fx- : la ligne est détectée, jamais supposée. */
let sallesMarkersCache: { at: number; byGid: Map<number, Map<string, string>> } | null = null;

async function loadSallesMarkers(env: Env, gid: number): Promise<Map<string, string>> {
  const now = Date.now();
  if (sallesMarkersCache && now - sallesMarkersCache.at < 5 * 60 * 1000) {
    const hit = sallesMarkersCache.byGid.get(gid);
    if (hit) return hit;
  }
  const titles = await loadSheetTitles(env);
  const range = rangeIn(titleForGid(titles, gid), 'A1:ZZ6');
  const payload = await mcpCall(
    env,
    'sheets_get_values',
    { spreadsheet_id: SPREADSHEET_ID, range },
    `salle-markers-${gid}`
  );
  const detected = detecterLigneMarqueurs(payload?.values || []);
  const map = new Map<string, string>();
  for (const [index, marker] of detected.marqueurs) map.set(colLetter(index), marker);
  const byGid = sallesMarkersCache?.byGid || new Map<number, Map<string, string>>();
  byGid.set(gid, map);
  sallesMarkersCache = { at: now, byGid };
  return map;
}

/** Cache des colonnes résolues par la ligne 2 (ID unique), jamais par le libellé. */
let sallesColumnsCache: { at: number; byGid: Map<number, Map<string, string>> } | null = null;

async function loadSallesColumns(env: Env, gid: number): Promise<Map<string, string>> {
  const now = Date.now();
  if (sallesColumnsCache && now - sallesColumnsCache.at < 5 * 60 * 1000) {
    const hit = sallesColumnsCache.byGid.get(gid);
    if (hit) return hit;
  }
  const titles = await loadSheetTitles(env);
  const range = rangeIn(titleForGid(titles, gid), 'A2:ZZ2');
  const payload = await mcpCall(
    env,
    'sheets_get_values',
    { spreadsheet_id: SPREADSHEET_ID, range },
    `salle-cols-${gid}`
  );
  const row = Array.isArray(payload?.values?.[0]) ? payload.values[0] : [];
  const map = new Map<string, string>();
  row.forEach((value: unknown, index: number) => {
    const key = String(value ?? '').trim();
    if (!key) return;
    if (map.has(key)) {
      throw new Error(`Clé dupliquée en ligne 2 : ${key} (gid ${gid}).`);
    }
    map.set(key, colLetter(index));
  });
  const byGid = sallesColumnsCache?.byGid || new Map<number, Map<string, string>>();
  byGid.set(gid, map);
  sallesColumnsCache = { at: now, byGid };
  return map;
}

function createSallesSheetsBridge(env: Env) {
  const withRetry = async <T>(run: () => Promise<T>): Promise<T> => {
    try {
      return await run();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (/400|parse|range|introuvable/i.test(message)) {
        sheetTitleCache = null;
        return run();
      }
      throw error;
    }
  };

  return {
    async columnFor(gid: number, key: string): Promise<string> {
      const map = await loadSallesColumns(env, gid);
      const col = map.get(String(key));
      if (!col) {
        sallesColumnsCache = null;
        throw new Error(`Colonne ${key} introuvable dans la ligne 2 de l’onglet (gid ${gid}).`);
      }
      return col;
    },
    async readCell(gid: number, a1: string): Promise<string> {
      return withRetry(async () => {
        const titles = await loadSheetTitles(env);
        const range = rangeIn(titleForGid(titles, gid), a1);
        const result = await mcpCall(
          env,
          'sheets_get_values',
          { spreadsheet_id: SPREADSHEET_ID, range },
          `salle-r-${range}`
        );
        return String(result?.values?.[0]?.[0] ?? '').trim();
      });
    },
    async writeCell(gid: number, a1: string, value: string): Promise<void> {
      const col = (String(a1).match(/^[A-Z]+/) || [])[0];
      if (!col) throw new Error(`Cellule d’écriture invalide : ${a1}`);
      const markers = await loadSallesMarkers(env, gid);
      const marker = markers.get(col) || '';
      if (marker !== '-TXT-') {
        sallesMarkersCache = null;
        throw new Error(
          `Écriture refusée : colonne ${col} marquée ${marker || 'inconnue'} (seules les colonnes -Txt- sont autorisées).`
        );
      }
      await withRetry(async () => {
        const titles = await loadSheetTitles(env);
        const range = rangeIn(titleForGid(titles, gid), a1);
        await mcpCall(
          env,
          'sheets_update_values',
          { spreadsheet_id: SPREADSHEET_ID, range, values: [[value]] },
          `salle-w-${range}`
        );
      });
    }
  };
}

/**
 * Snapshot vivant de la visite : lecture seule des onglets Mur, Accrochage et
 * Jonction, superposée au fichier figé du bâtiment. Aucune écriture classeur.
 * Cache mémoire 60 s + cache HTTP 60 s ; le repli est le fichier figé.
 */
let liveSheetsCache: {
  at: number;
  promise: Promise<{
    murs: unknown[];
    accrochages: unknown[];
    jonctions: unknown[];
    volumes: unknown[];
    inactifs: { murs: string[]; accrochages: string[]; jonctions: string[] };
    inconnus: { murs: string[]; accrochages: string[]; jonctions: string[] };
  }>;
} | null = null;

async function readSheetRange(env: Env, gid: number, suffix: string, id: string): Promise<unknown[][]> {
  const titles = await loadSheetTitles(env);
  const range = rangeIn(titleForGid(titles, gid), suffix);
  const payload = await mcpCall(env, 'sheets_get_values', { spreadsheet_id: SPREADSHEET_ID, range }, id);
  return Array.isArray(payload?.values) ? payload.values : [];
}

function getLiveSheets(env: Env, force = false) {
  const now = Date.now();
  if (!force && liveSheetsCache && now - liveSheetsCache.at < 60_000) return liveSheetsCache.promise;
  const promise = (async () => {
    const [murV, accV, jonV, volV] = await Promise.all([
      readSheetRange(env, SHEET_GIDS.mur, 'A:W', 'live-mur'),
      readSheetRange(env, SHEET_GIDS.accrochage, 'A:M', 'live-acc'),
      readSheetRange(env, SHEET_GIDS.jonction, 'A:J', 'live-jon'),
      readSheetRange(env, SHEET_GIDS.volume, 'A:M', 'live-vol').catch(() => [])
    ]);
    const mursStatut = parseMursStatut(murV);
    const accStatut = parseAccrochagesStatut(accV);
    const jonStatut = parseJonctionsStatut(jonV);
    const volumes = parseVolumes(volV);
    const murs = mursStatut.actifs;
    const accrochages = accStatut.actifs;
    const jonctions = jonStatut.actifs;
    // Atomicité : les trois onglets structurants doivent être exploitables.
    if (!murs.length || !accrochages.length || !jonctions.length) {
      throw new Error('Lecture classeur incomplète : snapshot figé conservé.');
    }
    return {
      murs,
      accrochages,
      jonctions,
      volumes,
      inactifs: {
        murs: [...mursStatut.inactifs],
        accrochages: [...accStatut.inactifs],
        jonctions: [...jonStatut.inactifs]
      },
      inconnus: {
        murs: [...mursStatut.inconnus],
        accrochages: [...accStatut.inconnus],
        jonctions: [...jonStatut.inconnus]
      }
    };
  })();
  liveSheetsCache = { at: now, promise };
  // Un échec ne doit pas empoisonner le cache pendant 60 s.
  promise.catch(() => {
    if (liveSheetsCache && liveSheetsCache.promise === promise) liveSheetsCache = null;
  });
  return promise;
}

/** Purge le cache local des quatre snapshots (après une écriture admin). */
async function purgeVisiteCache(): Promise<void> {
  // Invalider la lecture mémoire ET le cache HTTP : sinon une requête juste
  // après l'écriture peut remettre l'ancienne lecture en cache.
  liveSheetsCache = null;
  adminBatsCache = null;
  try {
    if (typeof caches === 'undefined') return;
    await Promise.all(
      ['BAT-001', 'BAT-002', 'BAT-003', 'BAT-004'].map((bat) =>
        caches.default.delete(new Request(`https://snapshot.local/api/visite/${bat}`))
      )
    );
  } catch {
    /* le cache expirera de lui-même */
  }
}

async function handleVisiteBat(request: Request, env: Env, batId: string): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') return methodNotAllowed();
  const frais = new URL(request.url).searchParams.get('fresh') === '1';
  const cacheKey = new Request(`https://snapshot.local/api/visite/${batId}`);
  if (!frais) {
    try {
      if (typeof caches !== 'undefined') {
        const hit = await caches.default.match(cacheKey);
        if (hit) return hit;
      }
    } catch {
      /* cache indisponible */
    }
  }

  const baseRes = await env.ASSETS.fetch(
    new Request(new URL(`/visite-data/murs/${batId}.json`, request.url), { method: 'GET' })
  );
  if (!baseRes.ok) return json({ error: 'Bâtiment introuvable.' }, 404);
  const base = await baseRes.json();

  let merged: unknown = base;
  let source = 'fige';
  try {
    const live = await getLiveSheets(env);
    merged = mergeBat(base, live, batId);
    source = (merged as { snapshot?: { source?: string } })?.snapshot?.source || 'fige';
  } catch {
    merged = base;
  }

  const body = JSON.stringify(merged);
  const response = new Response(body, {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': frais ? 'no-store' : 'public, max-age=60',
      'x-visite-snapshot': source
    }
  });
  if (!frais) {
    try {
      if (typeof caches !== 'undefined') await caches.default.put(cacheKey, response.clone());
    } catch {
      /* ignore */
    }
  }
  return response;
}

/**
 * PATCH /api/admin/salles/accrochages/:id — déplace (colonne B du gid accrochage uniquement).
 * Corps : { murId, expectedMurId? }.
 */
async function handleAdminAccrochagePatch(request: Request, env: Env, id: string): Promise<Response> {
  if (request.method === 'DELETE') {
    return json({ error: 'Suppression d’accrochage interdite.' }, 405);
  }
  if (request.method !== 'PATCH') return methodNotAllowed();
  const denied = requireAdmin(request, env);
  if (denied) return denied;

  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return json({ error: 'JSON invalide.' }, 400);
  }
  if (body?.id || body?.AcR1a2B3 || body?.pk) {
    return json({ error: 'Écriture de la PK accrochage interdite.' }, 400);
  }
  const murId = String(body?.murId || body?.MuR1a2B3 || '').trim();
  const expectedMurId =
    body?.expectedMurId !== undefined ? String(body.expectedMurId).trim() : undefined;
  const position = body?.x !== undefined || body?.y !== undefined;
  const reset = body?.reset === true;
  if (!murId && !position && !reset) {
    return json({ error: 'Indiquez un mur (murId), une position (x, y) ou reset.' }, 400);
  }
  try {
    const sheets = createSallesSheetsBridge(env);
    const result = reset
      ? await resetAccrochagePosition(id, journalActor(request), sheets)
      : !murId
        ? await setAccrochagePosition(id, body?.x, body?.y, journalActor(request), sheets, {
            expectedX: body?.expectedX,
            expectedY: body?.expectedY
          })
        : await moveAccrochage(id, murId, journalActor(request), sheets, { expectedMurId });
    if (result.status !== 200) {
      const payload: Record<string, unknown> = { error: result.error };
      if ((result as any).conflit) {
        payload.conflit = true;
        payload.champ = (result as any).champ;
        payload.attendu = (result as any).attendu;
        payload.actuel = (result as any).actuel;
      }
      return json(payload, result.status);
    }
    await purgeVisiteCache();
    return json(result.body);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Écriture Accrochage refusée.';
    return json({ error: message }, 502);
  }
}

/**
 * PATCH /api/admin/salles/murs/:id — archive / réactive (colonne Q du gid mur uniquement).
 * Corps : { actif: false|true, expectedActif? }.
 */
async function handleAdminMurPatch(request: Request, env: Env, id: string): Promise<Response> {
  if (request.method === 'DELETE') {
    return json({ error: 'Suppression de mur interdite.' }, 405);
  }
  if (request.method !== 'PATCH') return methodNotAllowed();
  const denied = requireAdmin(request, env);
  if (denied) return denied;

  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return json({ error: 'JSON invalide.' }, 400);
  }
  if (body?.id || body?.MuR1a2B3 || body?.pk) {
    return json({ error: 'Écriture de la PK mur interdite.' }, 400);
  }
  const aActif = body?.actif !== undefined || body?.MuR7q8R9 !== undefined;
  const champs = ['largeur', 'hauteur', 'cimaise', 'arche', 'enduit'].reduce(
    (acc, key) => {
      if (body?.[key] !== undefined) acc[key] = body[key];
      return acc;
    },
    {} as Record<string, unknown>
  );
  const aGeometrie = Object.keys(champs).length > 0;
  if (!aActif && !aGeometrie) {
    return json({ error: 'Indiquez actif ou un champ de mur (largeur, hauteur, cimaise, arche, enduit).' }, 400);
  }
  const actif = body?.actif !== undefined ? body.actif : body.MuR7q8R9;
  const expectedActif =
    body?.expectedActif !== undefined ? String(body.expectedActif).trim() : undefined;
  try {
    const sheets = createSallesSheetsBridge(env);
    const result = aGeometrie
      ? await setMurChamps(id, champs, journalActor(request), sheets, { expected: body?.expected || {} })
      : await setMurActif(id, actif, journalActor(request), sheets, { expectedActif });
    if (result.status !== 200) {
      const payload: Record<string, unknown> = { error: result.error };
      if ((result as any).conflit) {
        payload.conflit = true;
        payload.champ = (result as any).champ;
        payload.attendu = (result as any).attendu;
        payload.actuel = (result as any).actuel;
      }
      return json(payload, result.status);
    }
    await purgeVisiteCache();
    return json(result.body);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Écriture Mur refusée.';
    return json({ error: message }, 502);
  }
}

async function handleMediaGet(request: Request, env: Env, name: string): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') return methodNotAllowed();
  try {
    const result = await getMedia(env, name);
    if (!result.ok) {
      // Repli assets (WebP migrés sha1) si absents du KV.
      return env.ASSETS.fetch(request);
    }
    const headers = new Headers({
      'Content-Type': result.contentType || WEBP_TYPE,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff'
    });
    if (request.method === 'HEAD') return new Response(null, { status: 200, headers });
    return new Response(result.bytes, { status: 200, headers });
  } catch {
    return env.ASSETS.fetch(request);
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    bindJournalKv(env.JOURNAL || env.MEDIA);

    const limited = rateLimitAdmin(request);
    if (limited) return limited;

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/$/, '') || '/';

    let response: Response;
    if (path === '/api/health') {
      response = handleHealth();
    } else if (path === '/api/admin/session') {
      response = await handleAdminSession(request, env);
    } else if (path === '/api/admin/parametres/test-sheets') {
      response = await handleAdminParametresTestSheets(request, env);
    } else if (path === '/api/admin/parametres/sync-status') {
      response = await handleAdminParametresSyncStatus(request, env);
    } else if (path === '/api/admin/parametres') {
      response = handleAdminParametres(request, env);
    } else if (path === '/api/public/catalog') {
      response = await handlePublicCatalog(request, env);
    } else if (path === '/api/admin/nouvelle-oeuvre') {
      response = await handleNouvelleOeuvre(request, env);
    } else if (path === '/api/admin/works') {
      response = await handleAdminWorksList(request, env);
    } else if (/^\/api\/admin\/works\/[^/]+\/annuler$/.test(path)) {
      const m = path.match(/^\/api\/admin\/works\/([^/]+)\/annuler$/) as RegExpMatchArray;
      response = await handleAdminWorkAnnuler(request, env, decodeURIComponent(m[1]));
    } else if (/^\/api\/admin\/works\/[^/]+$/.test(path)) {
      const m = path.match(/^\/api\/admin\/works\/([^/]+)$/) as RegExpMatchArray;
      response = await handleAdminWorkPatch(request, env, decodeURIComponent(m[1]));
    } else if (/^\/api\/admin\/referentiels\/[^/]+\/[^/]+$/.test(path)) {
      const m = path.match(/^\/api\/admin\/referentiels\/([^/]+)\/([^/]+)$/) as RegExpMatchArray;
      response = await handleReferentielItem(
        request,
        env,
        decodeURIComponent(m[1]),
        decodeURIComponent(m[2])
      );
    } else if (/^\/api\/admin\/referentiels\/[^/]+$/.test(path)) {
      const m = path.match(/^\/api\/admin\/referentiels\/([^/]+)$/) as RegExpMatchArray;
      response = await handleReferentielCollection(request, env, decodeURIComponent(m[1]));
    } else if (path === '/api/admin/upload') {
      response = await handleAdminUpload(request, env);
    } else if (path === '/api/admin/image') {
      response = await handleAdminImage(request, env);
    } else if (/^\/api\/visite\/(BAT-\d{3})$/.test(path)) {
      const m = path.match(/^\/api\/visite\/(BAT-\d{3})$/) as RegExpMatchArray;
      response = await handleVisiteBat(request, env, m[1]);
    } else if (path === '/api/admin/salles') {
      response = await handleAdminSalles(request, env);
    } else if (/^\/api\/admin\/salles\/accrochages\/[^/]+$/.test(path)) {
      const m = path.match(/^\/api\/admin\/salles\/accrochages\/([^/]+)$/) as RegExpMatchArray;
      response = await handleAdminAccrochagePatch(request, env, decodeURIComponent(m[1]));
    } else if (/^\/api\/admin\/salles\/murs\/[^/]+$/.test(path)) {
      const m = path.match(/^\/api\/admin\/salles\/murs\/([^/]+)$/) as RegExpMatchArray;
      response = await handleAdminMurPatch(request, env, decodeURIComponent(m[1]));
    } else if (/^\/media\/[^/]+$/.test(path)) {
      const m = path.match(/^\/media\/([^/]+)$/) as RegExpMatchArray;
      response = await handleMediaGet(request, env, decodeURIComponent(m[1]));
    } else if (path === '/api/inquiries') {
      response = await handleInquiries(request, env);
    } else if (url.pathname.startsWith('/api/')) {
      response = json({ error: 'Route API inconnue.' }, 404);
    } else {
      response = await env.ASSETS.fetch(request);
    }

    return withSecurityHeaders(response);
  }
};

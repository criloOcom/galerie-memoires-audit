/**
 * Pile de journal — stockage KV (binding JOURNAL ou MEDIA).
 * Clé : journaux/salles/<id>.json
 * Aucun accès disque au runtime.
 * Entrées : la plus récente en tête.
 */
const memory = new Map();
/** Repli tests / isolat sans KV (mémoire durable, hors disque). */
const durable = new Map();

/** @type {{ get: Function, put: Function, delete?: Function } | null} */
let journalKv = null;

export function bindJournalKv(kv) {
  journalKv = kv && typeof kv.get === 'function' && typeof kv.put === 'function' ? kv : null;
}

export function safeJournalId(id) {
  const text = String(id || '').trim();
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(text)) {
    throw new Error('Identifiant de journal refusé.');
  }
  return text;
}

export function journalKvKey(id) {
  return `journaux/salles/${safeJournalId(id)}.json`;
}

export function journalLogicalPath(id) {
  return journalKvKey(id);
}

export function resetJournalMemory() {
  memory.clear();
}

function normalize(id, entries) {
  return {
    id,
    path: journalLogicalPath(id),
    entries: Array.isArray(entries) ? entries : []
  };
}

async function readDurable(id) {
  const key = journalKvKey(id);
  if (journalKv) {
    const raw = await journalKv.get(key);
    if (!raw) return null;
    try {
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (!parsed || !Array.isArray(parsed.entries)) return null;
      return normalize(id, parsed.entries);
    } catch {
      return null;
    }
  }
  const raw = durable.get(key);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.entries)) return null;
    return normalize(id, parsed.entries);
  } catch {
    return null;
  }
}

export async function readJournalDoc(id) {
  const safe = safeJournalId(id);
  const cached = memory.get(safe);
  if (cached) return normalize(safe, cached.entries.slice());
  const fromKv = await readDurable(safe);
  if (fromKv) {
    memory.set(safe, fromKv);
    return fromKv;
  }
  return normalize(safe, []);
}

async function persist(doc) {
  const saved = normalize(doc.id, doc.entries.slice());
  memory.set(saved.id, saved);
  const key = journalKvKey(saved.id);
  const payload = JSON.stringify(saved);
  if (journalKv) {
    await journalKv.put(key, payload);
  } else {
    durable.set(key, payload);
  }
  return saved;
}

/** Ajoute des entrées. La dernière du lot devient la tête. */
export async function appendJournalEntries(id, entries) {
  const doc = await readJournalDoc(id);
  for (const entry of entries) doc.entries.unshift(entry);
  return persist(doc);
}

/**
 * Marque la tête comme annulée (écriture classeur refusée après journalisation).
 * Ne retire pas l’entrée : la trace reste pour audit.
 */
export async function markLatestJournalCancelled(id, reason = 'écriture classeur refusée') {
  const doc = await readJournalDoc(id);
  if (!doc.entries.length) return doc;
  const head = doc.entries[0];
  doc.entries[0] = {
    ...head,
    annulee: true,
    annuleeRaison: String(reason || 'écriture classeur refusée'),
    annuleeQuand: new Date().toISOString()
  };
  return persist(doc);
}

/** Retire la tête (écriture la plus récente) et renvoie le document restant. */
export async function popLatestEntry(id) {
  const doc = await readJournalDoc(id);
  if (!doc.entries.length) return { entry: null, doc };
  const entry = doc.entries[0];
  doc.entries = doc.entries.slice(1);
  const saved = await persist(doc);
  return { entry, doc: saved };
}

export async function deleteJournalFile(id) {
  const safe = safeJournalId(id);
  memory.delete(safe);
  const key = journalKvKey(safe);
  durable.delete(key);
  if (journalKv && typeof journalKv.delete === 'function') {
    try {
      await journalKv.delete(key);
    } catch {
      /* best effort */
    }
  }
}

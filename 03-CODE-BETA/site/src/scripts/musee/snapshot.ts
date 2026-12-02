/**
 * Chargement d'un bâtiment : fichier figé immédiatement, snapshot vivant en fond.
 *
 * Le Worker `/api/visite/BAT-00x` superpose les murs, accrochages et jonctions
 * du classeur au fichier figé. La première visite ne doit jamais attendre le
 * classeur : on affiche le figé, on met le vivant en cache de session, et on
 * l'utilise au chargement suivant (moins de 100 ms).
 */
const LIVE_TIMEOUT_MS = 800;
const CACHE_TTL_MS = 30_000;
const CACHE_PREFIX = 'gm-visite-bat-v1-';

type BatJson = { murs?: unknown[]; [key: string]: unknown };

function valide(data: unknown): data is BatJson {
  return Boolean(data && typeof data === 'object' && Array.isArray((data as BatJson).murs));
}

function lireCache(batId: string): BatJson | null {
  try {
    const raw = sessionStorage.getItem(CACHE_PREFIX + batId);
    if (!raw) return null;
    const entry = JSON.parse(raw) as { at?: number; data?: unknown };
    if (!entry || typeof entry.at !== 'number' || Date.now() - entry.at > CACHE_TTL_MS) return null;
    return valide(entry.data) ? entry.data : null;
  } catch {
    return null;
  }
}

function ecrireCache(batId: string, data: BatJson): void {
  try {
    sessionStorage.setItem(CACHE_PREFIX + batId, JSON.stringify({ at: Date.now(), data }));
  } catch {
    /* quota ou stockage indisponible : le fichier figé reste la référence */
  }
}

async function fetchLive(batId: string): Promise<BatJson | null> {
  try {
    const res = await fetch(`/api/visite/${batId}`, {
      headers: { accept: 'application/json' }
    });
    const type = (res.headers.get('content-type') || '').toLowerCase();
    if (!res.ok || !type.includes('application/json')) return null;
    const data = await res.json();
    return valide(data) ? data : null;
  } catch {
    return null;
  }
}

async function fetchFige(batId: string): Promise<BatJson> {
  const res = await fetch(`/visite-data/murs/${batId}.json`);
  if (!res.ok) throw new Error(`Données du bâtiment ${batId} indisponibles.`);
  return res.json();
}

export async function chargerBatJson(batId: string): Promise<BatJson> {
  const cached = lireCache(batId);
  const livePromise = fetchLive(batId);

  if (cached) {
    // Le cache de session est déjà bon : on rafraîchit en fond pour la prochaine visite.
    livePromise.then((live) => {
      if (live) ecrireCache(batId, live);
    });
    return cached;
  }

  const figePromise = fetchFige(batId);
  const live = await Promise.race([
    livePromise,
    new Promise<null>((resolve) => setTimeout(() => resolve(null), LIVE_TIMEOUT_MS))
  ]);

  if (live) {
    ecrireCache(batId, live);
    return live;
  }

  // Le classeur est plus lent que 800 ms : on affiche le figé tout de suite,
  // et on garde la réponse vivante pour le prochain chargement.
  livePromise.then((data) => {
    if (data) ecrireCache(batId, data);
  });
  return figePromise;
}

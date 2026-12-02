/**
 * Repli UI visite 3D quand WebGL / boot échoue.
 * Module sans dépendance three — testable en isolation.
 */

/** Repli UI — ne laisse pas « Chargement… / 0 salles ». */
export function applyVisiteBootFailure(
  root: ParentNode = document,
  err?: unknown
): void {
  root.getElementById('visite-loading')?.classList.add('is-hidden');
  root.getElementById('visite-fallback')?.classList.remove('is-hidden');

  const meta = root.getElementById('visite-meta');
  if (meta) meta.textContent = 'visite indisponible sur ce navigateur';

  const pill = root.getElementById('pillMurs');
  if (pill) pill.textContent = '—';

  const status = root.getElementById('visite-status');
  if (status) {
    const detail =
      err instanceof Error && err.message
        ? err.message
        : 'WebGL indisponible ou échec du chargement 3D';
    status.textContent = detail;
    status.className = 'visite-status error';
  }
}

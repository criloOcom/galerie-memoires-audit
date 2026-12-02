/**
 * HUD jalon 3 : Clair-Obscur, Regard 35mm, mini-plan, barre salles + drapeaux, visite guidée.
 */
import type { Room, SalleDetails } from './types';

function iconePourSalle(room: Room): string {
  const n = (room.nom || '').toLowerCase();
  if (/baoul|bété|bete|sénoufo|senoufo|gouro|dan|kran|agni/.test(n)) return '🇨🇮';
  if (/dogon|djenné|djenne|bambara|mali/.test(n)) return '🇲🇱';
  if (/lobi|birifor|bwa|mossi|burkina/.test(n)) return '🇧🇫';
  if (/luba|kuba|léga|lega|bembé|bembe|boyo|zandé|zande|ngbaka|songy|téké|teke|hemba|yaka|pend|congo/.test(n)) return '🇨🇩';
  if (/fang|kota|punu|kwélé|kwele|gabon/.test(n)) return '🇬🇦';
  if (/yoruba|igbo|nok|mumuy|nigeria/.test(n)) return '🇳🇬';
  if (/bamilék|bamilek|cameroun/.test(n)) return '🇨🇲';
  if (/afri|masque|sculpt|dialogue|matière/.test(n)) return '🌍';
  return '🖼️';
}

export type HudHandles = {
  setRooms: (rooms: Room[], currentId: string) => void;
  setCurrentRoom: (roomId: string) => void;
  dispose: () => void;
};

export function bindHud(opts: {
  getRooms: () => Room[];
  getRoomId: () => string;
  setPose: (pose: { x?: number; y?: number; z?: number; yaw?: number; pitch?: number }) => void;
  setDayMode: (day: boolean) => void;
  setFov: (fov: number) => void;
  getSalleDetails?: (roomId: string) => SalleDetails | null;
  onGotoRoom?: (room: Room) => void;
}): HudHandles {
  let dayMode = true;
  let fov35 = true;
  let guideTimer: ReturnType<typeof setInterval> | null = null;
  let guideIdx = 0;

  const btnCO = document.getElementById('visiteBtnClairObscur');
  const btnOpt = document.getElementById('visiteBtnOptique');
  const btnGuide = document.getElementById('visiteBtnAutoPlay');
  const btnPlan = document.getElementById('visiteBtnPlanSalle');
  const btnVue = document.getElementById('visiteBtnVueEnsemble');
  const btnVocal = document.getElementById('visiteBtnGuideVocal');
  const vocalBar = document.getElementById('visiteGuideVocal');
  const vocalTxt = document.getElementById('visiteGuideVocalTexte');
  const minimapEl = document.getElementById('visiteMinimap');
  const sallesEl = document.getElementById('visiteSalles');
  const minimapSvg = document.getElementById('visiteMinimapSvg') as SVGSVGElement | null;
  const minimapNb = document.getElementById('visiteMinimapNb');
  const btnCons = document.getElementById('visiteBtnConservateur');
  const consPanel = document.getElementById('visiteConservateur');
  const btnSalles = document.getElementById('visiteBtnSalles');
  const sallesPanel = document.getElementById('visiteSallesPanel');
  const sallesRecherche = document.getElementById('visiteSallesRecherche') as HTMLInputElement | null;
  const sallesListe = document.getElementById('visiteSallesListe');
  const btnSallesFermer = document.getElementById('visiteSallesFermer');
  const onboarding = document.getElementById('visiteOnboarding');
  const onboardingClose = document.getElementById('visiteOnboardingClose');
  const prevBtn = document.getElementById('visiteSallesPrev');
  const nextBtn = document.getElementById('visiteSallesNext');
  const parcoursSel = document.getElementById('visiteParcoursSelect') as HTMLSelectElement | null;
  let parcours = parcoursSel?.value || 'complet';
  let planOpen = false;
  let vocalOn = false;
  let consOpen = false;
  let sallesOpen = false;

  const applyOptics = () => {
    const mobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 720px)').matches;
    // Mobile : FOV large pour voir la pièce (le 42° colle au mur / fronton)
    const fov = mobile ? (fov35 ? 70 : 78) : fov35 ? 42 : 58;
    opts.setFov(fov);
    if (btnOpt) {
      btnOpt.setAttribute('aria-pressed', fov35 ? 'true' : 'false');
      btnOpt.textContent = fov35 ? 'Regard 35 mm' : 'Grand-angle 20 mm';
      btnOpt.classList.toggle('is-actif', fov35);
    }
  };
  const syncDayButton = () => {
    if (!btnCO) return;
    btnCO.setAttribute('aria-pressed', dayMode ? 'false' : 'true');
    btnCO.textContent = dayMode ? 'Jour clair' : 'Clair-Obscur';
    btnCO.title = dayMode ? 'Passer en éclairage Clair-Obscur' : 'Revenir en éclairage Jour clair';
    btnCO.classList.toggle('is-actif', !dayMode);
  };

  btnCO?.addEventListener('click', () => {
    dayMode = !dayMode;
    // API complète (lights + caissons + bouton) dès qu’elle existe
    if (typeof window !== 'undefined' && window.GM_MUSEE?.setDayMode) {
      window.GM_MUSEE.setDayMode(dayMode);
    } else {
      opts.setDayMode(dayMode);
      syncDayButton();
    }
  });
  btnOpt?.addEventListener('click', () => {
    fov35 = !fov35;
    applyOptics();
  });

  const esc = (value: string) =>
    value.replace(/[&<>"']/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string
    );
  const ORIENT: Record<string, string> = {
    north: 'Nord',
    south: 'Sud',
    east: 'Est',
    west: 'Ouest'
  };
  const metres = (cm: number) => (cm / 100).toFixed(2).replace('.', ',') + ' m';

  const peindreConservateur = () => {
    if (!consPanel) return;
    const detail = opts.getSalleDetails?.(opts.getRoomId());
    if (!detail) {
      consPanel.innerHTML =
        '<div class="cons-tete"><h2>Mode conservateur</h2><button type="button" class="cons-fermer" data-cons-close aria-label="Fermer">×</button></div><p class="cons-meta">Salle non documentée.</p>';
      return;
    }
    const oeuvres = detail.murs.reduce((n, m) => n + m.oeuvres.length, 0);
    const murs = detail.murs
      .map((mur) => {
        const lignes = mur.oeuvres
          .map(
            (o) =>
              `<li><span>${esc(o.titre)}</span><span>${o.largeurCm}×${o.hauteurCm} cm</span></li>`
          )
          .join('');
        return (
          `<details><summary>${esc(mur.nom)} · ${ORIENT[mur.orientation] || mur.orientation} · ${metres(mur.largeurCm)}</summary>` +
          `<p class="cons-meta">${mur.id} · cimaise ${metres(mur.cimaiseCm)} · ${esc(mur.enduit || 'enduit non documenté')} · ${mur.oeuvres.length} œuvre(s)${mur.actif ? '' : ' · mur archivé'}</p>` +
          (lignes ? `<ul>${lignes}</ul>` : '<p class="cons-meta">Aucune œuvre accrochée.</p>') +
          `</details>`
        );
      })
      .join('');
    consPanel.innerHTML =
      `<div class="cons-tete"><div><h2>Mode conservateur</h2>` +
      `<p class="cons-meta">${esc(detail.id)} · ${esc(detail.nom)}</p>` +
      `<p class="cons-meta">${metres(detail.wM * 100)} × ${metres(detail.dM * 100)} × ${metres(detail.hM * 100)} · ${detail.murs.length} mur(s) · ${oeuvres} œuvre(s)</p></div>` +
      `<button type="button" class="cons-fermer" data-cons-close aria-label="Fermer">×</button></div>` +
      `<p class="cons-meta">Inventaire technique en lecture seule. Les modifications se font dans l’administration, protégée par Cloudflare Access.</p>` +
      murs;
  };

  const basculerConservateur = (ouvrir?: boolean) => {
    consOpen = ouvrir === undefined ? !consOpen : ouvrir;
    if (btnCons) {
      btnCons.setAttribute('aria-pressed', consOpen ? 'true' : 'false');
      btnCons.classList.toggle('is-actif', consOpen);
    }
    if (consPanel) consPanel.hidden = !consOpen;
    if (consOpen) peindreConservateur();
  };

  btnCons?.addEventListener('click', () => basculerConservateur());
  consPanel?.addEventListener('click', (event) => {
    const target = event.target as Element | null;
    if (target?.closest?.('[data-cons-close]')) basculerConservateur(false);
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && consOpen) basculerConservateur(false);
  });

  const gotoRoom = (room: Room) => {
    opts.setPose({
      x: room.xM,
      y: 1.62,
      z: room.zM + Math.min(2.4, room.dM * 0.3),
      yaw: 0,
      pitch: -0.12
    });
    opts.onGotoRoom?.(room);
    setCurrentRoom(room.id);
  };

  const peindreListeSalles = (rooms: Room[], currentId: string, requete = '') => {
    if (!sallesListe) return;
    const q = requete.trim().toLowerCase();
    const list = rooms
      .filter((r) => !r.estCouloir)
      .filter((r) => !q || `${r.nom} ${r.id}`.toLowerCase().includes(q))
      .sort((a, b) => a.id.localeCompare(b.id, 'fr', { numeric: true }));
    sallesListe.replaceChildren();
    if (!list.length) {
      const vide = document.createElement('p');
      vide.className = 'meta';
      vide.textContent = 'Aucune salle ne correspond.';
      sallesListe.appendChild(vide);
      return;
    }
    for (const room of list) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = room.id === currentId ? 'is-actif' : '';
      const nom = document.createElement('span');
      nom.textContent = room.nom;
      const id = document.createElement('small');
      id.textContent = room.id;
      b.append(nom, id);
      b.addEventListener('click', () => {
        gotoRoom(room);
        fermerSalles();
      });
      sallesListe.appendChild(b);
    }
  };

  const fermerSalles = () => {
    sallesOpen = false;
    if (btnSalles) {
      btnSalles.setAttribute('aria-pressed', 'false');
      btnSalles.classList.remove('is-actif');
    }
    if (sallesPanel) sallesPanel.hidden = true;
  };

  const basculerSalles = () => {
    sallesOpen = !sallesOpen;
    if (btnSalles) {
      btnSalles.setAttribute('aria-pressed', sallesOpen ? 'true' : 'false');
      btnSalles.classList.toggle('is-actif', sallesOpen);
    }
    if (sallesPanel) sallesPanel.hidden = !sallesOpen;
    if (sallesOpen) {
      peindreListeSalles(opts.getRooms(), opts.getRoomId(), sallesRecherche?.value || '');
      sallesRecherche?.focus();
    }
  };

  btnSalles?.addEventListener('click', basculerSalles);
  btnSallesFermer?.addEventListener('click', fermerSalles);
  sallesRecherche?.addEventListener('input', () => {
    peindreListeSalles(opts.getRooms(), opts.getRoomId(), sallesRecherche.value);
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && sallesOpen) fermerSalles();
  });

  if (onboarding) {
    try {
      if (!localStorage.getItem('gm-visite-onboarding-v1')) {
        window.setTimeout(() => { onboarding.hidden = false; }, 350);
      }
    } catch {
      /* stockage local indisponible : ne pas bloquer la visite */
    }
    onboardingClose?.addEventListener('click', () => {
      onboarding.hidden = true;
      try { localStorage.setItem('gm-visite-onboarding-v1', '1'); } catch { /* ignore */ }
    });
    onboarding.addEventListener('click', (event) => {
      if (event.target === onboarding) {
        onboarding.hidden = true;
        try { localStorage.setItem('gm-visite-onboarding-v1', '1'); } catch { /* ignore */ }
      }
    });
  }

  const paintMinimap = (rooms: Room[], currentId: string) => {
    if (!minimapSvg) return;
    let minX = Infinity,
      maxX = -Infinity,
      minZ = Infinity,
      maxZ = -Infinity;
    for (const r of rooms) {
      minX = Math.min(minX, r.minX);
      maxX = Math.max(maxX, r.maxX);
      minZ = Math.min(minZ, r.minZ);
      maxZ = Math.max(maxZ, r.maxZ);
    }
    const spanX = Math.max(8, maxX - minX);
    const spanZ = Math.max(8, maxZ - minZ);
    const W = 100;
    const H = 100;
    const pad = 6;
    const sc = Math.min((W - pad * 2) / spanX, (H - pad * 2) / spanZ);
    const ox = pad + (W - pad * 2 - spanX * sc) * 0.5;
    const oy = pad + (H - pad * 2 - spanZ * sc) * 0.5;
    const to = (x: number, z: number) => ({
      x: ox + (x - minX) * sc,
      y: oy + (z - minZ) * sc
    });
    const parts: string[] = [];
    for (const r of rooms) {
      const p = to(r.minX, r.minZ);
      const w = Math.max(1.2, r.wM * sc);
      const h = Math.max(1.2, r.dM * sc);
      const fill = r.id === currentId ? '#D4A84F' : r.estCouloir ? '#5a5044' : '#2c261f';
      parts.push(
        `<rect x="${p.x.toFixed(1)}" y="${p.y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${fill}" stroke="#B8985D" stroke-width="0.4" rx="0.3" data-room="${r.id}" style="cursor:pointer"><title>${r.nom}</title></rect>`
      );
    }
    minimapSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    minimapSvg.innerHTML = parts.join('');
    if (minimapNb) {
      const n = rooms.filter((r) => !r.estCouloir).length;
      minimapNb.textContent = `${n} salles`;
    }
  };

  // Clic sur le plan : on entre dans la salle choisie (v95).
  minimapSvg?.addEventListener('click', (event) => {
    const target = event.target as Element | null;
    const rect = target?.closest?.('[data-room]');
    const id = rect?.getAttribute('data-room');
    if (!id) return;
    const room = opts.getRooms().find((r) => r.id === id);
    if (room) gotoRoom(room);
  });

  const setRooms = (rooms: Room[], currentId: string) => {
    const matchParcours = (r: Room) => {
      if (parcours === 'complet') return true;
      const t = `${r.nom} ${r.categorie || ''}`.toLowerCase();
      if (parcours === 'afrique') return /afri|baoul|bété|dogon|fang|luba|yoruba|lobi|sénoufo|masque|sculpt|bamil/.test(t);
      if (parcours === 'maitres') return /maître|maitre|huile|gouache|paysage|rotonde|salon|portrait/.test(t);
      if (parcours === 'moderne') return /acrylique|papier|mixte|estampe|moderne|format|architecture|atelier/.test(t);
      return true;
    };
    if (sallesEl) {
      sallesEl.replaceChildren();
      const allSalles = rooms.filter((r) => !r.estCouloir);
      const filtered = allSalles.filter(matchParcours);
      const list = filtered.length ? filtered : allSalles;
      list.forEach((r, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'visite-salle-chip' + (r.id === currentId ? ' is-actif' : '');
        b.dataset.roomId = r.id;
        const num = Number(String(r.id).replace(/\D+/g, '')) || i + 1;
        b.textContent = `${iconePourSalle(r)} ${num} · ${r.nom.slice(0, 22)}`;
        b.title = r.nom;
        b.addEventListener('click', () => gotoRoom(r));
        sallesEl.appendChild(b);
      });
    }
    paintMinimap(rooms, currentId);
    if (sallesOpen) peindreListeSalles(rooms, currentId, sallesRecherche?.value || '');
    // Lien direct pour le propriétaire : ?conservateur=1 ouvre l'inventaire.
    if (!consOpen && new URLSearchParams(window.location.search).get('conservateur') === '1') {
      basculerConservateur(true);
    }
  };

  const setCurrentRoom = (roomId: string) => {
    sallesEl?.querySelectorAll('.visite-salle-chip').forEach((el) => {
      el.classList.toggle('is-actif', (el as HTMLElement).dataset.roomId === roomId);
    });
    paintMinimap(opts.getRooms(), roomId);
    if (consOpen) peindreConservateur();
  };

  const stopGuide = () => {
    if (guideTimer) clearInterval(guideTimer);
    guideTimer = null;
    if (btnGuide) {
      btnGuide.setAttribute('aria-pressed', 'false');
      btnGuide.textContent = 'Visite guidée';
      btnGuide.classList.remove('is-actif');
    }
  };

  btnGuide?.addEventListener('click', () => {
    if (guideTimer) {
      stopGuide();
      return;
    }
    const salles = opts.getRooms().filter((r) => !r.estCouloir);
    if (!salles.length) return;
    guideIdx = Math.max(
      0,
      salles.findIndex((r) => r.id === opts.getRoomId())
    );
    btnGuide.setAttribute('aria-pressed', 'true');
    btnGuide.textContent = 'Pause guidée';
    btnGuide.classList.add('is-actif');
    gotoRoom(salles[guideIdx]);
    guideTimer = setInterval(() => {
      guideIdx = (guideIdx + 1) % salles.length;
      gotoRoom(salles[guideIdx]);
    }, 7000);
  });

  prevBtn?.addEventListener('click', () => {
    sallesEl?.scrollBy({ left: -220, behavior: 'smooth' });
  });
  nextBtn?.addEventListener('click', () => {
    sallesEl?.scrollBy({ left: 220, behavior: 'smooth' });
  });

  btnPlan?.addEventListener('click', () => {
    planOpen = !planOpen;
    btnPlan.setAttribute('aria-pressed', planOpen ? 'true' : 'false');
    btnPlan.classList.toggle('is-actif', planOpen);
    if (minimapEl) {
      minimapEl.classList.toggle('is-open', planOpen);
      const mobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 720px)').matches;
      minimapEl.style.transform = !mobile && planOpen ? 'scale(1.35)' : '';
      minimapEl.style.transformOrigin = 'bottom right';
      minimapEl.style.pointerEvents = planOpen ? 'auto' : 'none';
    }
  });

  btnVue?.addEventListener('click', () => {
    const rooms = opts.getRooms().filter((r) => !r.estCouloir);
    const cur = rooms.find((r) => r.id === opts.getRoomId()) || rooms[0];
    if (!cur) return;
    opts.setPose({
      x: cur.xM,
      y: 1.72,
      z: cur.zM + Math.min(4.8, cur.dM * 0.42),
      yaw: 0,
      pitch: -0.28
    });
  });

  const parler = (texte: string) => {
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      if (!vocalOn) return;
      const u = new SpeechSynthesisUtterance(texte);
      u.lang = 'fr-FR';
      window.speechSynthesis.speak(u);
    } catch { /* ignore */ }
  };

  btnVocal?.addEventListener('click', () => {
    vocalOn = !vocalOn;
    btnVocal.setAttribute('aria-pressed', vocalOn ? 'true' : 'false');
    btnVocal.classList.toggle('is-actif', vocalOn);
    vocalBar?.classList.toggle('is-hidden', !vocalOn);
    const room = opts.getRooms().find((r) => r.id === opts.getRoomId());
    const msg = vocalOn
      ? `Vous êtes dans ${room?.nom || 'la salle'}. Suivez les rubans ou ouvrez le plan.`
      : 'Bienvenue dans la visite immersive Galerie Mémoires.';
    if (vocalTxt) vocalTxt.textContent = msg;
    parler(msg);
  });

  parcoursSel?.addEventListener('change', () => {
    parcours = parcoursSel.value || 'complet';
    const rooms = opts.getRooms();
    setRooms(rooms, opts.getRoomId());
    const match = (r: Room) => {
      if (parcours === 'complet') return true;
      const t = `${r.nom} ${r.categorie || ''}`.toLowerCase();
      if (parcours === 'afrique') return /afri|baoul|bété|dogon|fang|luba|yoruba|lobi|sénoufo|masque|sculpt|bamil/.test(t);
      if (parcours === 'maitres') return /maître|maitre|huile|gouache|paysage|rotonde|salon|portrait/.test(t);
      if (parcours === 'moderne') return /acrylique|papier|mixte|estampe|moderne|format|architecture|atelier/.test(t);
      return true;
    };
    const first = rooms.find((r) => !r.estCouloir && match(r));
    if (first) gotoRoom(first);
  });

  applyOptics();
  opts.setDayMode(true);
  syncDayButton();

  return {
    setRooms,
    setCurrentRoom,
    dispose: () => { stopGuide(); try { window.speechSynthesis?.cancel(); } catch {} }
  };
}

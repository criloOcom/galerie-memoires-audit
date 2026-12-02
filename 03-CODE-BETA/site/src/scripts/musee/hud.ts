/**
 * HUD visite : navigation (plan, salles, avancer), découverte (visite guidée,
 * guide vocal, conservateur) et réglages (bâtiment, parcours, lumière, optique).
 * Trois niveaux lisibles, recherche de salle et plan accessible au clavier.
 */
import type { PastilleTrace, SegmentTrace } from './circuits';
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
  setCameraPose: (x: number, z: number, yaw: number) => void;
  fermerPanneaux: () => void;
  dispose: () => void;
};

export function bindHud(opts: {
  getRooms: () => Room[];
  getRoomId: () => string;
  setPose: (pose: { x?: number; y?: number; z?: number; yaw?: number; pitch?: number }) => void;
  setDayMode: (day: boolean) => void;
  setFov: (fov: number) => void;
  getSalleDetails?: (roomId: string) => SalleDetails | null;
  getCircuits?: () => { segments: SegmentTrace[]; pastilles: PastilleTrace[] };
  getPose?: () => { x: number; z: number; yaw: number };
  onGotoRoom?: (room: Room) => void;
  onPanelOpen?: () => void;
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
  const sallesCompte = document.getElementById('visiteSallesCompte');
  const btnSallesFermer = document.getElementById('visiteSallesFermer');
  const btnSalleCourante = document.getElementById('visiteSalleCourante');
  const btnToutesSalles = document.getElementById('visiteToutesSalles');
  const btnAide = document.getElementById('visiteBtnAide');
  const onboarding = document.getElementById('visiteOnboarding');
  const onboardingClose = document.getElementById('visiteOnboardingClose');
  const prevBtn = document.getElementById('visiteSallesPrev');
  const nextBtn = document.getElementById('visiteSallesNext');
  const parcoursSel = document.getElementById('visiteParcoursSelect') as HTMLSelectElement | null;
  const statutEl = document.getElementById('visite-status');
  let parcours = parcoursSel?.value || 'complet';
  let planOpen = false;
  let vocalOn = false;
  let consOpen = false;
  let sallesOpen = false;
  let statutTimer: ReturnType<typeof setTimeout> | null = null;

  const reduceMotion = () =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const statut = (texte: string, ms = 2200) => {
    if (!statutEl) return;
    if (statutTimer) clearTimeout(statutTimer);
    statutEl.textContent = texte;
    statutEl.classList.remove('error');
    if (ms > 0) {
      statutTimer = setTimeout(() => {
        if (statutEl.textContent === texte) statutEl.textContent = '';
      }, ms);
    }
  };

  const matchParcours = (r: Room) => {
    if (parcours === 'complet') return true;
    const t = `${r.nom} ${r.categorie || ''}`.toLowerCase();
    if (parcours === 'afrique') return /afri|baoul|bété|dogon|fang|luba|yoruba|lobi|sénoufo|masque|sculpt|bamil/.test(t);
    if (parcours === 'maitres') return /maître|maitre|huile|gouache|paysage|rotonde|salon|portrait/.test(t);
    if (parcours === 'moderne') return /acrylique|papier|mixte|estampe|moderne|format|architecture|atelier/.test(t);
    return true;
  };

  const sallesTriees = (filtrer = true): Room[] => {
    const toutes = opts.getRooms().filter((r) => !r.estCouloir);
    const filtrees = filtrer ? toutes.filter(matchParcours) : toutes;
    return (filtrees.length ? filtrees : toutes).sort((a, b) =>
      a.id.localeCompare(b.id, 'fr', { numeric: true })
    );
  };

  // --- Menus : Découvrir et Réglages ---------------------------------------
  const menus = Array.from(document.querySelectorAll<HTMLElement>('[data-menu]'));
  const panneauDe = (menu: HTMLElement) =>
    menu.querySelector<HTMLElement>('.visite-menu__panneau');
  const boutonDe = (menu: HTMLElement) =>
    menu.querySelector<HTMLElement>('.visite-menu__bouton');

  const fermerMenus = (sauf?: HTMLElement) => {
    for (const menu of menus) {
      if (menu === sauf) continue;
      const bouton = boutonDe(menu);
      const panneau = panneauDe(menu);
      if (!bouton || !panneau) continue;
      bouton.setAttribute('aria-expanded', 'false');
      panneau.hidden = true;
    }
  };

  const basculerMenu = (menu: HTMLElement) => {
    const bouton = boutonDe(menu);
    const panneau = panneauDe(menu);
    if (!bouton || !panneau) return;
    const ouvrir = panneau.hidden;
    fermerMenus(menu);
    panneau.hidden = !ouvrir;
    bouton.setAttribute('aria-expanded', ouvrir ? 'true' : 'false');
    if (ouvrir) {
      opts.onPanelOpen?.();
      fermerSalles(false);
      if (consOpen) basculerConservateur(false);
      panneau.querySelector<HTMLElement>('button, select, input, a')?.focus();
    }
  };

  for (const menu of menus) {
    boutonDe(menu)?.addEventListener('click', () => basculerMenu(menu));
  }
  document.addEventListener('pointerdown', (event) => {
    const cible = event.target as Element | null;
    fermerMenus(cible?.closest?.('[data-menu]') as HTMLElement | undefined);
  });

  // --- Optique et lumière --------------------------------------------------
  const applyOptics = () => {
    const mobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 720px)').matches;
    // Mobile : FOV large pour voir la pièce (le 42° colle au mur / fronton)
    const fov = mobile ? (fov35 ? 70 : 78) : fov35 ? 42 : 58;
    opts.setFov(fov);
    if (btnOpt) {
      btnOpt.setAttribute('aria-pressed', fov35 ? 'true' : 'false');
      btnOpt.textContent = fov35 ? 'Vue 35 mm' : 'Grand-angle';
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

  // --- Mode conservateur ---------------------------------------------------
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
    if (consOpen) {
      opts.onPanelOpen?.();
      fermerMenus();
      fermerSalles(false);
      peindreConservateur();
    }
  };

  btnCons?.addEventListener('click', () => basculerConservateur());
  consPanel?.addEventListener('click', (event) => {
    const target = event.target as Element | null;
    if (target?.closest?.('[data-cons-close]')) basculerConservateur(false);
  });

  // --- Salles --------------------------------------------------------------
  const majSalleCourante = (roomId: string) => {
    const room = opts.getRooms().find((r) => r.id === roomId);
    const label = document.getElementById('visite-salle-nom');
    if (label && room) label.textContent = room.nom;
    if (btnSalleCourante) {
      btnSalleCourante.title = room
        ? `${room.nom} — ouvrir la liste des salles`
        : 'Ouvrir la liste des salles';
    }
    if (sallesEl && room) {
      sallesEl.replaceChildren();
    }
  };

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
    statut(`Salle : ${room.nom}`, 1800);
  };

  const peindreListeSalles = (currentId: string, requete = '') => {
    if (!sallesListe) return;
    const q = requete.trim().toLowerCase();
    const base = sallesTriees();
    const list = base.filter((r) => !q || `${r.nom} ${r.id}`.toLowerCase().includes(q));
    sallesListe.replaceChildren();
    if (sallesCompte) {
      const parcoursLabel =
        parcours === 'afrique'
          ? 'art africain'
          : parcours === 'maitres'
            ? 'maîtres et huiles'
            : parcours === 'moderne'
              ? 'peinture moderne'
              : 'parcours complet';
      sallesCompte.textContent = `${list.length} salle${list.length > 1 ? 's' : ''} · ${parcoursLabel}`;
    }
    if (!list.length) {
      const vide = document.createElement('p');
      vide.className = 'visite-salles-vide';
      vide.textContent = 'Aucune salle ne correspond. Effacez la recherche ou changez de parcours.';
      sallesListe.appendChild(vide);
      return;
    }
    for (const room of list) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = room.id === currentId ? 'is-actif' : '';
      b.dataset.roomId = room.id;
      b.title = `${room.nom} · ${room.id}`;
      b.setAttribute('aria-label', `${room.nom} (${room.id})`);
      if (room.id === currentId) b.setAttribute('aria-current', 'true');
      const nom = document.createElement('span');
      nom.textContent = `${iconePourSalle(room)} ${room.nom}`;
      const id = document.createElement('small');
      id.textContent = room.id;
      b.append(nom);
      if (room.id === currentId) {
        const ici = document.createElement('span');
        ici.className = 'visite-salle-ici';
        ici.textContent = 'Vous êtes ici';
        b.append(ici);
      }
      b.append(id);
      b.addEventListener('click', () => {
        gotoRoom(room);
        fermerSalles();
      });
      b.addEventListener('keydown', (event) => {
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
        event.preventDefault();
        const boutons = Array.from(sallesListe.querySelectorAll<HTMLButtonElement>('button'));
        const index = boutons.indexOf(b);
        const suivant = event.key === 'ArrowDown' ? index + 1 : index - 1;
        boutons[(suivant + boutons.length) % boutons.length]?.focus();
      });
      sallesListe.appendChild(b);
    }
  };

  const ouvrirSalles = () => {
    opts.onPanelOpen?.();
    sallesOpen = true;
    if (btnSalles) {
      btnSalles.setAttribute('aria-pressed', 'true');
      btnSalles.classList.add('is-actif');
    }
    if (btnSalleCourante) btnSalleCourante.setAttribute('aria-expanded', 'true');
    if (sallesPanel) sallesPanel.hidden = false;
    fermerMenus();
    basculerConservateur(false);
    peindreListeSalles(opts.getRoomId(), sallesRecherche?.value || '');
    sallesRecherche?.focus();
  };

  const fermerSalles = (rendreFocus = true) => {
    if (!sallesOpen && sallesPanel?.hidden) return;
    sallesOpen = false;
    if (btnSalles) {
      btnSalles.setAttribute('aria-pressed', 'false');
      btnSalles.classList.remove('is-actif');
    }
    if (btnSalleCourante) btnSalleCourante.setAttribute('aria-expanded', 'false');
    if (sallesPanel) sallesPanel.hidden = true;
    if (rendreFocus) btnSalles?.focus();
  };

  const basculerSalles = () => {
    if (sallesOpen) fermerSalles();
    else ouvrirSalles();
  };

  btnSalles?.addEventListener('click', basculerSalles);
  btnToutesSalles?.addEventListener('click', basculerSalles);
  btnSalleCourante?.addEventListener('click', basculerSalles);
  btnSallesFermer?.addEventListener('click', () => fermerSalles());
  sallesRecherche?.addEventListener('input', () => {
    peindreListeSalles(opts.getRoomId(), sallesRecherche.value);
  });
  sallesRecherche?.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowDown') return;
    event.preventDefault();
    sallesListe?.querySelector<HTMLButtonElement>('button')?.focus();
  });

  prevBtn?.addEventListener('click', () => {
    const list = sallesTriees();
    if (!list.length) return;
    const index = list.findIndex((r) => r.id === opts.getRoomId());
    gotoRoom(list[(index - 1 + list.length) % list.length]);
  });
  nextBtn?.addEventListener('click', () => {
    const list = sallesTriees();
    if (!list.length) return;
    const index = list.findIndex((r) => r.id === opts.getRoomId());
    gotoRoom(list[(index + 1) % list.length]);
  });

  // --- Aide ----------------------------------------------------------------
  const fermerOnboarding = () => {
    if (!onboarding) return;
    onboarding.hidden = true;
    try {
      localStorage.setItem('gm-visite-onboarding-v1', '1');
    } catch {
      /* stockage local indisponible */
    }
    btnAide?.focus();
  };

  const ouvrirOnboarding = () => {
    if (!onboarding) return;
    opts.onPanelOpen?.();
    fermerMenus();
    fermerSalles(false);
    basculerConservateur(false);
    onboarding.hidden = false;
    onboardingClose?.focus();
  };

  btnAide?.addEventListener('click', ouvrirOnboarding);

  if (onboarding) {
    const lienOeuvre = new URLSearchParams(window.location.search).has('oeuvre');
    try {
      if (!lienOeuvre && !localStorage.getItem('gm-visite-onboarding-v1')) {
        window.setTimeout(() => {
          if (onboarding.hidden) {
            onboarding.hidden = false;
            onboardingClose?.focus();
          }
        }, 350);
      }
    } catch {
      /* stockage local indisponible : ne pas bloquer la visite */
    }
    onboardingClose?.addEventListener('click', fermerOnboarding);
    onboarding.addEventListener('click', (event) => {
      if (event.target === onboarding) fermerOnboarding();
    });
    onboarding.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        fermerOnboarding();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusables = Array.from(
        onboarding.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => !el.hasAttribute('disabled'));
      if (!focusables.length) return;
      const premier = focusables[0];
      const dernier = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === premier) {
        event.preventDefault();
        dernier.focus();
      } else if (!event.shiftKey && document.activeElement === dernier) {
        event.preventDefault();
        premier.focus();
      }
    });
  }

  window.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (sallesOpen) {
      fermerSalles();
      return;
    }
    if (consOpen) {
      basculerConservateur(false);
      return;
    }
    if (menus.some((menu) => panneauDe(menu)?.hidden === false)) {
      fermerMenus();
      return;
    }
    if (onboarding && !onboarding.hidden) fermerOnboarding();
  });

  // --- Plan ----------------------------------------------------------------
  let projectMinimap: ((x: number, z: number) => { x: number; y: number }) | null = null;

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
    projectMinimap = to;
    const parts: string[] = [];
    for (const r of rooms) {
      const p = to(r.minX, r.minZ);
      const w = Math.max(1.2, r.wM * sc);
      const h = Math.max(1.2, r.dM * sc);
      const fill = r.id === currentId ? '#D4A84F' : r.estCouloir ? '#5a5044' : '#2c261f';
      parts.push(
        `<g data-room="${esc(r.id)}" tabindex="0" role="button" aria-label="Entrer dans ${esc(r.nom)}">` +
          `<rect x="${p.x.toFixed(1)}" y="${p.y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${fill}" stroke="#B8985D" stroke-width="0.4" rx="0.3">` +
          `<title>${esc(r.nom)}</title></rect></g>`
      );
    }
    const circuits = opts.getCircuits?.() || { segments: [], pastilles: [] };
    for (const seg of circuits.segments) {
      const a = to(seg.x1, seg.z1);
      const b = to(seg.x2, seg.z2);
      parts.push(
        `<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" stroke="${seg.hex}" stroke-width="0.9" opacity="0.95" stroke-linecap="round" pointer-events="none"/>`
      );
    }
    for (const pastille of circuits.pastilles) {
      const p = to(pastille.x, pastille.z);
      parts.push(
        `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="1.0" fill="${pastille.hex}" stroke="#14110e" stroke-width="0.25" pointer-events="none"/>`
      );
    }
    const pose = opts.getPose?.();
    if (pose) {
      const c = to(pose.x, pose.z);
      parts.push(
        `<circle id="visiteMinimapCamera" cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="2.0" fill="#fff" stroke="#14110e" stroke-width="0.8" pointer-events="none"/>`
      );
    }
    minimapSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    minimapSvg.innerHTML = parts.join('');
    if (minimapNb) {
      const n = rooms.filter((r) => !r.estCouloir).length;
      minimapNb.textContent = `${n} salles`;
    }
  };

  // Clic ou clavier sur le plan : on entre dans la salle choisie (v95).
  minimapSvg?.addEventListener('click', (event) => {
    const target = event.target as Element | null;
    const rect = target?.closest?.('[data-room]');
    const id = rect?.getAttribute('data-room');
    if (!id) return;
    const room = opts.getRooms().find((r) => r.id === id);
    if (room) gotoRoom(room);
  });
  minimapSvg?.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const target = event.target as Element | null;
    const rect = target?.closest?.('[data-room]');
    const id = rect?.getAttribute('data-room');
    if (!id) return;
    event.preventDefault();
    const room = opts.getRooms().find((r) => r.id === id);
    if (room) gotoRoom(room);
  });

  const setCameraPose = (x: number, z: number, _yaw: number) => {
    if (!projectMinimap || !minimapSvg) return;
    const p = projectMinimap(x, z);
    const marker = minimapSvg.querySelector('#visiteMinimapCamera') as SVGCircleElement | null;
    if (!marker) return;
    marker.setAttribute('cx', p.x.toFixed(1));
    marker.setAttribute('cy', p.y.toFixed(1));
  };

  const setRooms = (rooms: Room[], currentId: string) => {
    if (sallesEl) sallesEl.replaceChildren();
    majSalleCourante(currentId);
    paintMinimap(rooms, currentId);
    if (sallesOpen) peindreListeSalles(currentId, sallesRecherche?.value || '');
    // Lien direct pour le propriétaire : ?conservateur=1 ouvre l'inventaire.
    if (!consOpen && new URLSearchParams(window.location.search).get('conservateur') === '1') {
      basculerConservateur(true);
    }
  };

  const setCurrentRoom = (roomId: string) => {
    majSalleCourante(roomId);
    paintMinimap(opts.getRooms(), roomId);
    if (sallesOpen) peindreListeSalles(roomId, sallesRecherche?.value || '');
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
    const salles = sallesTriees();
    if (!salles.length) return;
    fermerMenus();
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
    statut('Vue d’ensemble de la salle', 1600);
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
    fermerMenus();
  });

  parcoursSel?.addEventListener('change', () => {
    parcours = parcoursSel.value || 'complet';
    const rooms = opts.getRooms();
    setRooms(rooms, opts.getRoomId());
    if (sallesOpen) peindreListeSalles(opts.getRoomId(), sallesRecherche?.value || '');
    const first = sallesTriees()[0];
    if (first) gotoRoom(first);
  });

  applyOptics();
  opts.setDayMode(true);
  syncDayButton();

  const fermerPanneaux = () => {
    fermerMenus();
    fermerSalles(false);
    if (consOpen) basculerConservateur(false);
    if (onboarding) onboarding.hidden = true;
  };

  return {
    setRooms,
    setCurrentRoom,
    setCameraPose,
    fermerPanneaux,
    dispose: () => {
      stopGuide();
      if (statutTimer) clearTimeout(statutTimer);
      try { window.speechSynthesis?.cancel(); } catch {}
    }
  };
}

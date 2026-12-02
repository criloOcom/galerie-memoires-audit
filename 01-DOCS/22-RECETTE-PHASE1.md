# Recette Phase 1 — corrections logicielles sans écriture Sheet

> **État antérieur** à la révision `332b658` ; voir [`23-RAPPORT-FINAL.md`](23-RAPPORT-FINAL.md).

**Date :** 2026-12-02 19 h 15 Europe/Paris.
**Révision bêta :** `66026a8` (page « Application du 02/12/2026 18:50 »).
**URL :** https://beta.galeriememoires.fr/fr/visite/
**Règle :** aucune écriture dans Google Sheets, aucune suppression, aucune fusion de branche d’IDs. Sécurité, Cloudflare Access, JWT, concurrence hors cycle.

---

## 1. Phase 0 — contrôle live du classeur (lecture seule)

Relevé complet : [`07-CONTROLE-LIVE-20261202/RELEVE.md`](../07-CONTROLE-LIVE-20261202/RELEVE.md), réponses brutes dans `07-CONTROLE-LIVE-20261202/raw/`.

| Contrôle | Résultat |
| --- | --- |
| Bibliothèque gid `291641404`, lignes 1–8 | **PASS** — restaurées, ligne 1 avec sa formule `LET`/`HYPERLINK` intacte |
| Lignes 1592–1596 | **PASS** — absentes, `rowCount = 1591` |
| Mur gid `1796732043` : 23 colonnes, S:W = `BET1W…BET1E`, X:AB supprimées, ligne 2 unique, marqueurs ligne 6 | **PASS** |
| Accrochage gid `1855342408` : 13 colonnes, L:M = `BET1X`/`BET1Y` | **PASS** |
| Formules `-Fx-` lues en FORMULA sur bibliothèque, Œuvre, Qui, Où, Collection, IDs | **PASS** — toutes présentes |
| Doublons ligne 2 | **PASS** sur les onglets structurants ; 2 doublons historiques tolérés (Œuvre `x33c8TPp`, Qui `9Xe94Tbk`) |
| Snapshot bêta | **PASS après correction** — `classeur` sur les 4 bâtiments, 168/622/55/817 sur BAT-001 |
| IDs `MuRbW001…` | absents de la bibliothèque → branche `fix/ids-mur-bibliotheque` **non fusionnée** (incompatible avec le schéma vivant) |

**Défaut trouvé en Phase 0 et corrigé :** PR #137 — la ligne modèle `{{ID_Mur}}` faisait basculer les 4 bâtiments en snapshot figé. Après correction, `x-visite-snapshot: classeur` partout.

---

## 2. Phase 1 — corrections livrées (PR #138, #139, #140)

| # | Correction | Preuve technique | Preuve visuelle | Test |
| --- | --- | --- | --- | --- |
| 1 | Double-clic = marche fluide + marqueur doré (1–1,6 s), tapis = sol derrière | `main.ts walkToFloor` + `goToPose` 380–760 ms ; `data-walk` sur la scène pendant la marche | `ux-p1-marche.png` ; événement `walk:"1"` observé puis cleared | `freebuff-liens-gestes.test.cjs` : 4 tests dont « tapis sans type sol trouve le sol » |
| 2 | Plan avec circuits + position caméra | `hud.ts paintMinimap` : 95 lignes, 7 pastilles, `#visiteMinimapCamera` rafraîchi à 4 Hz | `ux-p1-desktop-plan.png`, `ux-p1-mobile-plan.png` | mesuré en CDP : `{camera:true, lines:95, pastilles:7}` |
| 3 | Cartel : fiche directe sans passer par « Voir le catalogue » | `main.ts chargerSlugs()` préchargé au boot ; lien résolu avant affichage | `ux-p1-*-cartel.png` : lien « Voir la fiche complète » + href direct | test `focusWork` : titre, artiste, meta, lien `/fr/oeuvres/hamilton-james-…/` |
| 4 | Chevauchement refusé côté serveur | `salles-store.mjs` : test AABB sur le même mur, 409 + `overlap:true` + message humain ; 0 écriture | message UI « chevauche « … » sur le même mur » | `salles-sheets-write.test.mjs` : 16 tests dont le chevauchement |
| 5 | Îlots à gradins | `volumes.ts SOCLE_ILOT` + `architecture.ts` double marche + collisions ; 6 volumes BAT-002 | — | `volumes-3d.test.mjs` : 22 tests dont l’îlot |
| 6 | Vérification admin en lecture fraîche | `api-worker.ts ?fresh=1` : contourne caches Worker + HTTP, `no-store`, relit le classeur | — | vérifié en live : `fresh=1` → `no-store` + `classeur` ; normal → `max-age=60` |
| 7 | Snapshot vivant rétabli | PR #137, voir §1 | en-tête `x-visite-snapshot: classeur` | `visite-live.test.mjs` : 18 tests dont la ligne modèle |

## 3. Matrice navigateur finale (révision `66026a8`)

| Vueport | Résultat | Preuve |
| --- | --- | --- |
| Desktop 1280 × 800 | onboarding, scène, plan circuits+caméra, 42 salles sans débordement, réglages, cartel fiche directe | `ux-p1-desktop-*.png` |
| Mobile 390 × 844 | `scrollWidth = 390`, 42 salles sans barre horizontale, cartel pleine largeur, boutons 44 px | `ux-p1-mobile-*.png` |
| `prefers-reduced-motion` | média query respectée, transitions à 1 µs | testé en émulation CDP |
| Clavier | Échap ferme les panneaux, flèches sur la liste, plan focusable | recette lots A–C + PR #138 |

## 4. Tests et build

- `bun test` (8 fichiers) : **72 pass, 0 fail**.
- `node --test` parité : **5 pass, 0 fail**.
- `bun run build` : **1 543 pages**.
- CI privée PR #137 à #140 : « Tests, construction et propreté » + « Parité décor » **pass**.

## 5. Limites honnêtes

- Pas de téléphone physique : 390 × 844 et 1280 × 800 émulés.
- Administration réelle toujours derrière Cloudflare Access : testée sur fixture, pas sur les données du propriétaire.
- La marche fluide est prouvée par `data-walk` + positions échantillonnées ; la durée perçue n’est pas mesurée par un humain.
- Cloisons autoportantes (`cloison`) toujours non portées.
- Textures de mur J/K : colonne vide en live, donc non branchable aujourd’hui.
- Sécurité, Cloudflare Access, JWT, concurrence : hors cycle, suivis séparément.

## 6. Conclusion

La Phase 1 est livrée, testée et déployée en bêta `66026a8`. Le classeur est prouvé restauré par lecture live. Le musée sert ses données vivantes. Les seules décisions qui restent en suspens sont hors code : aucune.

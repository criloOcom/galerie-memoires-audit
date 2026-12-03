# Rapport final consolidé — Galerie Mémoires

**Date :** 2026-12-02 20 h 30 Europe/Paris.
**Révision bêta livrée :** `7cba5da` (« Application du 02/12/2026 23:11 »), https://beta.galeriememoires.fr.
**Archive publique :** ce dépôt, `main` à jour.
**Règle tenue sur tout le cycle :** aucune écriture dans Google Sheets, aucune suppression, aucune fusion de branche d’IDs. Le contrôle du 2 décembre prouve l’état restauré **actuel** ; il ne prétend pas qu’une restauration a été faite pendant ce cycle.

---

## Bloc 1 — Remis par rapport à la v95 (musée)

| Fonction v95 | État dans la bêta `7cba5da` | Preuve |
| --- | --- | --- |
| Circuits, rubans, pastilles | Remis | `circuits.ts`, 95 segments, 7 pastilles |
| Tracé circuits + position caméra sur le plan | Remis | `hud.ts` `paintMinimap`, captures `ux-p1-*-plan.png` |
| 817 volumes placés (vitrines, socles, consoles, masques muraux) | Remis | `volumes.ts`, tests 29 pass |
| Îlots à gradins | Remis | `SOCLE_ILOT`, PR #138 |
| **Cloisons autoportantes** | **Remis, fidèle v95, visibles aussi depuis les salles voisines** | PR #142 + #143 + #144, révision `7cba5da` : règle `estSalleVolume` portée dans les 4 bâtiments — **28 salles éligibles** (18+4+2+4), chacune testée individuellement (test automatisé parcourant les données réelles). Cloisons des salles visibles à 1–2 sauts construites sans charger leurs volumes/œuvres (PR #144) ; anti-doublon à l’entrée testé ; seule la salle courante a une collision. **Salles observées en direct** : SAL-025, ROT-004, V3P-005, V4P-006 (`cloison-autoportante: 1`), + vue depuis ROT-002/hall ROT-001 (`ux-cloison-live-voisine-rot002.png`). Masques `cloison` : **0 en live**. Captures `ux-cloison-FIXTURE-*` = fixture étiquetée |
| Cadres de porte, plinthes, banquettes | Remis (banquettes : écart cosmétique documenté) | `walls.ts`, `architecture.ts` |
| Occlusion par portails | Remis en équivalent maillage | `setRoomsVisible` 2 sauts |
| Cadres d’œuvres + recadrage 4 coins | Remis | 6 matières, `warpOntoCanvas` |
| Double-clic au sol avec marche fluide + marqueur | Remis | `main.ts` `walkToFloor`, PR #138/#140, `data-walk` prouvé |
| Cartel enrichi, fiche directe | Remis | `chargerSlugs` préchargé, PR #138 |
| HUD 3 niveaux, recherche salles, clavier | Remis, dépasse la v95 | `hud.ts`, recette lots A–C |
| Données classeur → visite (vivant) | Remis et prouvé | `x-visite-snapshot: classeur` sur BAT-001…004 |
| Chevauchement refusé | Ajout bêta | 409 + test, PR #138 |

**Verdict v95 : tout est remis ou documenté comme choix, sauf les cloisons qui sont codées mais inactives faute de données (0 en live).**

## Bloc 2 — Corrigé et déployé dans ce cycle

| PR | Sujet | Vérification |
| --- | --- | --- |
| #137 | Snapshot vivant rétabli (ligne modèle `{{ID_Mur}}` ignorée) | `classeur` sur les 4 bâtiments en live |
| #138 | Marche fluide, plan vivant, cartel direct, chevauchement, îlots, `fresh=1` | 72 tests, captures `ux-p1-*` |
| #139 | Lisibilité marqueur/plan | capture |
| #140 | Marqueur traçable `data-walk` | événement observé puis effacé |
| #141 | Cloisons autoportantes v95 (chemin données) | 79 tests Bun, preuve fixture + collision |
| #142 | Fidélité v95 : cloison inconditionnelle par salle éligible + collisions retirées au déchargement de salle | 55 tests Bun (incl. `cloisons-v95.test.mjs`), preuve live SAL-025 stable en aller-retour |
| #143 | Couverture réelle des 28 salles : cloisons + volumes dans BAT-002/003/004 (generic-bat) + correction signature buildRoomWalls | 60 tests Bun (headless réel sur les 4 bâtiments), preuves live captures `ux-cloison-live-rot004*.png` |
| #144 | Cloisons v95 visibles à travers les portes depuis les salles voisines, sans charger leurs volumes | 62 tests Bun (28 salles testées une à une + anti-doublon entrée/sortie + visibilité voisine + collisions), preuve live depuis ROT-002 et hall ROT-001 |

CI : « Tests, construction et propreté » + « Parité décor » **pass** sur chaque PR. Build **1 543 pages**. Tests finaux : **62 tests Bun sur 8 fichiers + 5 Node, 0 échec**.

## Bloc 3 — Vérifié sur les données live (lecture seule, 2026-12-02 17 h 08–17 h 13 UTC)

Relevé complet et réponses brutes horodatées : [`07-CONTROLE-LIVE-20261202/RELEVE.md`](../07-CONTROLE-LIVE-20261202/RELEVE.md).

• Bibliothèque gid `291641404` : lignes 1–8 conformes ; **ligne 1 avec formule `LET`/`HYPERLINK` intacte** ; `rowCount = 1591` (lignes 1592–1596 absentes) ; 17 clés uniques en ligne 2 ; 3 colonnes `-Fx-` avec ARRAYFORMULA.
• Classeur principal : Mur gid `1796732043` = **23 colonnes** (X:AB supprimées), S:W = `BET1W…BET1E`, ligne 2 unique, marqueurs ligne 6 ; Accrochage gid `1855342408` = L:M `BET1X`/`BET1Y` ; statuts 288/748/89 actifs.
• Onglets Œuvre et Qui : **2 doublons historiques conservés et tolérés** (`x33c8TPp`, `9Xe94Tbk`), mapColumns historique ; jamais utilisés pour l’écriture.
• Formules `-Fx-` lues intactes sur bibliothèque, Œuvre, Qui, Où, Collection, IDs.
• Snapshot bêta : BAT-001 = 168 murs / 622 accrochages / 55 jonctions / 817 volumes / 232 `yBaseCm`, source `classeur`.
• Comptage live des volumes `cloison` : **0**.
• Branche `fix/ids-mur-bibliotheque` : **non fusionnée**, incompatible avec le schéma vivant. Décision actée : les clés `BET1W…BET1E` actuelles suffisent ; le sujet `MuRbW001…E001` est clos côté bêta. Toute écriture future dans la bibliothèque exigerait un GO écrit explicite + sauvegarde complète préalable, jamais d’append sur A1.

## Précision de preuve — cloisons

- **28 salles éligibles couvertes par tests automatisés** : le test parcourt les données réelles des 4 bâtiments et construit chaque cloison via le vrai gestionnaire (`cloisons-v95.test.mjs`).
- **Salles effectivement observées en direct sur la bêta `7cba5da`** : SAL-025, ROT-004, V3P-005, V4P-006 (`cloison-autoportante: 1` chacun), plus visibilité depuis ROT-002 et le hall ROT-001 vers les salles voisines (`ux-cloison-live-voisine-rot002.png`, `ux-cloison-live-depuis-hall.png`).
- **Captures fixture** (`ux-cloison-FIXTURE-*`) : données simulées, étiquetées comme telles, car le compteur live de masques `cloison` est à 0.

## Décision actée — sémantique cloison

**Choix retenu : fidélité v95.** La cloison architecturale est construite dans chaque salle répondant à la règle `estSalleVolume` (catégorie Art Africain / Sculptures Contemporaines, ou ethnies renseigné, ou id SAL-025…SAL-041), **indépendamment des volumes présents** — 28 salles au total. Seuls les masques fixés sur la cloison restent pilotés par les données (`mode: cloison`, **0 en live** à ce jour). Les collisions dynamiques (cloison, vitrines, îlots) sont désormais retirées au déchargement de la salle : aucun fantôme, aucun doublon en allers-retours.

## Bloc 4 — Volontairement hors périmètre

• **Sécurité, Cloudflare Access, JWT, concurrence** : cycle séparé, non rouvert.
• **Textures de mur J/K** : colonne vide en live (293 vides) ; rien à brancher tant qu’aucune valeur n’apparaît.
• **Rail + mini-spots vs caissons** : choix esthétique documenté, pas un bug.
• **Banquettes du hall** (position, ton) : cosmétique P3, documenté.
• **Téléphone physique** : non testé — formats 390×844 et 1280×800 émulés uniquement. Ce contrôle reste à faire sur un appareil réel.
• **Édition de production** : reste suspendue jusqu’à la validation du cycle sécurité.

## Liens

• Relevé live : `07-CONTROLE-LIVE-20261202/RELEVE.md`
• Écart v95 actualisé : `01-DOCS/21-GAP-V95-BETA-ACTUALISE.md`
• Recette Phase 1 : `01-DOCS/22-RECETTE-PHASE1.md`
• Recette lots A/B/C : `01-DOCS/20-RECETTE-UX-FINALE.md`
• Captures : `04-CAPTURES/ux-p1-*.png`, `ux-cloison-*.png`, `ux-final-*.png`
• CI : `05-HISTORIQUE/CI-PREUVE.md`

Voir aussi : [`24-BAT-005-PAVILLON-DECENNIES.md`](24-BAT-005-PAVILLON-DECENNIES.md) (bâtiment chronologique, révision `c09ce66`).

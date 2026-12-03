# Preuve CI — dépôt privé de production

Le dépôt public d’audit est un **snapshot de relecture**, pas un environnement exécutable : il ne contient pas toutes les données runtime, les médias ni la configuration de déploiement.

Le workflow public a été retiré pour ne pas laisser croire qu’il valide ce snapshot. Les exécutions réelles ont lieu dans le dépôt privé `criloOcom/galerie-memoires`.

## Cycle UX final

| PR | Vérification | Résultat |
| --- | --- | --- |
| #126 | Tests, construction et propreté | pass |
| #126 | Parité décor pré-prod → site natif | pass |
| #127 | Tests, construction et propreté | pass |
| #127 | Parité décor pré-prod → site natif | pass |
| #128 | Tests, construction et propreté | pass |
| #128 | Parité décor pré-prod → site natif | pass |
| #129 | Tests, construction et propreté | pass |
| #129 | Parité décor pré-prod → site natif | pass |
| #130 | Tests, construction et propreté | pass |
| #130 | Parité décor pré-prod → site natif | pass |
| #131 | Tests, construction et propreté | pass |
| #131 | Parité décor pré-prod → site natif | pass |
| #132 | Tests, construction et propreté | pass |
| #132 | Parité décor pré-prod → site natif | pass |
| #133 | Tests, construction et propreté | pass |
| #133 | Parité décor pré-prod → site natif | pass |
| #134 | Tests, construction et propreté | pass |
| #134 | Parité décor pré-prod → site natif | pass |
| #135 | Tests, construction et propreté | pass |
| #135 | Parité décor pré-prod → site natif | pass |
| #136 | Tests, construction et propreté | pass |
| #136 | Parité décor pré-prod → site natif | pass |

## Résultat local final

- `npm test` : 47 tests Bun + 5 tests Node, 0 échec.
- `bun run build` : 1 543 pages.
- Révision bêta déployée : `332b658`.
- Captures finales : `04-CAPTURES/ux-final-*.png`.
- Aucune écriture dans Google Sheets.

La commande Bun de la CI inclut visite-live, salles-sheets-write, sheet-layout, recadrage, LQIP, cache d’œuvres et le test du cartel/lien direct.

## Clôture du mandat

Le mandat `[UX][MANDAT AUTONOME] Finaliser les lots A, B et C` a été clos le 2026-12-02 après la recette finale, avec le commentaire de preuve dans le dépôt privé. Les lots A, B et C sont livrés, testés et déployés en bêta.

## Phase 0 + Phase 1 (02/12 17 h – 19 h)

| PR | Vérification | Résultat |
| --- | --- | --- |
| #137 | snapshot vivant rétabli (ligne modèle `{{ID_Mur}}` ignorée) | pass |
| #138 | marche fluide, plan vivant, cartel direct, chevauchement, îlots, `fresh=1` | pass |
| #139 | marqueur et plan plus lisibles | pass |
| #140 | marqueur traçable (`data-walk`) | pass |

Résultats locaux : 72 tests Bun + 5 Node, 0 échec ; build 1 543 pages ; bêta `66026a8`.
Contrôle live du classeur en lecture seule : `07-CONTROLE-LIVE-20261202/RELEVE.md` (aucune écriture).

## Cloisons autoportantes (PR #141, révision 332b658)

| PR | Vérification | Résultat |
| --- | --- | --- |
| #141 | Tests, construction et propreté | pass |
| #141 | Parité décor pré-prod → site natif | pass |

Tests finaux : 79 Bun + 5 Node, 0 échec ; build 1 543 pages ; bêta `332b658` (« Application du 02/12/2026 20:23 »). Comptage live des volumes `mode: cloison` : 0 (lecture seule, archivé dans 07-CONTROLE-LIVE-20261202/raw). Rapport final : 01-DOCS/23-RAPPORT-FINAL.md.

## Fidélité v95 des cloisons (PR #142, révision 5747a94)

| PR | Vérification | Résultat |
| --- | --- | --- |
| #142 | Tests, construction et propreté | pass |
| #142 | Parité décor pré-prod → site natif | pass |

Tests : 55 Bun (8 fichiers, dont `cloisons-v95.test.mjs`) + 5 Node, 0 échec ; build 1 543 pages ; bêta `5747a94`. 28 salles éligibles cloison (18+4+2+4). Preuve live SAL-025 : `cloison-autoportante: 1`, stable en aller-retour. Mock VPS nettoyé : ports 8899/8765 libérés, aucune trace dans /tmp.

## Couverture des 4 bâtiments (PR #143, révision c23cb34)

Tests : 60 Bun (8 fichiers, dont tests headless réels de buildGenericBatWorld sur BAT-002/003/004) + 5 Node, 0 échec ; build 1 543 pages ; bêta `c23cb34` (« Application du 02/12/2026 22:42 »). Preuves live : `cloison-autoportante: 1` en SAL-025, ROT-004, V3P-005, V4P-006 ; stable en aller-retour ; `x-visite-snapshot: classeur` sur les 4 bâtiments.

## Visibilité v95 des cloisons depuis les salles voisines (PR #144, révision 7cba5da)

| PR | Vérification | Résultat |
| --- | --- | --- |
| #144 | Tests, construction et propreté | pass |
| #144 | Parité décor pré-prod → site natif | pass |

Tests : 62 Bun (8 fichiers) + 5 Node, 0 échec ; build 1 543 pages ; bêta `7cba5da` (« Application du 02/12/2026 23:11 »). 28 salles éligibles testées une à une ; visibilité voisine prouvée en live (4 cloisons visibles depuis le hall ROT-001, 2 depuis ROT-002, 0 volume chargé pour les voisines). `x-visite-snapshot: classeur` sur les 4 bâtiments.

## BAT-005 Pavillon des Décennies (PR #145–#148, révision 0b0d740)

| PR | Vérification | Résultat |
| --- | --- | --- |
| #145, #146, #147, #148 | Tests, construction et propreté | pass |
| #145, #146, #147, #148 | Parité décor pré-prod → site natif | pass |

Tests : 67 Bun (8 fichiers) + 5 Node, 0 échec ; build 1 543 pages ; bêta `0b0d740` (« Application du 03/12/2026 00:27 »). BAT-005 : 15 salles, 431 accrochages, 0 chevauchement (test snapshot). BAT-001…004 restent `classeur`. Doc : 01-DOCS/24-BAT-005-PAVILLON-DECENNIES.md.

## BAT-005 couverture totale + droits (PR #149, révision c09ce66)

Tests : 69 Bun (8 fichiers) + 5 Node, 0 échec ; build 1 543 pages ; bêta `c09ce66` (« Application du 03/12/2026 10:24 »). 565/565 œuvres accrochables accrochées, 0 chevauchement, 0 hors mur, 0 manquante. Registre droits servi (HTTP 200). BAT-001…004 `classeur`, BAT-005 `fige` explicite.

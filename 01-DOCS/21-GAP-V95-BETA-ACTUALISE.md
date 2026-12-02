# Écart v95 → bêta — état à la révision `c23cb34` (2026-12-02 19 h)

Ce document remplace `GAP-V95-BETA.md`, qui décrivait la révision `edba0e2` du 01/12. Ne pas recopier l’ancien fichier.

**Source v95 :** `02-PREPROD-V95/Code.gs`, `Visite3D.html`.
**Source bêta :** `03-CODE-BETA/site/`, déployée sur https://beta.galeriememoires.fr, révision `c23cb34`.
**Preuve live :** `07-CONTROLE-LIVE-20261202/RELEVE.md`.

## Verdict : avons-nous tout remis du musée v95 ?

**Partiellement.** Les éléments structurants sont remis ; il reste une famille de déplacement, deux familles de présentation du plan, et trois familles de contenu de salle.

## Tableau d’écart

| Fonction | v95 (preuve) | Bêta `66026a8` (preuve) | État | Effort restant | Priorité |
| --- | --- | --- | --- | --- | --- |
| Circuits, rubans, pastilles | `construireMarquageSolParcours` l. 2294, `waypointsTransit` l. 2389 | `circuits.ts` ROUTES, `waypointsPiece`, 95 segments, 7 pastilles tracés en 3D | **Remis** | 0 | — |
| Tracé des circuits + position caméra sur le plan | `rendreMinimap` l. 3713 | `hud.ts paintMinimap` : 95 lignes, 7 pastilles, point caméra blanc (`#visiteMinimapCamera`), rafraîchi à 4 Hz | **Remis** (PR #138) | 0 | — |
| Banquettes | `construireBanquetteSalle` l. 2856 | géométrie identique dans `architecture.ts` | **Partiel** (cosmétique : hall à ±2,35 m, cuir cognac unique) | 15 min | P3 |
| Cadres de porte | `ajouterEmbrasure` l. 1801 | tunnel unique `walls.ts` | **Remis** (structure meilleure) | 0 | — |
| Plinthes | plan 0,14 m décalé 4 mm | boîte 18 mm, arrêt à 20 mm de la baie | **Remis** | 0 | — |
| 817 volumes placés | `construireVolumesSalle` l. 2656 | `volumes.ts` + `architecture.ts buildVolumesSalle` : 817 placements BAT-001, vitrines, socles, tablettes de masques avec `yBaseCm` | **Remis** | 0 | — |
| Îlots à gradins | `construireIlotsPodiumSalle` l. 2594 | `volumes.ts` SOCLE_ILOT + `architecture.ts` double marche, 6 volumes BAT-002 | **Remis** (PR #138) | 0 | — |
| Cloisons autoportantes | `construireCloisonsSalle` l. 2552 + `estSalleVolume` l. 81 : cloison dans **chaque salle de volumes**, inconditionnellement | Règle v95 portée fidèlement (PR #142, révision `c23cb34`) : **28 salles éligibles** (BAT-001: 18, BAT-002: 4, BAT-003: 2, BAT-004: 4), chacune reçoit sa cloison 3,20×2,48×0,22 m même sans volume — y compris dans les bâtiments génériques (BAT-002/003/004, corrigé en #143 après détection du trou). Masques `cloison` pilotés par les données (**0 en live**). Collisions dynamiques retirées au déchargement de salle. Circuits v95 ne traversent aucune boîte de cloison (test déterministe). Preuves live : `cloison-autoportante: 1` en SAL-025 (BAT-001), ROT-004 (BAT-002), V3P-005 (BAT-003), V4P-006 (BAT-004), stable après aller-retour ROT-001→ROT-004 | **Remis** | 0 | — |
| Éclairage, tone mapping | ACES 1,06 + lightMap 0,62 + rail + mini-spots l. 2128 | Neutral 0,98 + PMREM 0,35 + caissons dans toutes les salles | **Partiel** (choix assumé : musée blanc, caissons uniformes) | 0 | P3 décision |
| Occlusion par portails | clip-path DOM, 1er et 2e saut | `setRoomsVisible` 2 sauts + filtrage chargement | **Remis** en équivalent maillage | 0 | — |
| Cadres d’œuvres, recadrage 4 coins | `recadrage_` l. 881 | 6 matières, `warpOntoCanvas` 512 px | **Remis** | 0 | — |
| Navigation clavier, collisions, portes | `resoudreCollisions` l. 3809 | `navigation.ts` + trackpad | **Remis** | 0 | — |
| Double-clic au sol | `avancerVersPointEcran` l. 3931 + marqueur l. 3889 + marche fluide 0,38–0,76 s | `main.ts walkToFloor` : marqueur doré 1–1,6 s + `goToPose` fluide 380–760 ms ; tapis = sol derrière (testé) | **Remis** (PR #138, #140) | 0 | — |
| Cartel œuvre | `creerTableauCss` l. 1294 | titre, artiste, type, dimensions, visuel, fiche directe (préchargée), retour animé | **Remis** (PR #138) | 0 | — |
| HUD, salles, recherche | barre des 42 salles | HUD 3 niveaux, recherche, précédente/suivante, Échap | **Remis, dépasse la v95** | 0 | — |
| Joystick tactile | `initJoystick` l. 4074 | trackpad pointer capture | **Remis** | 0 | — |
| Visite guidée, guide vocal | absents | présents dans « Découvrir » | **Ajout bêta** | 0 | — |
| Mode conservateur | Code.gs l. 261–507 | inventaire salle en lecture seule | **Équivalent** | 0 | — |
| Textures de mur (Mur J/K) | `pbrMur`, `TEXTURES_MURS` l. 2335 | colonne lue (`MuR1k2L3`) mais **aucune valeur renseignée en live** (293 vides) et non appliquée au rendu | **Non applicable tant que la donnée est vide** ; si des valeurs apparaissent, brancher = 1 h | 1 h | P2 |
| Chevauchement d’œuvres sur un mur | non géré | refus 409 + message humain (`salles-store.mjs`) + test | **Ajout bêta** (PR #138) | 0 | — |
| Données classeur → visite | 11 onglets `valeurs_` | Mur/Accrochage/Jonction/Volume par gid + clés ligne 2 + colonnes bêta | **Remis, et vivant prouvé** (`x-visite-snapshot: classeur`, PR #137) | 0 | — |

## Ce qui reste ouvert, par ordre

2. **Textures de mur J/K** : attendre des valeurs réelles dans le classeur, puis brancher ou documenter (P2).
3. **Rail + mini-spots vs caissons** : décision esthétique à documenter, pas un bug (P3).
4. **Banquettes du hall** : position et ton (P3, 15 min).
5. **Validation appareil réel** : P50/P95, TTFR, mémoire sur téléphone physique (hors ce cycle, aucun achat).

## Note sur le snapshot vivant

Le 02/12 à 17 h 09, les 4 bâtiments répondaient `fige` avec la raison « statuts inconnus dans le classeur ». Cause : la ligne modèle `{{ID_Mur}}` de l’onglet Mur. Corrigé dans la PR #137 (les identifiants commençant par `{{` sont ignorés). À 17 h 17 : `x-visite-snapshot: classeur` sur BAT-001…004, avec `?fresh=1` en `no-store` pour la vérification admin.

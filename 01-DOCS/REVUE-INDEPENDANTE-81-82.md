# Revue indépendante des PR #81 et #82 — Galerie Mémoires

Exécutant : Mistral Vibe · hôte `penguin` · revue contradictoire + test de marche · Mistral (Vibe CLI) · 2026-12-01 19 h 30–20 h 15 Europe/Paris · cible `criloOcom/galerie-memoires` @ `dcc2349` · bêta `https://beta.galeriememoires.fr` (repère « Application du 01/12/2026 18:54 »)

Budget : 0,00 €. Aucun modèle payant. Aucune écriture classeur. Aucun DNS. Aucune modification du dépôt, aucune publication.

## 1. Méthode

1. Lecture des trois documents de passation, puis du dépôt à `origin/main` = `dcc2349` (`git ls-remote`).
2. Revue des diffs `a65f449` (PR #81) et `dcc2349` (PR #82), fichier par fichier.
3. **Reconstruction indépendante de la topologie** depuis `BAT-001.json` + les constantes de production, puis exécution des fonctions pures de production (`calculerGeometrieCircuits`, `validerEtDedupliquerPortes`, `fusionnerOuvertures`) — sans réutiliser le test de l'auteur.
4. Contrôles HTTP anonymes en direct sur la bêta.
5. Build local complet (`npm run build`).
6. Suite de tests complète, comparée au commit d'avant-fusion `d2e8058` (worktree séparé) pour distinguer les échecs préexistants des régressions.
7. Test de marche de 10 minutes sur une instance Chromium **neuve et isolée** (port 9447, profil `/tmp`), jamais l'instance partagée 9333.
8. Test de traversée de 4 minutes suivant la polyligne réelle du circuit Or.
9. Captures de contrôle visuel (port 9448).

## 2. Revue PR #81 — `fix(visite): portes adjacentes, fusion ouvertures, circuits v95 complets et hygiène VRAM`

| # | Contrôle | Verdict | Preuve |
|---|---|---|---|
| 1 | Liens fictifs `COU-NS-3 ↔ SAL-020` et `COU-NS-3 ↔ SAL-018` supprimés | **PASS** | Diff `architecture.ts` : les deux entrées `sideLinks` sont retirées. `estPorteAdjacente` rejette la porte fictive à 12,4 m (test de l'auteur + mon script). |
| 2 | 100 % des portes réellement adjacentes | **PASS** | Reconstruction : 82 portes, **0 rejetée** par `validerEtDedupliquerPortes`. |
| 3 | Chaque paire consécutive de chaque route partage un mur | **PASS** | `paires_sans_mur_commun = []` sur les 5 routes. |
| 4 | Fusion des ouvertures superposées (0 double imposte / seuil / cadre) | **PASS** | `fusionnerOuvertures` appliquée dans `openingsOf` **et** dans `buildRoomWalls`. Un seul `ajouterCadrePorte` par porte (portes dédupliquées par `clePorte`). |
| 5 | Circuits v95 complets (Or, Émeraude 2 branches, Carmin) | **PASS** | 115 segments, 8 pastilles. Ordre v95 préservé : Émeraude sud `012→015→019→018→021→022→023→024→016→017` ; Carmin `001→003` et `005→006→007`. |
| 6 | Aucun repli centre-à-centre | **PASS** | `calculerGeometrieCircuits` lève `Porte manquante` si une porte manque ; aucun repli dans le code. |
| 7 | Aucun segment ne traverse un mur hors ouverture | **PASS** | Balayage à 2 cm des 115 segments : **0 sortie de pièce hors ouverture**. |
| 8 | Trois pastilles de départ séparées | **PASS** | `(-0,55 ; 1,85)`, `(0 ; 1,85)`, `(0,55 ; 1,85)` — 0,55 m d'écart. |
| 9 | Rubans et pastilles hors des banquettes | **PASS** | 0 segment et 0 pastille dans l'empreinte **réelle** (ombre 2,56 × 1,44 m ; assise 1,92 × 0,84 m). |
| 10 | Plaques « SALLE n » hors des baies | **PASS** | 42 salles, **2 plaques chacune**, 0 dans une ouverture. Hall : plaques à x = ±2,25, dans les trumeaux `[-3,1 ; -1,45]` et `[1,45 ; 2,9]`. |
| 11 | Hygiène VRAM (`inFlight`, `disposeAll`) | **PASS (code)** | `inFlight` + génération `gen` + `disposeAll()` appelé au changement de bâtiment et au démontage. Test unitaire avec faux chargeur. |
| 12 | Aucun chevauchement de volumes | **PASS** | 61 salles, **0 chevauchement**. |
| 13 | Fog laisse SAL-042 lisible | **PASS (code)** | `Fog('#d8d2c7', 26, 148)` — 148 m > 106,6 m. |

### Réserves PR #81

- **Ajout structurel** : 54 → **61 salles** (+7 : 4 tronçons EO, 3 galeries). Ce n'est pas une simple correction, c'est une extension du bâtiment. Documenté dans la passation, mais à assumer explicitement.
- **Le test de l'auteur est plus faible que son intitulé** : il teste l'empreinte de banquette sur `±1,15 × ±0,60 m` alors que l'ombre réelle fait `±1,28 × ±0,72 m`. Mon contrôle avec les vraies dimensions passe quand même (0 impact), mais le test seul ne l'aurait pas prouvé.
- **Le test reconstruit sa propre topologie** (copie des constantes `SLOTS`/`X`/`Z`) au lieu d'appeler `buildBat001World`. Une divergence entre la copie et la production ne serait pas détectée. Vérifié ici : les constantes sont identiques.

## 3. Revue PR #82 — `fix(collections,admin): unifier typologies (ty) et résoudre les onglets Sheets par gid (R4)`

| # | Contrôle | Verdict | Preuve |
|---|---|---|---|
| 1 | Collections unifiées sur `ty` | **PASS** | 39 catégories, **0 divergence** entre la page et `catalogue-oeuvres.json`, somme = 1 101. |
| 2 | `Statue · 332` | **PASS** | Page live et JSON : 332. |
| 3 | Plus de `Statue Fétiche` ni `Pipe` | **PASS** | 0 occurrence dans la page ; 0 entrée `ty` correspondante. |
| 4 | Filtre `?type=` cohérent avec les cartes | **PASS** | `catalogue-filtres.js` filtre sur `work.ty` — même champ que le comptage. |
| 5 | R4 : plus aucun nom d'onglet en dur dans une plage A1 | **PASS** | `grep` : 0 occurrence dans `api-worker.ts`. `SHEET_GIDS` + `rangeIn` + `titleForGid`. |
| 6 | Renommage d'onglet résolu par gid | **PASS** | Test unitaire : `Œuvre → 🖼️`, `Image → 📷` donnent `'🖼️'!A1`, `'📷'!A:H`. |
| 7 | Endpoint `sync-status` en lecture seule | **PASS (code) / UNKNOWN (runtime)** | Présent, `GET`/`HEAD` seulement, `write: false`. Anonyme → **302** (Cloudflare Access intercepte avant le Worker) : non testable sans session propriétaire. |
| 8 | `docs/PROJECT-STATUS.md` à jour | **PASS avec erreur** | Réécrit et cohérent, **sauf** « 1 543 pages » alors que le build en produit **1 541**. |

### Réserves PR #82

- Résidu cosmétique : `'Œuvre!A1'` en **repli d'affichage** dans `parametres/index.astro:415`. Pas une plage d'API, mais un nom d'onglet subsiste dans l'interface.
- `IMAGE_SHEET = 'Image'` reste défini dans `image-sheet-store.mjs` : utilisé comme libellé de journal, jamais comme plage A1. Conforme à R4 sur le fond.

## 4. Contrôles transverses

| Contrôle | Verdict | Preuve |
|---|---|---|
| Révision `main` | **PASS** | `git ls-remote` → `dcc234990b36431bd61cd40906a2959d3a2e8ba6`. |
| PR #81 et #82 fusionnées | **PASS** | `gh pr view` : `MERGED`, `a65f449` et `dcc2349`. |
| Build complet | **PASS** | `npm run build` : **1 541 pages**, code retour 0. |
| `visiteCartel` et taille visite | **PASS** | 10 048 octets, 1 occurrence. |
| CSP | **PASS** | `default-src 'self'`, 0 source Blogger. |
| HSTS | **PASS** | `max-age=31536000`. |
| `noindex` | **PASS** | `x-robots-tag: noindex, nofollow` sur 8 pages testées. |
| `/admin/` et `/admin/data/` anonymes | **PASS** | 302. |
| `/admin-data/` | **PASS** | 404. |
| Pages publiques | **PASS** | `/`, `/fr/`, `/fr/visite/`, `/fr/collections/`, `/fr/oeuvres/`, `/fr/artistes/`, `/fr/cultures/`, `/fr/pays/`, `/sitemap.xml` → 200. |
| 0 URL Blogger dans les dérivés | **PASS** | 0 fichier de `dist/` en contient. |
| Tests ajoutés | **PASS** | 10 tests passent sous Bun 1.4.2. |
| Aucune régression de test | **PASS** | `d2e8058` : 65 pass / 16 fail. `dcc2349` : 75 pass / 16 fail. **+10 pass, 0 nouveau échec.** |
| Tests exécutés par la CI | **FAIL** | La CI ne lance que `parite-decor.test.mjs` sous Node 20. Les deux nouveaux fichiers importent `bun:test` et des `.ts` : `node --test` échoue (`ERR_MODULE_NOT_FOUND`, `ERR_UNSUPPORTED_ESM_URL_SCHEME`). Aucune protection automatique. |
| Revue humaine des PR | **FAIL** | `gh pr view 81/82 --json reviews` → `[]`. Les deux PR ont été fusionnées **sans aucune revue**. |

## 5. Test de marche de 10 minutes

Instance Chromium neuve, isolée, port 9447, profil `/tmp`. Jamais l'instance partagée 9333.

**Environnement mesuré** : `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)))` — **aucun GPU**. Débit de rendu : **0,79 à 1,16 image/s**. La boucle de rendu plafonne `dt` à 0,05 s : à 0,8 i/s, la marche réelle n'avance que de ~0,07 m/s. C'est la cause exacte des deux échecs précédents (28,5 s et 38,7 s), pas un défaut du produit.

**Méthode** : la physique de production (`integrateWalk`, via `GM_MUSEE.pump`) est avancée du temps réel écoulé, en un seul aller-retour par itération. **Aucune téléportation x/z** : seul le lacet est piloté.

| t (min) | Salle | Distance (m) | Salles | Tas JS (Mo) | RSS (Mo) | Contexte perdu | Erreurs console |
|---:|---|---:|---:|---:|---:|:---:|---:|
| 0 | SAL-001 | 0,0 | 0 | 36,93 | 557,1 | non | 0 |
| 1 | COU-NS-0 | 56,7 | 3 | 29,95 | 375,6 | non | 0 |
| 2 | COU-NS-1 | 95,1 | 3 | 30,86 | 365,7 | non | 0 |
| 3 | COU-NS-2 | 136,4 | 5 | 31,96 | 365,4 | non | 0 |
| 4 | COU-NS-3 | 163,2 | 5 | 32,26 | 281,7 | non | 0 |
| 5 | COU-NS-3 | 186,9 | 5 | 32,81 | 298,1 | non | 0 |
| 6 | COU-NS-2 | 213,6 | 5 | 33,09 | 349,2 | non | 0 |
| 7 | COU-NS-2 | 243,2 | 5 | 34,46 | 326,9 | non | 0 |
| 8 | COU-NS-3 | 269,8 | 5 | 34,41 | 311,4 | non | 0 |
| 9 | COU-NS-3 | 299,3 | 5 | 35,56 | 314,3 | non | 0 |
| 10 | COU-NS-2 | 325,9 | 5 | 36,34 | 321,9 | non | 0 |

**Verdict stabilité : PASS.** 11 relevés, 10 minutes continues, 129 images rendues, **0 perte de contexte WebGL**, **0 erreur console**, tas +17,8 % entre t=2 et t=10 (sous tout seuil de fuite), RSS **en baisse** (365,7 → 321,9 Mo).

**Limite honnête** : la distance inclut les oscillations autour des points de passage (le pas simulé dépasse le seuil d'avance). Les 325,9 m ne sont pas un trajet propre. La couverture de salles (5) est donc faible — d'où le test de traversée ci-dessous.

## 6. Test de traversée du circuit Or (4 minutes)

Points de passage = **polyligne réelle** du circuit Or calculée par la production.

| t (min) | Salle | Distance (m) | Salles distinctes |
|---:|---|---:|---:|
| 0 | SAL-001 | 0,0 | 0 |
| 1 | SAL-008 | 23,9 | 2 |
| 2 | SAL-010 | 39,5 | 4 |
| 3 | SAL-011 | 52,5 | 5 |
| 4 | SAL-002 | 74,1 | 8 |

**Verdict : PASS.** Le circuit Or est parcouru **de bout en bout** par les portes réelles : `SAL-001 → SAL-008 → SAL-009 → SAL-010 → SAL-011 → COU-NS-1 → COU-NS-0 → SAL-002`. 8 salles, 0 erreur console, 0 perte de contexte. C'est la preuve de bout en bout que la revue du 17 h 57 déclarait manquante.

## 7. Défauts prouvés (à corriger, par branche et PR)

1. **Les deux nouveaux fichiers de test ne sont pas exécutés par la CI.** Ils importent `bun:test` et des `.ts` ; la CI est Node 20 et ne lance que `parite-decor.test.mjs`. Preuve : `node --test site/tests/portes-circuits-v95.test.mjs` → `ERR_MODULE_NOT_FOUND` ; `collections-et-r4.test.mjs` → `ERR_UNSUPPORTED_ESM_URL_SCHEME`. Correctif : ajouter Bun à la CI et un job qui lance `bun test`.
2. **`docs/PROJECT-STATUS.md` annonce 1 543 pages, le build en produit 1 541.** Écart de 2.
3. **Repli d'affichage `'Œuvre!A1'`** dans `site/src/pages/admin/parametres/index.astro:415` — nom d'onglet résiduel dans l'interface, sans effet sur les appels.
4. **PR #81 et #82 fusionnées sans aucune revue** (`reviews: []`). Le contrôle contradictoire n'a eu lieu qu'après fusion.
5. **Le build et les tests réécrivent deux fichiers suivis.** `site/package.json:8` lance `split-image-catalog.mjs` avant `astro build`, et `site/tests/medias-admin.test.mjs:41` le relance. Les deux réécrivent `site/public/admin/data/image-catalog-{active,archive}.json` avec un nouvel horodatage `splitAt` (`2026-11-29T23:50:45.990Z` → `2026-12-01T18:47:55.592Z`). Contenu identique, mais **l'arbre n'est jamais propre après un build ou une suite de tests**. Vérifié puis restauré : `git status` vide, `dcc2349`.

## 8. Contrôle visuel — 11 captures

Instance Chromium isolée, port 9448, `1280 × 800` (et `390 × 844` pour le mobile). 12 vues demandées, **11 produites**, 1 échec de capture (`04-hall-plaques-droite`, délai d'écran dépassé — couvert par la vue 02 qui montre les deux plaques). Dossier : `mesures/revue-independante/captures/`.

| Vue | Ce qui est vérifié | Verdict |
|---|---|---|
| `02-hall-trois-ouvertures` | Les **trois ouvertures** du hall sont bien là (gauche, centre, droite), chacune laissant voir une salle. Fronton « Grand Couloir Nord-Sud · Entrée des Ailes » au-dessus de l'ouverture centrale. **Deux plaques « SALLE 1 » symétriques** dans les trumeaux, aucune dans une baie. | **PASS** |
| `03-hall-plaques-gauche` | Plaque « SALLE 1 » nettement dans le trumeau, à droite de l'ouverture gauche. Aucun chevauchement avec le cadre de porte. | **PASS** |
| `05-couloir-face-nord` | Couloir `COU-NS-0` : portes des deux côtés, **aucun double imposte ni double seuil** visible. Ruban Or à gauche, ruban Émeraude au centre, nettement séparés. | **PASS** |
| `06-couloir-fond-sal042` | Couloir `COU-NS-2` : le fond est **lisible**, pas noyé par la brume. Confirme `Fog(26, 148)` en pratique. | **PASS** |
| `07-bifurcation-sal012` | `SAL-012` : le ruban Émeraude contourne la banquette **sans la traverser**. Aucune traversée de meuble. | **PASS** |
| `08-arrivee-or-sal002` | `SAL-002` : ruban Or et ruban Émeraude se rejoignent à la porte **sans se superposer** (décalage vertical de 0,4 mm entre circuits : `or 0,0067` / `émeraude 0,0071` / `carmin 0,0075`). | **PASS** |
| `09-arrivee-emeraude-sal018` | `SAL-018` : le ruban franchit le seuil **sans coupure ni débordement**. | **PASS** |
| `10-arrivee-sal017` | `SAL-017` : le ruban se termine bien par une **pastille** ronde. | **PASS** |
| `11-croisee` | `COU-CROISEE` : aucun ruban — cohérent, aucun circuit ne passe par la croisée. | **PASS** |
| `12-mobile-hall` | `390 × 844` : les **trois rubans de départ** (Or à gauche, Émeraude au centre, Carmin à droite) sont **visuellement séparés**. Barre de navigation repliée, boutons sur deux lignes, **aucun débordement horizontal**. | **PASS** |

**Aucun artefact visuel** dans les 11 vues : pas de scintillement de profondeur, pas de texture manquante, pas de cadre noir, pas de géométrie inversée.

**Observation sans gravité** : les deux plaques d'une même salle sont toujours posées sur le **même mur** (`signage.ts:196`, `room.minZ + 0.04`). Dans le hall, cela donne deux « SALLE 1 » côte à côte de part et d'autre de l'ouverture centrale. C'est le comportement documenté (« nord gauche + nord droite »), pas un défaut — mais visuellement redondant à l'entrée.

## 9. Ce qui reste UNKNOWN

- **Tactile sur téléphone physique** : l'émulation 390 × 844 d'AGY n'est pas un essai réel (GPU, doigts, chaleur).
- **Z-fighting en mouvement sur GPU réel** : non mesurable sur SwiftShader à 0,8 i/s.
- **Endpoint `sync-status` en runtime authentifié** : Cloudflare Access renvoie 302 avant le Worker ; non testable sans session propriétaire (interdiction de toucher aux sessions).
- **Acceptation esthétique** : les 11 captures sont conformes techniquement ; le goût (choix de couleurs, densité d'accrochage) reste au propriétaire.
- **16 tests en échec** dans la suite : **préexistants** (identiques sur `d2e8058`), non attribuables à #81/#82, mais non diagnostiqués ici.
- **Essai propriétaire** : hors de portée d'un agent.

## 10. Conclusion

| Objet | Verdict |
|---|---|
| PR #81 — fond | **PASS** (13 contrôles sur 13) |
| PR #81 — forme | **PASS avec réserves** (extension structurelle +7 salles, test plus faible que son intitulé) |
| PR #82 — fond | **PASS** (8 contrôles sur 8) |
| PR #82 — forme | **PASS avec réserves** (1 erreur de documentation, 1 résidu cosmétique) |
| Stabilité 10 minutes | **PASS** |
| Traversée circuit Or | **PASS** |
| Contrôle visuel (11 vues) | **PASS** |
| Protection automatique (CI) | **FAIL** |
| Revue avant fusion | **FAIL** |

Aucun défaut de fond prouvé dans le rendu du musée. Les deux FAIL sont des défauts de **chaîne de garantie**, pas de produit. Rien n'a été corrigé : la consigne était de rendre un verdict, et les correctifs doivent passer par branche et PR.

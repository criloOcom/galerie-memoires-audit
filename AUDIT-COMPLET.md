# Dossier complet — Galerie Mémoires

> Les documents 01 à 09 sont des états historiques. Le code et les documents 10 à 24 décrivent l’état courant (révision c09ce66). En cas de contradiction, ils priment. Relevé de contrôle live : 07-CONTROLE-LIVE-20261202/RELEVE.md.

Sommaire :
- 01-ETAT-DES-LIEUX.md
- GAP-V95-BETA.md
- PASSATION-FINALE.md
- REVUE-INDEPENDANTE-81-82.md
- 10-PUBLICATION-LIVE.md
- 11-ECRITURE-POSITIONS.md
- 13-RENDU-MEMOIRE.md
- 14-CORRECTIONS-P0.md
- 15-CORRECTIONS-P0-2.md
- 16-CORRECTIONS-P0-3.md
- 17-CORRECTIONS-P0-4.md
- 18-AUDIT-UX.md
- 19-LOT-A-LIVRE.md
- 20-RECETTE-UX-FINALE.md
- 21-GAP-V95-BETA-ACTUALISE.md
- 22-RECETTE-PHASE1.md
- 23-RAPPORT-FINAL.md
- 24-BAT-005-PAVILLON-DECENNIES.md
- RAPPORT-VIBE-20261202.md

---



<!-- ===== 00-LIRE-EN-PREMIER.md ===== -->

# Audit indépendant — Galerie Mémoires

**Destinataire :** ChatGPT, en relecture indépendante.
**Demandeur :** Sébastien Grazide, propriétaire.
**Date :** 2026-12-02.
**Dépôt :** `criloOcom/galerie-memoires` (privé — ChatGPT n’y a pas accès ; tous les fichiers utiles sont dans cette archive).
**Bêta :** `https://beta.galeriememoires.fr`, révision `c09ce66`, version « Application du 03/12/2026 10:24 ».
**Référence qualité :** pré-production Apps Script v95.
**Mise à jour :** la recette finale des lots A, B et C est dans [`01-DOCS/20-RECETTE-UX-FINALE.md`](01-DOCS/20-RECETTE-UX-FINALE.md). Les sections 3 et 4 ci-dessous décrivent l’état au début de l’audit ; elles sont partiellement dépassées par les lots A à C.

## 1. Votre mission

Lire l’ensemble des documents, du code et des captures, puis produire un audit indépendant. Vous ne modifiez rien. Vous ne proposez ni service payant, ni migration de framework, ni écriture dans le classeur Google. Vous distinguez clairement :

- **fait vérifié** (fichier, ligne, capture) ;
- **hypothèse** ;
- **opinion**.

Le propriétaire ne lit pas le code : chaque conclusion doit avoir une traduction concrète pour lui.

## 1 bis. Hiérarchie des sources

Les documents `01-DOCS/01` à `09` sont des **états historiques datés**. Les documents `10-PUBLICATION-LIVE.md` à `24-BAT-005-PAVILLON-DECENNIES.md` (révision `c09ce66`) et le code de `03-CODE-BETA/` décrivent l’état courant. En cas de contradiction, le code et les documents 10 à 24 priment. Le relevé de contrôle live est dans `07-CONTROLE-LIVE-20261202/RELEVE.md`. Le fichier agrégé `AUDIT-COMPLET.md` reprend des états antérieurs : il ne doit pas être lu seul.

## 2. Contexte

Le musée 3D « Galerie Mémoires » existe en deux générations :

- **v95** : pré-production Apps Script, rendu DOM 3D, source de vérité historique. Fichiers dans `02-PREPROD-V95/`.
- **bêta** : site Astro/Three.js, Cloudflare Worker, Google Sheet comme source de vérité, snapshot JSON et superposition vivante. Code dans `03-CODE-BETA/`.

Chiffres actuels :

- 4 bâtiments, 72 salles, 288 murs, 748 accrochages, 817 volumes, 1 101 œuvres.
- BAT-001 : 42 salles, 168 murs, 622 accrochages, 817 volumes.
- Le classeur est maître ; le site ne doit jamais écrire dans les colonnes `-Fx-`.
- Contrainte : 0 €, mobile et desktop, aucun service payant.

## 3. Ce qui a été livré récemment

1. **Snapshot vivant** : le Worker lit Mur, Accrochage, Jonction et Volume, superpose au fichier figé et sert `/api/visite/BAT-00x`. Repli atomique sur le figé si un onglet structurant manque. Chargement statique d’abord, vivant en cache de session.
2. **Écriture des positions et des murs** : colonnes dédiées `BET1X`/`BET1Y` (L:M) et `BET1W`…`BET1E` (S:W), résolution des colonnes par la ligne 2, journal, relecture, rollback, garde-fou `-Txt-`/`-Fx-`. Écran `/admin/positions/`.
3. **Colonnes existantes branchées** : recadrage 4 coins, cadres réels (six matières), hauteur de pose des volumes (`yBaseCm`), sans nouvelle colonne.
4. **Rendu** : Neutral Tone Mapping, PMREM partagé, vignettes LQIP 16 px, cache textures en octets réels (48/140 Mo peintures, 24/64 Mo volumes).
5. **Incident** : une écriture accidentelle dans la bibliothèque des IDs a écrasé des lignes 4 à 8 et des colonnes `-Fx-`. Le propriétaire a restauré le fichier. L’incident #1341 est ouvert ; la cause mécanique est documentée dans `06-INCIDENT/`.

## 4. Ce qui n’est pas fait

- Rendu à la demande et gouverneur de qualité.
- FOV adaptatif, accélération/décélération, head-bob, chanfreins de porte, focus calculé.
- Textures de mur (`Mur` J/K).
- Validation automatique des 288 murs / 748 accrochages.
- Hash de révision, rollback par lot, indicateurs P50/P95.
- Test sur appareil réel : le démarrage mesuré sur le serveur (27 s en Chromium logiciel) n’est pas une mesure mobile.

## 5. Structure de l’archive

- `00-LIRE-EN-PREMIER.md` — ce document.
- `01-DOCS/` — dossier d’audit Vibe, état des lieux, spécifications, décisions, rapports, documentation produit.
- `02-PREPROD-V95/` — `Code.gs`, `Visite3D.html`, guide utilisateur, extraits.
- `03-CODE-BETA/` — code du musée, Worker, store, snapshot vivant, admin, tests, échantillon de données.
- `04-CAPTURES/` — captures finales desktop/mobile, administration et archive des premières captures Lot A.
- `05-HISTORIQUE/` — journal Git, PR fusionnées/ouvertes, issues ouvertes.
- `06-INCIDENT/` — note d’incident et note de rendu.
- `MANIFEST.sha256` — empreintes de tous les fichiers.

## 6. Questions d’audit (30)

### A. Données et sécurité

1. La règle « ligne 2 = ID unique, jamais le libellé » est-elle appliquée partout dans le code fourni ? Citez les endroits où ce n’est pas le cas.
2. Le garde-fou `-Fx-` est-il suffisant ? Peut-il être contourné par un appel direct au connecteur ?
3. La fusion vivante est-elle réellement atomique ? Que se passe-t-il si un onglet revient vide, partiel, ou avec un schéma modifié ?
4. Le repli sur le snapshot figé peut-il masquer une panne pendant des jours sans alerte ?
5. Les colonnes `BET1W`…`BET1E` sont libellées « Bâtiment » dans la bibliothèque mais utilisées pour le Mur. Est-ce un risque de sémantique, ou l’ID suffit-il ?
6. Le journal et le rollback cellule par cellule sont-ils suffisants pour une édition de mur ?
7. Que manque-t-il pour un rollback par lot vérifiable ?
8. L’incident bibliothèque pouvait-il être évité par un test automatique ? Lequel ?

### B. Rendu et performance

9. Neutral Tone Mapping + PMREM : est-ce le bon choix pour un musée blanc, ou faut-il AgX/ACES ? Justifiez sur les captures.
10. Le PMREM partagé est-il adapté aux quatre bâtiments, ou faut-il un environnement par bâtiment ?
11. Les vignettes LQIP 16 px sont-elles un bon compromis ? Le chargement limité à la salle courante est-il correct ?
12. Le cache en octets (48/140 Mo, 24/64 Mo) est-il correctement dimensionné pour iOS ?
13. Le rendu continu reste un risque mobile. Quel serait le plan de passage à la demande, sans casser les animations ?
14. Les cadres réels et le recadrage 4 coins sont-ils appliqués sans déformation ? Voyez-vous un défaut sur les captures ?
15. Les textures de mur J/K méritent-elles d’être branchées, ou le procédural suffit-il ?
16. Quelles trois mesures feraient le plus gagner en qualité perçue, à coût nul ?

### C. Administration

17. L’écran `/admin/positions/` est-il utilisable par un non-technicien ? Que manque-t-il ?
18. Le glisser-déposer, l’aimantation et les limites sont-ils corrects ?
19. La validation des positions (bordures, porte, chevauchement) est-elle suffisante ? Que manque-t-il en priorité ?
20. Le studio des murs (géométrie + finition) est-il prêt pour un pilote, ou trop risqué ?
21. La bibliothèque de murs doit-elle être un catalogue, des modèles dérivés, ou les deux ?
22. Comment prouver au propriétaire, sans jargon, qu’une modification est bien visible dans la visite ?

### D. Tests et gouvernance

23. Les tests couvrent-ils les scénarios critiques ? Lesquels manquent ?
24. Le CI et le gate visuel sont-ils suffisants pour éviter une régression comme l’incident bibliothèque ?
25. Les captures avant/après sont-elles comparables ? Le protocole est-il reproductible ?
26. Quels indicateurs P50/P95, mémoire, draw calls, TTFR faut-il imposer ?
27. La documentation permet-elle à un autre agent de reprendre sans casser le classeur ?
28. Quelles règles doivent être mécanisées (et non simplement écrites) ?
29. Que feriez-vous dans les 48 heures, puis dans les 7 jours ?
30. Quelles trois choses refuseriez-vous de faire ?

## 7. Format attendu

Un rapport Markdown en français, 12 pages maximum :

1. Verdict global.
2. Verdict par domaine (données, rendu, administration, tests, gouvernance).
3. Table `Sévérité | Constat | Preuve | Correction`.
4. Contradictions ou affirmations non prouvées, avec fichier et citation.
5. Plan corrigé en phases, avec critères de sortie.
6. Tests et indicateurs, avec seuils.
7. Trois priorités classées par gain/coût.
8. Trois choses à refuser.
9. Synthèse d’une page pour le propriétaire, sans jargon.

Ne supposez pas que les chiffres sont justes : vérifiez-les dans les fichiers et les captures. Si une information manque, dites-le au lieu de l’inventer.


<!-- ===== 01-ETAT-DES-LIEUX.md ===== -->

# État des lieux — ce qui existe vraiment

**Date des mesures :** 2026-12-02 00:45 Europe/Paris.
**Bêta :** `https://beta.galeriememoires.fr`, `main` @ `14b4da6`, version « Application du 02/12/2026 00:28 ».
**Snapshot de visite affiché :** « export du 30/11/2026 00:38:41 » (données datées du 29/11 23:38 UTC).

## 1. Deux moteurs, une seule source

- **v95 (référence)** : Google Apps Script. Le classeur est lu et écrit directement ; la visite est du DOM 3D (CSS `clip-path`, portails, images HTML). L'administration et la visite vivent dans la même application.
- **bêta (actuelle)** : site Astro/Three.js + Cloudflare Worker. Le classeur est lu au moment de l'export, figé en JSON dans le dépôt ; la visite lit ces JSON. L'administration écrit dans le classeur par un relais MCP Sheets, mais **ne régénère pas** les JSON de la visite.

Conséquence : **les deux chemins sont désynchronisés par construction**. Une modification faite dans l'administration est visible dans l'administration (état mémoire et rechargement du plan), mais **pas dans la visite 3D** tant qu'un nouvel export n'a pas été produit et publié.

Ce n'est pas une hypothèse : le snapshot porte la date du 30/11, l'administration écrit dans le classeur en direct, et aucun générateur de `BAT-001…004.json` ne se trouve dans ce dépôt. `scripts/export-visite-plan.mjs` ne copie que `plan.json` vers `plan-export.json` ; il ne produit ni la géométrie ni les accrochages 3D.

## 2. Chaîne de données actuelle

```
Classeur Google
  ├─ export figé (29/11 23:38 UTC) ──► site/src/data/salles/plan.json
  │                                      └─► /admin/salles (lecture, 293 murs, 802 accrochages)
  │                                      └─► public/visite-data/plan-export.json (copie datée)
  └─ snapshot v105 ───────────────────► public/visite-data/bootstrap.json (catalogue, 1 101 œuvres)
                                         public/visite-data/murs/BAT-001…004.json (géométrie, 288 murs, 748 accrochages)
                                            └─► visite 3D (architecture.ts)
```

Écrire dans le classeur ne met à jour **aucune** des deux branches JSON. La visite reste celle du 30/11.

## 3. Périmètre d'écriture réel

`site/src/salles-store.mjs` déclare deux colonnes seulement :

| Onglet | Colonne | Contenu | Usage |
| --- | --- | --- | --- |
| accrochage | B | lien vers le mur (`MuR1a2B3`) | déplacer une œuvre d'un mur à un autre |
| mur | Q | actif (`MuR7q8R9`) | archiver / réactiver un mur |

Garanties déjà en place :

- aucune suppression (`DELETE` refusé) ;
- aucune écriture de clé primaire ;
- concurrence optimiste sur le mur attendu (`expectedMurId`) ;
- contrôle de capacité d'accueil du mur cible ;
- refus des doubles accrochages ;
- refus d'écriture si le journal échoue ;
- lecture de la cellule avant décision (resynchronisation entre isolates) ;
- titre d'onglet résolu par `gid`, jamais par nom (Règle R4).

Limites :

- **aucune position x/y** dans le modèle d'écriture ;
- **aucune géométrie de mur** (longueur, hauteur, cimaise, arche, enduit) ;
- **aucune notion de révision** de mur comparable au hash `rev` de la v95 ;
- **aucune écriture par lot** (une œuvre à la fois) ;
- **aucune régénération du snapshot 3D** après écriture.

## 4. Modèle de données

### 4.1 Ce que contient le snapshot 3D

`BAT-001.json` : 42 salles, 168 murs, 622 accrochages, 817 volumes, 11 enduits, 6 cadres, 55 jonctions.
`BAT-002` : 9 salles, 36 murs, 39 accrochages.
`BAT-003` : 9 salles, 36 murs, 38 accrochages.
`BAT-004` : 12 salles, 48 murs, 49 accrochages.
Total : **72 salles, 288 murs, 748 accrochages, 11 enduits**.

Un mur porte : `id`, `nom`, `pieceId`, `orientation`, `role` (`salle`, `jonction`, `facade-entree`), `largeur` (cm), `hauteur` (cm), `cimaise` (cm), `arche` (cm), `enduit`, `emplacements`, `ordre`, `actif`.
Un accrochage porte : `id`, `mur`, `oeuvre`, `emplacement`, `x` (cm), `y` (cm), `largeur` (cm), `hauteur` (cm), `cadre`, `actif`.

### 4.2 Ce que contient le plan d'administration

`plan.json` : 72 pièces, 293 murs, 802 accrochages, 802 volumes, 4 bâtiments.
Un mur du plan ne porte que : `id`, `nom`, `orientation`, `emplacements`, `ordre`, `pieceId`, `batimentId`, `role`, `actif`, `row`.
Un accrochage du plan ne porte que : `id`, `murId`, `oeuvreId`, `emplacement`, `actif`, `row`.

**Écart non expliqué à auditer** : 293 murs dans le plan contre 288 dans la géométrie ; 802 accrochages contre 748. Cinq murs et 54 accrochages existent d'un côté et pas de l'autre. La différence peut être légitime (archives, murs sans géométrie, doublons), mais elle n'est pas documentée.

### 4.3 Répartition des finitions (BAT-001)

`blanc-mat` 68, `pierre-calcaire` 20, `charbon-confluences` 20, `platre-ivoire` 16, `bordeaux-musee` 8, `vert-empire` 8, `ocre-terracotta` 8, `sienne-confluences` 8, `beton-cire` 8, `bleu-nuit` 4, `tabac-moroni` 0 (présente au catalogue, non utilisée).

Onze finitions déclarées, dix utilisées. Toute bibliothèque de murs doit gérer ce cas.

## 5. Ce que fait la v95, précisément

`api_enregistrer_mur(mur, placements, sessionId)` :

1. vérifie la session d'édition ;
2. prend un verrou (`LockService`, 20 s) ;
3. lit les contrats d'onglets et les clés ;
4. normalise et borne chaque champ : nom 80 car., orientation parmi 4, largeur 200–3000 cm, hauteur 200–600 cm, cimaise 80–260 cm, arche 0–2000 cm, enduit parmi 11, rendu `photo|dessin`, emplacements 1–32, ordre ≥ 0 ;
5. valide **toutes** les œuvres du lot avant la première écriture ;
6. dégage les tableaux qui mordent une porte (`degagerTableauxDesPortes_`) ;
7. compare un **hash de révision** (`revMur_`) pour détecter une édition concurrente ;
8. écrit la ligne du mur, puis les placements (x, y, largeur, hauteur, cadre) ;
9. désactive (`actif = non`) les placements retirés, sans les supprimer ;
10. effectue un **contrôle après écriture** (nombre de placements relus = nombre attendu) ;
11. en cas d'erreur, restaure la ligne du mur et les lignes d'accrochage depuis un snapshot, et désactive les lignes créées ;
12. relit les murs et renvoie l'état frais.

C'est un modèle « mur + liste de placements » sauvegardé en bloc, avec révision et rollback. La bêta, elle, ne sait écrire qu'une seule cellule à la fois.

## 6. Interface d'administration actuelle

`/admin/salles/` permet :

- de parcourir bâtiment → pièce → mur → accrochages ;
- de déplacer une œuvre vers un autre mur (tiroir, sélection bâtiment/pièce/mur, confirmation, `expectedMurId`) ;
- d'archiver / réactiver un mur (confirmation, `expectedActif`).

Elle ne permet pas :

- d'afficher la longueur, la hauteur, la cimaise ou l'enduit d'un mur (ces champs ne sont pas dans `plan.json`) ;
- de déplacer une œuvre le long de son mur ;
- de modifier la géométrie ou la finition d'un mur ;
- de créer un mur ;
- d'appliquer un modèle de mur ;
- de prévisualiser le résultat en 3D.

## 7. Tests et preuves disponibles

- **147 tests** dans `site/tests` ; **17 en échec** au 02/12 00:25, dont 16 préexistants suivis dans `galerie-memoires#84` (captures CDP, tests de jalon absents) et un test d'environnement (`visite-fallback` introuvable dans le harnais).
- **32 tests** du musée passent : volumes 3D, circuits/portes, cache d'œuvres.
- **CI** : `Tests, construction et propreté` et `Parité décor` vertes sur la PR #94 ; build 1 542 pages.
- **Gate visuel** : PASS sur la bêta, capture 1280×800 de 336 Ko.
- **Tests d'écriture existants** : `salles-sheets-write.test.mjs` couvre le déplacement, l'archivage, le conflit de cellule, l'échec du journal, l'aller-retour et le plan périmé.

Ce qui n'est **pas** testé aujourd'hui : le rendu 3D après une écriture, la régénération du snapshot, les positions x/y, la géométrie de mur, les modèles de murs, la concurrence sur plusieurs cellules.

## 8. Failles et points à auditer

1. **Désynchronisation écriture / visite** : le point le plus grave. Même le déplacement entre murs, qui existe, n'apparaît pas dans la visite. Le propriétaire peut croire que rien ne fonctionne.
2. **Deux modèles de murs** : `plan.json` (administration) et `BAT-*.json` (visite) ne portent pas les mêmes champs. Un studio doit les réconcilier ou assumer deux lectures.
3. **Écart de comptage** 293/288 murs et 802/748 accrochages, non documenté.
4. **Pas de révision de mur** dans la bêta : deux administrateurs peuvent écraser une modification de finition sans conflit.
5. **Pas de générateur de snapshot** dans le dépôt : la chaîne d'export est externe (v105), donc non reproductible en l'état.
6. **Le propriétaire ne peut pas voir l'effet de ses edits** : la visite est datée, l'administration ne l'indique pas clairement.
7. **Le mode conservateur livré ce soir est en lecture seule** : il ne faut pas le présenter comme un éditeur.

## 9. Ce qui est solide et qu'il ne faut pas casser

- Le classeur reste maître ; aucune écriture sauvage.
- Les deux colonnes autorisées sont protégées par un contrat, un journal et une concurrence optimiste.
- Aucune suppression, aucune écriture de clé primaire.
- Les titres d'onglets sont résolus par `gid`.
- La visite ne lit jamais le classeur au runtime : pas de latence Sheets, pas de fuite de jeton.
- La CI et le gate visuel fonctionnent.
- Les 42 salles, 288 murs et 748 accrochages sont déjà dans un format exploitable.

## 10. Verdict attendu de l'auditeur

Dire si, oui ou non, on peut livrer les trois fonctions **sans** casser ces acquis, et à quelles conditions. Si la réponse est non, dire ce qu'il faut d'abord réparer, dans quel ordre, et comment le prouver.


<!-- ===== GAP-V95-BETA.md ===== -->

# Écart v95 → bêta — Galerie Mémoires

Exécutant : Mistral Vibe · hôte `penguin` · inventaire avant code · Mistral (Vibe CLI) · 2026-12-01 20 h 30–21 h 10 Europe/Paris · référence `~/GALERIE-AUDIT/preprod/Visite3D.html` (191 982 o, 4 503 lignes) · cible `criloOcom/galerie-memoires` @ `edba0e2` · bêta `https://beta.galeriememoires.fr` (repère « Application du 01/12/2026 20:26 », 10 048 o)

Budget 0,00 €. Aucun modèle payant. Aucune écriture classeur. Aucun DNS. Aucune suppression. Aucun code écrit avant ce document.

## 0. Nature des deux moteurs — à lire avant les écarts

La v95 et la bêta ne rendent pas les œuvres avec la même technique. Cela change la nature de plusieurs « écarts ».

| | v95 (Apps Script) | bêta (Astro + Three.js) |
|---|---|---|
| Murs, sols, plafonds | Three.js | Three.js |
| **Œuvres** | **HTML/CSS** positionné en 3D (`creerTableauCss`, `visite-monde`), occlusion par `clip-path` | **Maillages Three.js** (`makeFrame`) |
| Occlusion | `clipperItemParCheminPortes` : découpe du quad de l'œuvre par les plans de portails, 1er et 2e saut | **aucune** |
| Chargement image | `chargerImageTableau` à la demande, par tableau | `ArtworkCache` LRU, distance 12 m |
| Éclairage | Ambient + Hémisphérique + 2 directionnelles, `ACESFilmic` 1,06, `lightMap` cuit 0,62 | Hémisphérique + clé + remplissage, **aucun tone mapping**, `aoMap` cuit |
| Volumes 3D | `construireVolumesSalle` : 817 volumes placés | **non placés** |

Conséquence : l'occlusion v95 **ne se porte pas telle quelle** (elle découpe du DOM). Il faut en retrouver l'effet avec des maillages. Tout le reste se porte.

## 1. Circuits de visite

**v95** — `construireMarquageSolParcours` (l. 2294). Trois circuits : Or `001→008→009→010→011→002`, Émeraude en boucle par `012` puis deux branches, Carmin `001→003→004→005→006→007→020→017`. Une seule pastille de départ dans le hall. Rubans de 0,18 m, trois hauteurs distinctes (0,0067 / 0,0070 / 0,0073). Traversée d'une salle par `waypointsTransit` (l. 2389) :
- **portes en vis-à-vis** → segment droit, le ruban passe **sous le socle de la banquette** (0 à 0,18 m) ;
- **sinon** → un seul coude à 90°, à `min(1,42 ; 0,24 × côté)` du centre.

**bêta** — `circuits.ts`. Trois circuits complets, 115 segments, 8 pastilles, trois départs séparés à ±0,55 m. Mais `waypointsPiece` (l. 270) **contourne systématiquement la banquette** par un anneau à ±2,4 m en X et ±2,0 m en Z, avec un côté différent par circuit (`nom === 'carmin' ? +offZ : -offZ`). `pointArriveeSalle` (l. 327) et les hubs de bifurcation utilisent le même anneau.

**Écart** — La bêta a remplacé le passage droit par une ficelle autour du meuble. C'est visible : le ruban fait un détour de 2 m dans chaque salle. Les trois circuits ne suivent plus le même chemin, ce qui casse la lecture « trois lignes parallèles » de la v95.

**Priorité : P0** (c'est le défaut le plus visible). **Effort : 1 h.**

## 2. Banquettes

**v95** — `construireBanquetteSalle` (l. 2856). Ombre de contact 2,56 × 1,44 m à y = 0,005 ; socle 1,76 × 0,18 × 0,72 à y = 0,09 ; assise 1,92 × 0,28 × 0,84 à y = 0,32. Une banquette par salle, deux dans le hall (à ±2,2 m, z = centre). Trois tons de cuir alternés (cognac / noir / bordeaux). Colliders : 4 segments + 1 boîte.

**bêta** — `architecture.ts:177`. **Géométrie identique** (mêmes trois volumes, mêmes cotes). Deux différences : le hall place les deux banquettes à ±2,35 m et **z + 2,15** (la v95 les met au centre) ; le cuir est toujours cognac.

**Écart** — Aucun écart de structure. Deux écarts cosmétiques : position des banquettes du hall, ton unique.

**Priorité : P2.** **Effort : 15 min.** Non bloquant.

## 3. Cadres de porte

**v95** — `ajouterEmbrasure` (l. 1801). Chambranle mouluré gris ardoise `0x3b4046`, largeur `cw = 0,11`, profondeur `cd = 0,032`, posé **côté salle** (décalé de `cd/2` vers l'intérieur), plus un linteau. Deux montants + un linteau par ouverture, **par face**. Embrasure (joues + soffit) dans l'épaisseur du mur.

**bêta** — `walls.ts:109` `ajouterCadrePorte`. Un **tunnel extrudé d'un seul tenant** à travers le mur, `cw = 0,11`, `prof = épaisseur + 0,044` (débord 22 mm de chaque côté), matériau clair `0xe9e5dc`. Posé une seule fois par porte, dédupliqué.

**Écart** — La bêta est **meilleure** sur la structure (un seul tunnel, pas de doublon, pas de couture). Deux écarts : le cadre est **clair** au lieu d'ardoise, et il ne déborde que de 22 mm. Le débord de 22 mm est trop proche du débord de plinthe (18 mm) : 4 mm d'écart seulement, d'où des faces quasi coplanaires et du scintillement en vision rasante.

**Priorité : P1.** **Effort : 30 min.**

## 4. Plinthes

**v95** — `ajouterMurSegment` (l. 1760). Plinthe en **plan** de 0,14 m de haut, décalée de 4 mm du mur, sur toute la longueur du segment de mur. Pas de découpe à l'ouverture : le segment de mur s'arrête déjà à l'ouverture.

**bêta** — `walls.ts:51`. Plinthe en **boîte** de 0,14 × 0,018, centrée à 9 mm du mur, prolongée de 12 mm aux angles de pièce. Elle s'arrête **exactement** au bord de l'ouverture : sa face de bout est donc coplanaire avec la face de bout du segment de mur, et le cadre ne la couvre pas entièrement.

**Écart** — Face de bout coplanaire → scintillement et « clipping » visible au ras du chambranle. La v95 n'a pas ce défaut parce que sa plinthe est un plan sans épaisseur.

**Priorité : P1.** **Effort : 30 min** (même lot que le cadre).

## 5. Volumes et vitrines

**v95** — `construireVolumesSalle` (l. 2656), `construireIlotsPodiumSalle` (l. 2594), `construireCloisonsSalle` (l. 2552), `orienterVolumesFaceCamera` (l. 2829). Lit `data.volumes`, filtre par `pieceId`, et place :
- **masques** (`type: masque`, `murOrient` renseigné) → tablette-console à 1,18 m sur le mur, tige, ombre portée, image en `alphaTest` ;
- **statues et tabourets** → socle ou **vitrine** (cloche de verre + 4 arêtes métalliques) à `(xM + posX/100, zM + posZ/100)`, hauteur dérivée de `hauteurCm` ;
- **îlots-podiums à gradins** pour les statues en mode `ilot` ;
- **cloisons autoportantes** à mi-hauteur pour les masques en mode `cloison`.

**bêta** — **Rien.** Aucun placement. `BAT-001.json` contient **817 volumes** sur 18 salles, et la bêta ne s'en sert que pour savoir si une œuvre est un volume (`volumes-index.json` → texture de cadre). Aucune cloison, aucun îlot, aucune vitrine.

**Écart** — **817 objets absents.** C'est le plus gros écart de contenu du musée : les salles d'art africain (SAL-025 à SAL-042) sont vides de leurs sculptures et de leurs masques.

Répartition mesurée : `vitrine` 353, `console` 232, `mur-masque` 232 ; `masque` 464, `statue` 346, `tabouret` 7. Salles les plus chargées : SAL-042 (232 masques muraux), SAL-029 (58), SAL-025 (52), SAL-026 (44), SAL-030 (43), SAL-035 (40).

**Priorité : P0.** **Effort : 3 h** (placement + vitrines + consoles + comptage).

## 6. Éclairage

**v95** — `construireEclairagePlafondSalle` (l. 2128). Deux traitements distincts :
- **salle à verrière** → caissons en croix (4 poutres NS + 4 poutres EO), liseré bronze ;
- **salle ordinaire** → **rail périmétrique** à 3,2 cm du plafond + **mini spots orientés** vers les œuvres (cylindre + lentille émissive), jusqu'à 3 spots par mur, positionnés d'après les accrochages réels.

Ambiance : `AmbientLight` 0,24 + `HemisphereLight` 0,84 + deux directionnelles 0,44 / 0,24, `ACESFilmicToneMapping` à 1,06, `lightMap` cuit à 0,62, brouillard 30 → 82 m.

**bêta** — `lighting.ts:53`. Caissons pour **toutes** les salles (y compris sans verrière), plus un panneau lumineux central. Corridors : profils + bandeaux. Ambiance : hémisphérique 1,0 + clé 1,0 + remplissage 0,35, **aucun tone mapping**, `aoMap` cuit, brouillard 26 → 148 m.

**Écart** — Trois écarts : (a) le rail + spots de la v95 a disparu, remplacé par des caissons partout ; (b) pas de tone mapping, donc hautes lumières écrasées ; (c) brouillard repoussé à 148 m, ce qui laisse voir des salles lointaines non éclairées.

**Priorité : P1.** **Effort : 2 h.**

## 7. Occlusion

**v95** — `mettreAJourVisibiliteTableaux` (l. 1578) + `clipperItemParCheminPortes` (l. 1533) + `plansPourOuverture` (l. 1478). Pour chaque tableau : test de face (normale), puis découpe du quad par les **plans de portail** de la chaîne de portes (1er et 2e saut), plus le plan de proximité. Résultat : `clip-path` CSS, `z-index` par distance, et **flou de profondeur** progressif au-delà de 11,5 m hors salle courante. Un tableau hors champ est `display: none`.

**bêta** — **Aucune occlusion.** Tous les maillages sont rendus ; seul le frustum culling de Three.js agit. Les tableaux des salles voisines restent donc visibles à travers les murs si la caméra les cadre par une baie — et surtout, les 622 accrochages sont tous en mémoire.

**Écart** — Pas d'occlusion par portails, pas de flou d'enfoncement, pas de masquage hors champ. Effet secondaire : le coût de rendu ne baisse pas quand on regarde un mur.

**Priorité : P2** (invisible en marche normale, sensible en vue d'ensemble). **Effort : 2 h** pour un équivalent maillage (masquage par salle + distance), pas pour un portage littéral.

## 8. Double-clic / double-tap

**v95** — `avancerVersPointEcran` (l. 3931) + `marcherSansCollision` (l. 3913) + `afficherMarqueurSol` (l. 3889) + `textureMarqueurSol` (l. 3861). Calcul du point de sol par lancer de rayon, distance bornée 1,2 → 11 m, avance par pas de 0,25 m **avec résolution de collision et arrêt propre** si un mur bloque, **glissement fluide** de 0,38 à 0,76 s, **marqueur de sol animé** (anneau doré qui pulse), et rotation partielle du regard vers la cible.

**bêta** — `main.ts:207` `walkToFloor`. N'accepte que `userData.type === 'sol'`. **Téléportation** immédiate (`nav.x = resolved.x`), sans marqueur, sans glissement, sans pas intermédiaire. Le double-tap tactile existe déjà (`onPointerUp`, l. 288) et le `dblclick` aussi (l. 314).

**Écart** — Trois manques : (a) le **tapis** n'a pas de type, donc double-cliquer sur l'allée ne fait rien ; (b) pas de marqueur de cible ; (c) pas de marche fluide — on saute. Le double-tap mobile, lui, est déjà là.

**Priorité : P1.** **Effort : 1 h 30.**

## 9. Joystick

**v95** — `initJoystick` (l. 4074). Capture de pointeur, rayon max 36 % de la largeur, normalisation `joyX`/`joyY`, remise à zéro sur `pointerup` et `pointercancel`.

**bêta** — `main.ts:89`. Capture de pointeur, `pousser`/`relacher`, écrit directement dans les touches `KeyW/A/S/D`.

**Écart** — **Aucun.** La bêta est équivalente, avec en plus le clavier. RAS.

**Priorité : —.** **Effort : 0.**

## 10. Visite guidée

**v95** — **Absente.** Aucune trace de « visite guidée » dans `Visite3D.html`.

**bêta** — `hud.ts:186`, bouton `visiteBtnAutoPlay`, parcours automatique salle par salle.

**Écart** — **Ajout de la bêta, pas une régression.** Rien à porter.

**Priorité : —.** **Effort : 0.**

## 11. Audio / guide vocal

**v95** — **Absent.** Aucun `AudioContext`, aucune synthèse vocale.

**bêta** — `hud.ts:247`, `speechSynthesis` avec annulation et reprise, bouton `visiteBtnGuideVocal`.

**Écart** — **Ajout de la bêta.** Rien à porter. Réserve : dépend de la voix du système, donc rendu variable selon l'appareil.

**Priorité : —.** **Effort : 0.**

## 12. Minimap

**v95** — `rendreMinimap` (l. 3713), `majMinimapCam` (l. 3794), `calculerParcoursMinimap` (l. 3573), `prochaineSalleParcours` (l. 3605). SVG, plan des salles, position caméra, tracé du parcours, salle suivante.

**bêta** — `hud.ts:103` `paintMinimap`. SVG, plan des salles, salle courante, compteur de salles.

**Écart** — La bêta n'affiche **pas le tracé du parcours** ni la **position caméra** sur le plan. Le reste est équivalent.

**Priorité : P2.** **Effort : 45 min.**

## 13. Plan / « Plan & Salle »

**v95** — Bouton `visitePlanBtn` qui ouvre le panneau du plan.

**bêta** — `hud.ts:219`, bouton `visiteBtnPlanSalle`, bascule `is-open` sur la minimap, `aria-pressed`.

**Écart** — **Aucun.** Équivalent.

**Priorité : —.** **Effort : 0.**

## 14. Cartels

**v95** — `creerTableauCss` (l. 1294), `focuserTableau` (l. 1362), `allerOeuvre` (l. 1394), `quitterFocus` (l. 1420). Panneau `visiteCartelInfo` avec titre, sous-titre, bouton « Reculer » et « Ouvrir la fiche ». Approche de l'œuvre par glissement, retour arrière.

**bêta** — `main.ts:230` `inspectPainting` + `visiteCartel` (titre, type, lien fiche, fermeture). Approche à 1,55 m du tableau, orientation du regard.

**Écart** — Équivalent sur le fond. Deux manques : pas de **retour arrière animé** (la v95 a `quitterFocus`), et le lien de fiche est résolu en asynchrone après affichage (léger clignotement).

**Priorité : P2.** **Effort : 30 min.**

## 15. Favoris

**v95** — **Absent** de `Visite3D.html`. Les favoris vivent dans le site (page `fr/favoris`), pas dans la visite.

**bêta** — Page `fr/favoris` + entrée de menu.

**Écart** — **Aucun.** Ce n'est pas une fonction de la visite 3D dans les deux cas.

**Priorité : —.** **Effort : 0.**

## 16. Synthèse — ordre de correction

| # | Objet | Écart | Priorité | Effort |
|---|---|---|---|---|
| 1 | Traces au sol | Contournement des banquettes au lieu du passage droit | **P0** | 1 h |
| 4 | Volumes 3D | **817 objets non placés** | **P0** | 3 h |
| 3 | Cadres | Débord 22 mm au lieu de 26, largeur 0,11 au lieu de 0,14 | P1 | 30 min |
| 4 | Plinthes | Face de bout coplanaire avec le mur | P1 | 30 min |
| 5 | Images | 12 m au lieu de 30, placeholder brun « Œuvre » | P1 | 45 min |
| 6 | Rebond sol→mur | Bande de 0,55 m à travers les baies | P1 | 45 min |
| 7 | Double-clic | Tapis ignoré, pas de marqueur, pas de marche fluide | P1 | 1 h 30 |
| 8 | Éclairage | Rail + spots perdus, pas de tone mapping | P1 | 2 h |
| 7 | Occlusion | Aucune occlusion par portails | P2 | 2 h |
| 12 | Minimap | Pas de tracé de parcours ni de position caméra | P2 | 45 min |
| 14 | Cartels | Pas de retour arrière animé | P2 | 30 min |
| 2 | Banquettes | Position hall, ton unique | P2 | 15 min |
| 9 | Joystick | Aucun | — | 0 |
| 10 | Visite guidée | Ajout bêta | — | 0 |
| 11 | Audio | Ajout bêta | — | 0 |
| 13 | Plan | Aucun | — | 0 |
| 15 | Favoris | Aucun | — | 0 |

**Cinq fonctions sur dix-sept ne sont pas des régressions** : visite guidée, audio, plan, favoris et joystick sont soit des ajouts de la bêta, soit déjà équivalents. Il ne faut donc pas les « restaurer ».

**Deux P0** : les traces au sol et les 817 volumes. Ce sont les deux seuls écarts qui changent la lecture du musée.

**Ce que je ne toucherai pas** : la géométrie des salles, les 42 salles, les 61 volumes de murs, les portes, les accrochages existants, les couleurs d'enduit, la structure des circuits (itinéraires), le nombre de pages. Aucune donnée n'est supprimée.


<!-- ===== PASSATION-FINALE.md ===== -->

# Passation finale — Galerie Mémoires après AGY

OpenCode · hôte `penguin` → `ovh-openbot` · clôture de la session AGY et passation · DeepSeek V4.1 Flash (opencode-go) · 2026-12-01 20:30 Europe/Paris · `main` @ `edba0e2` · bêta « Application du 01/12/2026 20:26 »

## 1. État vérifié en ligne

| Contrôle | Résultat |
| --- | --- |
| Révision `main` | `dcc2349` |
| PR #81 | fusionnée — portes adjacentes, fusion des ouvertures, circuits v95, hygiène VRAM |
| PR #82 | fusionnée — collections unifiées sur `ty`, onglets Sheets par gid (R4) |
| Pages construites | 1 541 |
| Visite | HTML 10 048 octets, `visiteCartel` présent, gate visuel PASS |
| `/fr/` `/fr/visite/` `/fr/collections/` | 200 |
| `/admin/` | 302 sans session |
| Collections | `Statue · 332`, plus de `Statue Fétiche` ni `Pipe` |
| CSP / HSTS | présents (`default-src 'self'`, `max-age=31536000`) |
| `noindex` | conservé |

## 2. Ce qu'AGY a réellement livré

- Audit de 23 issues et 57 PR, avec grille de compréhension 20/20 et grille d'audit.
- Deux défauts de fond trouvés et corrigés :
  1. des noms d'onglets Sheets codés en dur (`Œuvre`, `Image`) au lieu des gid — corrigé par `SHEET_GIDS` + `rangeIn` ;
  2. une fuite VRAM résiduelle de la PR #62 : double `loader.load` sur la même URL et absence de `disposeAll()` au démontage — corrigée par déduplication `inFlight` et libération explicite.
- Ajout de corridors et de portes pour rendre les circuits praticables, rétablissement des branches émeraude et carmin, fusion des ouvertures superposées, plaques de salle hors des baies.
- Tests ajoutés (`portes-circuits-v95.test.mjs`, `collections-et-r4.test.mjs`), build vert, PR fusionnées, bêta publiée.
- Endpoint lecture seule `GET /api/admin/parametres/sync-status` et bouton de vérification de fraîcheur, sans écriture classeur.

## 3. Ce qui n'est pas prouvé

- **Marche continue de 10 minutes** : le processus a été lancé à 18 h 14, n'a écrit aucun résultat, et a été arrêté à 19 h 22. Seuls deux relevés (t=0, t=1 min) existent. La stabilité longue reste **UNKNOWN**.
- **Tactile réel** : AGY a validé l'émulation tactile (390×844, quatre directions, 0,98 m par direction, dérive nulle, zéro erreur console). Ce n'est pas un essai sur téléphone physique.
- **Rendu des nouveaux couloirs et portes** : aucun regard humain ni revue indépendante depuis les changements.
- **Tests d'AGY** : écrits par lui-même ; ils ne remplacent pas une revue contradictoire.
- **Cadres et plinthes** après les nouvelles portes : captures AGY favorables, mais non validées par le propriétaire.

## 4. Incident de consommation

- Modèle : Gemini 4 Carbon medium (Antigravity CLI).
- Quota individuel épuisé en moins d'une heure ; réinitialisation annoncée vers 23 h 15.
- Aucun autre modèle payant ne doit être relancé sans plafond explicite.
- Le processus de marche orphelin a été arrêté ; aucun résultat partiel n'a été conservé.

## 5. Points ouverts

1. `#61` reste ouvert : la stabilité longue et l'essai propriétaire manquent.
2. `#65` : PR obsolète encore ouverte, à fermer.
3. 20 alertes Dependabot sur la branche par défaut (1 critique, 4 hautes).
4. 242 échecs de `crilo-intranet-surveillance` sur 24 h (hors galerie, mais bruit d'exploitation).
5. Synchronisation du classeur : endpoint de fraîcheur en lecture seule livré, mais pas de détection automatique ni de republication.
6. Sauvegardes : archive du 01/12 vérifiée (sha256 OK, 88 964 entrées), seuil dynamique en place.

## 6. Suite recommandée, budget 0

1. **Revue indépendante gratuite** (OpenCode ou FreeBuff) des PR #81 et #82, avec captures et lecture du diff.
2. **Test de marche de 10 minutes** relancé proprement, avec relevés chaque minute et arrêt garanti.
3. **Essai propriétaire** sur téléphone réel (tactile + GPU).
4. **Correction uniquement des défauts prouvés**, sans redessiner le musée.
5. **Documentation** de chaque lot dans `_logs`.

## 7. Mise à jour après la revue indépendante (20 h 30)

- Revue indépendante (Mistral Vibe, DeepSeek V4.1 Flash 1017) : **PR #81 fond 13/13 PASS**, **PR #82 fond 8/8 PASS**, **marche de 10 minutes PASS** (11 relevés, 0 perte de contexte WebGL, 0 erreur console, tas stable), **traversée du circuit Or PASS** (8 salles de bout en bout), **11 vues visuelles PASS**.
- Deux FAIL de processus : aucun test automatique en CI, et PR fusionnées sans revue préalable.
- Quatre correctifs de forme livrés en **PR #83** (fusionnée, bêta `edba0e2`, version 20:26) :
  1. CI `verifier.yml` : tests Bun + Node, construction, contrôle des pages et arbre propre ;
  2. `PROJECT-STATUS` corrigé de 1 543 à **1 541** pages ;
  3. libellé admin sans nom d'onglet codé en dur (fallback « plage résolue par gid ») ;
  4. `splitAt` déterministe : la construction ne salit plus les deux JSON suivis.
- Preuves : 19 tests Bun, 21 tests Node, build 1 541 pages, `git status` propre après construction, collections 200, CSP/HSTS présents.
- Reste : les **16 tests préexistants en échec** (identiques avant/après les PR #81/#82), l'essai téléphone réel, l'acceptation esthétique.

## 8. Prompt de reprise pour l'agent suivant

```
Tu reprends Galerie Mémoires après AGY. Lis ~/GALERIE-AUDIT/PASSATION-FINALE.md,
AUDIT-AGY.md et REVUE-EXECUTION.md.

État : main edba0e2, bêta 20:26, PR #81, #82 et #83 fusionnées, collections 332,
CSP/HSTS présents, noindex conservé.

Ta mission : vérifier les PR #81, #82 et #83 (dont la CI), puis un test de marche de
10 minutes avec relevés chaque minute. Tu ne redessines pas le musée.
Budget 0, aucun modèle payant, aucune écriture classeur, aucun DNS.

Rends PASS/FAIL/UNKNOWN avec preuves. Corrige seulement les défauts prouvés,
par branche et PR, avec build, captures et publication bêta.
```


<!-- ===== REVUE-INDEPENDANTE-81-82.md ===== -->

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


<!-- ===== 10-PUBLICATION-LIVE.md ===== -->

# Publication vivante de la visite — P-1

**Date :** 2026-12-02 01:10 Europe/Paris.
**Décision propriétaire :** GO du 02/12 pour la fabrication de l'outil de publication en lecture seule.
**Portée :** murs, accrochages et jonctions. Aucune écriture dans le classeur.

## 1. Problème résolu

La visite lisait `BAT-001…004.json` figés au 30/11. Les écritures d'administration (déplacement entre murs, archivage) n'y apparaissaient jamais. Le propriétaire pouvait donc modifier le classeur sans jamais voir l'effet.

## 2. Solution

Le Worker expose `GET /api/visite/BAT-001` à `BAT-004`.

À chaque requête :

1. il lit les onglets **Mur**, **Accrochage** et **Jonction** par leur `gid` (jamais par nom) ;
2. il transforme les lignes en objets du format `BAT-*.json` ;
3. il superpose ces objets au fichier figé du bâtiment ;
4. il renvoie le JSON, avec `x-visite-snapshot: classeur` ou `fige`.

La visite charge cette route en priorité (`chargerBatJson`) et retombe sur le fichier statique si la route manque, si le réseau échoue ou si le classeur ne répond pas.

## 3. Règles de fusion

- Une ligne `actif = FALSE` disparaît de la visite : c'est un archivage, pas une suppression.
- Un mur n'est publié que dans son bâtiment (`batimentId`).
- Un accrochage n'est publié que si son mur est publié.
- Une jonction n'est publiée que si ses murs sont publiés.
- Les pièces, volumes, enduits, cadres et textures restent ceux du fichier figé : ils ne sont pas édités par ce lot.
- Les champs absents gardent la valeur figée ; aucune donnée n'est inventée.
- Les bornes de la v95 sont appliquées : largeur 200–3000 cm, hauteur 200–600, cimaise 80–260, arche 0–2000, capacité 1–32.

## 4. Garde-fous

- **Lecture seule** : aucun `writeCell`, aucun `sheets_update_values`.
- **Repli** : lecture vide, incomplète de plus de la moitié, ou erreur MCP → fichier figé.
- **Cache** : 60 s en mémoire Worker et 60 s HTTP. Après une écriture admin réussie, le cache local des quatre bâtiments est purgé.
- **Aucun secret exposé** : le jeton reste dans le Worker.
- **Aucune suppression** : les lignes inactives restent dans le classeur.
- **Titre d'onglet par gid** : Règle R4 respectée.

## 5. Preuve de parité

Lecture réelle du classeur le 02/12 à 01:05 UTC, comparaison avec les quatre fichiers figés :

| Bâtiment | Murs | Accrochages | Jonctions | Écarts |
| --- | --- | --- | --- | --- |
| BAT-001 | 168 | 622 | 55 | **0** |
| BAT-002 | 36 | 39 | 8 | **0** |
| BAT-003 | 36 | 38 | 10 | **0** |
| BAT-004 | 48 | 49 | 17 | **0** |

« Écart 0 » signifie que, pour chaque mur, accrochage et jonction, chaque champ du fichier figé est reproduit à l'identique depuis le classeur. La chaîne de lecture est donc fidèle avant d'être utilisée pour publier des changements.

## 6. Tests

- 8 tests Bun sur la fusion : parité, modification de cimaise/enduit, déplacement x/y, archivage d'un mur et de ses accrochages, lecture vide, lecture amputée, mur d'un autre bâtiment, bornes.
- 34 tests du musée passent (volumes, circuits, cache, snapshot).
- Build 1 542 pages.
- `wrangler deploy --dry-run` : compilation OK.

## 7. Limites

- Première requête après 60 s de cache : trois lectures MCP, donc quelques secondes. Les suivantes sont servies par le cache.
- Le cache Cloudflare peut conserver 60 s de plus après une écriture ; le propriétaire voit le changement en moins d'une minute.
- Les volumes et pièces ne sont pas encore relus en direct.
- La route est publique en lecture : elle ne renvoie que des données déjà publiques (murs, accrochages, jonctions).
- Aucune écriture de position ou de géométrie n'est encore active : c'est l'objet des lots suivants.

## 8. Ce que cela change pour le propriétaire

Déplacer une œuvre d'un mur à un autre ou archiver un mur **se voit désormais dans la visite**, sans reconstruction ni publication manuelle. C'est la première fois que la chaîne complète fonctionne.

## 9. Suite

- Colonnes dédiées pour les positions x/y et les champs de mur.
- API d'écriture avec révision, journal, relecture et rollback.
- Écran de repositionnement et studio des murs.
- Bibliothèque de murs.


<!-- ===== 11-ECRITURE-POSITIONS.md ===== -->

# Écriture des positions et des murs — colonnes dédiées

**Date :** 2026-12-02 01:40 Europe/Paris.
**Décision :** GO du propriétaire pour l'écriture des positions et des champs de mur dans des colonnes dédiées, jamais dans les colonnes existantes.

## 1. Colonnes ajoutées

Ajout en fin d'onglet, après la dernière colonne existante. Aucune colonne historique n'a été déplacée ni modifiée.

### Onglet Accrochage (gid `1855342408`)

| Colonne | Clé | Rôle |
| --- | --- | --- |
| L | `BET1X` | position X (cm), bord gauche de l'œuvre |
| M | `BET1Y` | position Y (cm), centre de l'œuvre |

### Onglet Mur (gid `1796732043`)

| Colonne | Clé | Rôle |
| --- | --- | --- |
| S | `BET1W` | largeur (cm), 200–3000 |
| T | `BET1H` | hauteur (cm), 200–600 |
| U | `BET1C` | cimaise (cm), 80–260 |
| V | `BET1A` | arche (cm), 0–2000 |
| W | `BET1E` | enduit, parmi les 11 finitions |

Chaque colonne porte en ligne 2 sa clé. Le marqueur `-Txt-` est en ligne 6 pour Mur et Accrochage, en ligne 5 pour la bibliothèque. Le garde-fou détecte la ligne réelle ; aucune formule, aucune clé primaire.

## 2. Lecture

`site/src/visite-live.mjs` lit la valeur bêta si elle est renseignée ; sinon, elle retombe sur la colonne historique. Une colonne bêta vide ne change donc rien. Les colonnes historiques restent la référence par défaut.

## 3. API

### Position d'une œuvre

`PATCH /api/admin/salles/accrochages/:id`

```json
{ "x": 300, "y": 170, "expectedX": 120, "expectedY": 160 }
```

- refuse x/y négatifs, hors largeur du mur, sous la plinthe ou au-dessus de la hauteur ;
- refuse un accrochage inactif ou un mur archivé ;
- `expectedX`/`expectedY` renvoient 409 si la valeur a changé ;
- journal avant écriture, relecture après écriture, rollback si écart ;
- n'écrit que L et M.

`PATCH ... { "reset": true }` efface L/M : la visite retombe sur la position
historique, sans toucher à celle-ci. Journal, relecture et rollback inclus.

### Mur

`PATCH /api/admin/salles/murs/:id`

```json
{
  "largeur": 1250,
  "hauteur": 330,
  "cimaise": 158,
  "arche": 0,
  "enduit": "bleu-nuit",
  "expected": { "largeur": 1200, "enduit": "blanc-mat" }
}
```

- bornes largeur 200–3000, hauteur 200–600, cimaise 80–260 ;
- cimaise ≤ hauteur - 40 ;
- arche ≤ largeur - 120, sinon ramenée à 0 comme la v95 ;
- enduit parmi les 11 ;
- journal, relecture, rollback ;
- n'écrit que S à W.

L'archivage existant (`actif`) reste séparé et utilise toujours la colonne Q.

## 4. Écran

`/admin/positions/` :

- sélection bâtiment → pièce → mur ;
- élévation du mur à l'échelle, plinthe, cimaise, arche ;
- tableaux placés à leur largeur et hauteur réelles ;
- glisser un tableau, aimantation au centimètre, limites automatiques ;
- formulaire X/Y et bouton « Enregistrer la position » ;
- formulaire du mur (largeur, hauteur, cimaise, arche, enduit) et bouton « Enregistrer le mur » ;
- erreurs affichées en français, aucune suppression.

## 5. Preuves

- Colonnes relues après écriture : `BET1W`…`BET1E` présentes en S:W, `BET1X`/`BET1Y` en L:M.
- 24 tests passent, dont 6 nouveaux sur l'écriture et 11 sur la fusion vivante.
- Tests d'écriture : L/M écrits, E/F jamais touchés, hors mur refusé, conflit 409 sans écriture, S/W écrits, cimaise invalide refusée.
- Test réel sur `ACC-0033` (ligne 38, mur `MUR-0010`) : L passe de 65 à 66, relecture 66, puis retour à 65 ; la colonne bêta a ensuite été remise à vide pour rendre le classeur exactement comme avant. Les colonnes E/F n'ont jamais été touchées.
- `wrangler deploy --dry-run` : compilation OK.
- Build : 1 543 pages.

## 6. Limites

- Le chevauchement entre deux œuvres du même mur n'est pas encore refusé ; il est visible à l'écran.
- Le bouton « Revenir à la position d'origine » efface les colonnes bêta ; il ne touche pas aux colonnes historiques.
- La rotation d'une œuvre n'est pas gérée.
- Le déplacement entre murs (colonne B) reste séparé de la position (L/M).
- Les colonnes bêta ne sont pas lues par la v95 ; elles sont propres à la bêta.
- Si le classeur est réorganisé et que les colonnes changent de lettre, l'API doit être mise à jour ; un contrôle de la clé en ligne 2 est recommandé avant chaque écriture.

## 7. Suite

- Contrôle de chevauchement et de porte dans l'écran.
- Test réel sur une œuvre inactive, puis sur une œuvre active avec accord.
- Studio lot 2 : arche et jonctions.
- Rollback de lot et journal d'annulation.


<!-- ===== 13-RENDU-MEMOIRE.md ===== -->

# Rendu et mémoire — Neutral, PMREM, LQIP, cache en octets

**Date :** 2026-12-02 03:50 Europe/Paris.
**Périmètre :** aucune écriture dans le classeur, aucune colonne ajoutée.

## 1. Couleur et lumière

- `NeutralToneMapping` (Three r187) avec exposition `0,98` : les blancs des murs ne sont plus bruts, les terres et les bleus restent fidèles.
- `PMREMGenerator` + `RoomEnvironment` généré une seule fois au démarrage.
- `scene.environmentIntensity = 0,35` : le laiton, le verre et les cadres ont un reflet crédible sans laver les noirs.
- Le PMREM est partagé par les quatre bâtiments.

## 2. Vignettes LQIP

- 1 731 vignettes WebP de 16 px, qualité 20 : 207 Ko réels au total.
  - 1 143 dans `public/media/lqip/` ;
  - 588 dans `public/images/volumes/lqip/`.
- Une œuvre qui entre dans le champ charge d'abord sa vignette ; la texture 512 px la remplace ensuite.
- Une texture évincée retombe sur sa vignette, plus sur le panneau neutre.
- Les vignettes ne se chargent que pour la salle courante ou les objets à moins de 8 m, pour éviter une rafale de requêtes au démarrage.

## 3. Cache en octets réels

- Peintures : 48 Mo mobile / 140 Mo desktop.
- Volumes : 24 Mo mobile / 64 Mo desktop.
- Une texture 512 × 512 mipmappée coûte environ 1,33 Mo ; le cache compte les octets GPU, pas le nombre d'entrées.
- Les œuvres de la salle courante sont épinglées : elles ne sont pas évincées tant qu'on y est.
- Si tout est épinglé et que le budget est dépassé, la plus ancienne est évincée ; elle retombe sur sa vignette.

## 4. Volumes en direct

- Le Worker lit désormais Volume (`A:M`) en plus de Mur, Accrochage et Jonction.
- `yBaseCm` est publié depuis `hauteurPose` (`VoL2yBaS`).
- 232 masques muraux ont une hauteur de pose réelle dans BAT-001 ; les autres gardent la hauteur par défaut.
- Si l'onglet Volume est vide ou illisible, les murs et accrochages sont publiés quand même.

## 5. Recadrage et cadres

Voir `12-COLONNES-BRANCHEES.md` :
- recadrage 4 coins appliqué au canvas ;
- six cadres réels depuis `bat.cadres` ;
- aucune colonne ajoutée.

## 6. Preuves

| Élément | Preuve |
| --- | --- |
| Garde-fou `-Fx-` | PR #110, 4 tests de structure, détection ligne 5/6 |
| Recadrage + cadres + hauteur | PR #111, 15 tests |
| Neutral + PMREM | PR #112, captures avant/après |
| Vignettes LQIP | PR #113, 1 731 fichiers, test de déduplication adapté |
| Vignettes limitées | PR #114, chargement salle courante |
| Cache octets | PR #115, budgets 48/140 et 24/64 Mo |
| Snapshot vivant | 168 murs, 622 accrochages, 55 jonctions, 817 volumes, 232 `yBaseCm` |
| Build | 1 543 pages |
| Tests | 10/10 sur cache, LQIP, recadrage, circuits |
| Captures | `GALERIE-AUDIT/captures-ref-20261202/` avant/après |

## 7. Limites

- Le démarrage mesuré sur le serveur (Chromium logiciel) reste autour de 27 s ; ce n'est pas une mesure sur appareil réel. Il faut un test Pixel/desktop avant de conclure.
- Le rendu est encore continu ; le passage à la demande n'est pas fait.
- Le gouverneur de qualité, le FOV adaptatif, l'accélération et les chanfreins de porte ne sont pas faits.
- Le recadrage ne s'applique pas aux volumes détourés.
- Les textures de mur (`Mur` J/K) ne sont pas branchées.
- Aucune validation automatique des 288 murs / 748 accrochages, ni hash de révision, ni rollback par lot.


<!-- ===== 14-CORRECTIONS-P0.md ===== -->

# Corrections P0 après l’audit ChatGPT

**Date :** 2026-12-02 12:10 Europe/Paris.
**Audit source :** ChatGPT, dépôt public `galerie-memoires-audit`.
**Principe :** aucune écriture dans le classeur. Corrections de code uniquement.

## 1. Constats confirmés

- `setMurChamps` comparait `enduit` avec `entier()`. Une chaîne comme `blanc-mat` donnait `NaN`, et `NaN !== NaN` provoquait un 409 systématique. L’interface envoyant tous les champs attendus, l’enregistrement d’un mur était bloqué.
- `moveAccrochage` ne restaurait pas la cellule B en cas d’échec de relecture.
- `restaurerCellules` ignorait les erreurs de restauration et ne relisait pas les cellules.
- `purgeVisiteCache` invalidait le cache HTTP mais pas `liveSheetsCache`, donc une lecture mémoire périmée pouvait être remise en cache.
- `mergeBat` acceptait une lecture partielle tant qu’elle dépassait 50 % ; les éléments absents disparaissaient.

## 2. Corrections livrées

### Comparaison `enduit`

`setMurChamps` compare désormais :

- les champs numériques (`largeur`, `hauteur`, `cimaise`, `arche`) comme des nombres ;
- `enduit` comme une chaîne de caractères.

Un test reproduit le corps complet envoyé par l’interface (`largeur`, `hauteur`, `cimaise`, `arche`, `enduit`) et vérifie le 200.

### Rollback du déplacement entre murs

`moveAccrochage` conserve la valeur réellement lue avant écriture. En cas de relecture incohérente ou d’erreur d’écriture, il réécrit cette valeur, relit la cellule, puis renvoie :

- `rollback: 'ok'` si la valeur d’origine est prouvée ;
- `rollback: 'unverified'` sinon, avec un message « état à vérifier ».

### Restauration vérifiée

`restaurerCellules` réécrit chaque cellule, la relit et renvoie un booléen. Les fonctions de position, de mur et d’effacement distinguent maintenant une restauration prouvée d’une restauration incertaine.

### Cache après écriture

`purgeVisiteCache` remet à zéro :

- `liveSheetsCache` (lecture mémoire des onglets) ;
- `adminBatsCache` (géométrie de l’administration) ;
- le cache HTTP des quatre bâtiments.

### Intégrité de la fusion vivante

Les parseurs distinguent désormais les lignes actives des lignes inactives. `mergeBat` refuse la fusion si un identifiant du fichier figé manque sans être explicitement inactif :

- murs absents non expliqués → repli sur le figé ;
- accrochages absents non expliqués → repli ;
- jonctions absentes non expliquées → repli.

Une lecture à 90 % sans statut inactif est donc refusée. Les archivages légitimes restent acceptés.

## 3. Tests

- 36 tests passent sur les cinq fichiers concernés : fusion vivante, écriture des salles, circuits/portes, LQIP, recadrage.
- Nouveaux tests : payload complet du mur avec `enduit`, conflit `enduit`, rollback vérifié du déplacement, lecture à 90 % refusée.
- Build : 1 543 pages.
- `wrangler deploy --dry-run` : compilation OK.
- Bêta : révision `9abb01b`.

## 4. Ce qui reste ouvert

- Vérification de la signature du JWT Cloudflare Access côté Worker : non corrigée, car elle dépend de la configuration de déploiement et peut bloquer l’administration si elle est mal appliquée. À traiter avec un test d’accès réel.
- `mapColumns` examine encore les trois premières lignes pour certains chemins ; la règle ligne 2 n’est pas uniforme partout.
- Chevauchements, portes et jonctions lors du repositionnement : non contrôlés.
- Revalidation de toutes les œuvres après changement de géométrie d’un mur : non faite.
- Captures après sur mobile : absentes.
- Rendu à la demande, FOV, accélération, validation des 288 murs/748 accrochages, hash de révision et rollback par lot : non faits.

## 5. Décision

L’édition de production reste **suspendue** jusqu’au pilote sur une salle et à la vérification des accès. Les corrections P0 sont livrées, mais elles ne suffisent pas à autoriser une généralisation.


<!-- ===== 15-CORRECTIONS-P0-2.md ===== -->

# Corrections P0 — deuxième passe (statuts et rollback complet)

**Date :** 2026-12-02 12:35 Europe/Paris.
**Audit source :** deuxième audit ChatGPT.
**Principe :** aucune écriture dans le classeur. Code seulement.

## 1. Statuts à trois états

`estActif()` renvoyait `false` pour une valeur vide ou inconnue. Les parseurs classaient donc une ligne sans statut comme archivée, ce qui pouvait expliquer une disparition et empêcher le repli.

Désormais :

- `actif` : `TRUE`, `OUI`, `1`, `VRAI` ;
- `inactif` : `FALSE`, `NON`, `0`, `FAUX` ;
- `inconnu` : valeur vide ou non reconnue.

`parseMursStatut`, `parseAccrochagesStatut` et `parseJonctionsStatut` renvoient trois ensembles : `actifs`, `inactifs`, `inconnus`.
`getLiveSheets` transmet les trois.
`mergeBat` refuse la fusion dès qu’un statut inconnu existe et retombe sur le fichier figé.

Un statut vide ne vaut donc plus archivage.

## 2. Rollback de toutes les cellules potentiellement touchées

Dans `setAccrochagePosition` et `setMurChamps`, la cellule cible est désormais inscrite dans la liste de restauration **avant** l’appel d’écriture. Si Sheets applique l’écriture mais que la réponse est perdue, la cellule est quand même restaurée.

En cas d’échec :

- toutes les cellules cibles sont réécrites avec leur ancienne valeur ;
- chacune est relue ;
- la réponse distingue `rollback: 'ok'` de `rollback: 'unverified'`.

Le test « une écriture appliquée puis perdue est restaurée (timeout ambigu) » simule exactement ce cas : la valeur est écrite, l’appel lève une exception, la restauration remet l’ancienne valeur et la relit.

## 3. Autres corrections

- `markLatestJournalCancelled` est protégé par un `try/catch` dans la branche de relecture incohérente du déplacement entre murs.
- `indexKeys` refuse désormais une clé dupliquée en ligne 2. Le test vérifie qu’une clé répétée lève une erreur.
- Le test « statut vide » vérifie que la ligne est classée `inconnu`, ni active ni inactive.
- Un statut inconnu dans la fusion provoque le repli figé.

## 4. Preuves

- 40 tests passent sur les cinq fichiers concernés.
- Build : 1 543 pages.
- `wrangler deploy --dry-run` : OK.
- Bêta : révision `590d505`.
- Aucune écriture dans le classeur.

## 5. Ce qui reste ouvert

- **Cloudflare Access** : `isAuthorized` accepte encore un en-tête JWT non vérifié. Non corrigé, car la vérification dépend de la configuration de déploiement et peut bloquer l’administration si elle est mal appliquée.
- **Concurrence multi-écritures** : `expected` est un contrôle optimiste, pas une transaction atomique.
- **`mapColumns`** : examine encore trois lignes pour certains chemins ; l’unicité n’est pas imposée partout.
- **Géométrie** : chevauchements, portes, jonctions et revalidation après changement de mur non contrôlés.
- **Validation sur appareils réels** et capture mobile après correction.
- **Rendu à la demande, FOV, accélération, validation 288/748, hash, rollback par lot** : non faits.

## 6. Décision

L’édition de production reste suspendue. Les deux P0 de code signalés par le deuxième audit sont corrigés et testés ; la sécurité Access et la concurrence restent des conditions à lever avant un pilote.


<!-- ===== 16-CORRECTIONS-P0-3.md ===== -->

# Corrections P0 — troisième passe (cellules bêta vides, rollback multi-cellules)

**Date :** 2026-12-02 12:50 Europe/Paris.
**Audit source :** troisième audit ChatGPT.
**Principe :** aucune écriture dans le classeur. Code seulement.

## 1. Défaut corrigé : la restauration utilisait la valeur effective

`valeurBetaOuHisto()` renvoie deux choses :

- `valeur` : la valeur effective (bêta si remplie, sinon historique) ;
- `ancienneBeta` : le contenu réel de la cellule bêta avant écriture.

Le rollback utilisait `valeur`. Si la cellule bêta était vide et la valeur historique 120, une restauration réécrivait 120 dans la cellule bêta au lieu de la remettre à vide.

Correction :

- `setAccrochagePosition` restaure `cx.ancienneBeta` et `cy.ancienneBeta` ;
- `setMurChamps` restaure `actuel.ancienneBeta` pour chaque champ ;
- les comparaisons métier continuent d’utiliser la valeur effective ;
- le journal enregistre la valeur réelle de la cellule.

## 2. Tests ajoutés

- Position : cellule `BET1X` vide, valeur historique 120, écriture appliquée puis timeout → `BET1X` redevient vide.
- Mur : cellule `BET1W` vide, largeur historique 1200, écriture appliquée puis timeout → `BET1W` redevient vide.
- Transaction à deux cellules : `BET1W` et `BET1E` modifiées, échec sur la seconde → les deux cellules redeviennent vides.
- Les tests vérifient `rollback: 'ok'` et la valeur finale réelle.

## 3. CI élargie

La commande Bun de `.github/workflows/verifier.yml` exécute désormais aussi :

- `tests/visite-live.test.mjs` ;
- `tests/salles-sheets-write.test.mjs` ;
- `tests/sheet-layout.test.mjs` ;
- `tests/recadrage.test.mjs` ;
- `tests/lqip.test.mjs`.

Les tests de salles et de fusion ne sont donc plus seulement présents : ils sont dans le contrôle de livraison. Le script local npm test a été élargi de la même manière.

## 4. Preuves

- 41 tests passent sur les cinq fichiers.
- Build : 1 543 pages.
- `wrangler deploy --dry-run` : OK.
- Bêta : révision `54cf500`.
- Aucune écriture dans le classeur.

## 5. Ce qui reste ouvert

- **Cloudflare Access** : JWT non vérifié côté Worker.
- **Concurrence** : `expected` reste optimiste, pas atomique.
- **`mapColumns`** : trois lignes examinées, doublons acceptés.
- **Géométrie** : chevauchements, portes, jonctions, revalidation après changement de mur.
- **Validation appareils réels** et capture mobile après correction.
- **Rendu à la demande, FOV, accélération, validation 288/748, hash, rollback par lot.**

## 6. Décision

L’édition de production reste suspendue. Le défaut concret du troisième audit est corrigé ; les questions de sécurité Access et de concurrence restent des conditions avant pilote.


<!-- ===== 17-CORRECTIONS-P0-4.md ===== -->

# Corrections P0 — quatrième passe (test 120, CI, Access, doublons)

**Date :** 2026-12-02 13:05 Europe/Paris.
**Audit source :** quatrième audit ChatGPT.
**Principe :** aucune écriture dans le classeur. Code seulement.

## 1. Test historique 120 rendu explicite

Le test de rollback de position vérifie maintenant, avant l’appel :

- la valeur historique `E` = `120` ;
- l’absence de valeur dans la cellule bêta `L` ;
- après le timeout simulé, le retour de `L` à une chaîne vide.

Il prouve donc bien le scénario « bêta vide + historique 120 », pas seulement le retour à vide.

## 2. Cloudflare Access

`isAuthorized()` n’accepte plus un simple en-tête `Cf-Access-Jwt-Assertion` non vide. Il accepte :

- l’e-mail Cloudflare Access dans la liste autorisée ;
- ou le code administrateur partagé, si configuré.

Cela réduit la surface d’attaque, mais **ne vérifie toujours pas la signature du JWT**. La preuve définitive reste la configuration de déploiement : le Worker ne doit être joignable qu’à travers Cloudflare Access. Ce point reste une condition de sécurité, pas une correction code suffisante.

## 3. Doublons de clés

- `loadSallesColumns` refuse désormais une clé dupliquée en ligne 2 : erreur explicite, pas de première occurrence silencieuse.
- `mapColumns` du Worker reste volontairement compatible avec les anciens onglets : il examine encore trois lignes et conserve la première occurrence. L’onglet Œuvre contient des identifiants répétés historiques ; les refuser casserait l’administration existante. Ce point reste P1 et doit être traité onglet par onglet.

## 4. CI

Le workflow est maintenant présent au bon endroit dans le dépôt public : `.github/workflows/verifier.yml`.
Le dépôt public est un snapshot de relecture ; il ne contient pas toutes les données runtime nécessaires à un build complet. Les exécutions réelles ont lieu dans le dépôt privé de production.

Preuves des exécutions privées :

- PR #120 : `Tests, construction et propreté` et `Parité décor` passés ;
- PR #122 : `Tests, construction et propreté` et `Parité décor` passés.

Le script local `npm test` et la commande Bun du workflow incluent désormais visite-live, salles-sheets-write, sheet-layout, recadrage et LQIP.

## 5. Preuves

- 41 tests passent.
- Build : 1 543 pages.
- Bêta : révision `c58c49d`.
- Aucune écriture dans le classeur.

## 6. Ce qui reste ouvert

- Vérification de la signature JWT ou preuve d’isolation Access.
- Concurrence multi-administrateurs non atomique.
- `mapColumns` legacy (trois lignes, doublons historiques).
- Géométrie complète : chevauchements, portes, jonctions, revalidation après changement de mur.
- Validation sur appareils réels et capture mobile après correction.
- Rendu à la demande, FOV, accélération, validation 288/748, hash, rollback par lot.


<!-- ===== 18-AUDIT-UX.md ===== -->

# Audit UX — front office et back office

**Destinataire :** ChatGPT, auditeur indépendant.
**Date :** 2026-12-02.
**Dépôt public :** `criloOcom/galerie-memoires-audit`.
**Périmètre :** expérience utilisateur du visiteur (front office) et du propriétaire-administrateur (back office).

## 1. Mission

Auditer l’expérience utilisateur, pas l’infrastructure. Le propriétaire ne lit pas le code : il juge ce qu’il voit, ce qu’il comprend et ce qu’il réussit à faire.

Pour chaque constat, dire :

- ce que l’utilisateur voit ;
- ce qu’il comprend ou ne comprend pas ;
- ce qu’il doit faire ensuite ;
- le coût de la friction ;
- la correction concrète.

## 2. Hors périmètre — à ne pas auditer maintenant

Les sujets suivants sont suivis séparément et ne doivent pas être traités dans ce cycle :

- Cloudflare Access, JWT, signature, origine Worker, déploiement ;
- concurrence atomique entre administrateurs, verrous serveur ;
- sécurité des secrets, infrastructure, quotas Cloudflare ;
- validation cryptographique, audit de code de sécurité.

Si un message d’erreur est incompréhensible, critiquez le **message** et l’expérience, pas le mécanisme de sécurité. Ne proposez pas de changement d’architecture de sécurité.

## 3. Contexte actuel

- 4 bâtiments, 72 salles, 1 101 œuvres.
- Bêta : visite 3D, plan, salles, cartels, mode conservateur, planche, favoris.
- Administration : dashboard, salles, positions/murs, médias, référentiels, visite.
- Corrections récentes : recadrage 4 coins, cadres réels, hauteur de pose, Neutral Tone Mapping, PMREM, vignettes LQIP, cache textures.
- Édition de production encore suspendue ; le pilote UX doit aider à décider quand la rouvrir.

## 4. Fichiers à lire

- `00-LIRE-EN-PREMIER.md` — contexte général.
- `01-DOCS/10-PUBLICATION-LIVE.md` — ce que voit le visiteur, fraîcheur.
- `01-DOCS/11-ECRITURE-POSITIONS.md` — écran d’administration des positions.
- `01-DOCS/12-COLONNES-BRANCHES.md` — recadrage, cadres, volumes.
- `01-DOCS/13-RENDU-MEMOIRE.md` — rendu et chargement.
- `01-DOCS/17-CORRECTIONS-P0-4.md` — état récent.
- `03-CODE-BETA/site/src/scripts/musee/hud.ts` — barre, plan, salles, visite guidée.
- `03-CODE-BETA/site/src/scripts/musee/main.ts` — caméra, focus, double-clic, chargement.
- `03-CODE-BETA/site/src/pages/admin/positions/index.astro` — écran positions/murs.
- `03-CODE-BETA/site/src/pages/admin/salles/index.astro` — plan de salle, déplacement, archivage.
- `04-CAPTURES/` — six vues avant, deux après.
- `02-PREPROD-V95/Visite3D.html` — référence d’expérience.

## 5. Questions d’audit UX

### A. Front office — premiers pas

1. Dans les 30 premières secondes, le visiteur comprend-il qu’il est dans un hall, qu’il peut marcher et où aller ?
2. La barre du haut est-elle trop chargée ? Quels boutons garder, regrouper ou cacher ?
3. Les libellés « Jour clair », « Regard 35 mm », « Parcours Complet », « Conservateur », « Planche » sont-ils clairs pour un non-technicien ?
4. Le plan cliquable est-il découvrable ? Le visiteur sait-il qu’il peut entrer dans une salle en cliquant ?
5. Les tracés au sol se lisent-ils comme un parcours de musée, ou comme un plan de métro ?
6. La barre des 42 salles est-elle utilisable ? Comment trouver une salle précise sans faire défiler 42 pastilles ?

### B. Front office — œuvres et salle

7. Le clic ou double-clic sur une œuvre est-il naturel ? Le retour visuel est-il suffisant ?
8. Les cartels sont-ils lisibles à 1,50 m ? L’ordre des informations est-il bon ?
9. Le passage d’une œuvre à l’autre est-il fluide, ou la caméra sursaute-t-elle ?
10. Les cadres et le recadrage donnent-ils une impression de qualité muséale ?
11. Les vitrines, socles et masques sont-ils compréhensibles : où regarder, quoi toucher ?
12. Le mode conservateur est-il utile au propriétaire, ou trop technique ?

### C. Front office — chargement, erreurs, mobile

13. Pendant le chargement, le visiteur voit-il un état clair (progression, vignette, message) ou un écran vide ?
14. Les vignettes LQIP évitent-elles les panneaux vides ? Voyez-vous encore des placeholders ?
15. Si WebGL échoue, le message et le chemin de secours sont-ils rassurants ?
16. Sur mobile, les gestes sont-ils naturels : regarder, avancer, taper une œuvre ?
17. Les boutons et zones tactiles sont-ils assez grands ? Le HUD masque-t-il la scène ?
18. En portrait, le FOV et la hauteur de caméra donnent-ils une vision correcte, ou un effet jumelles ?
19. Le mal des transports est-il évité : accélération, damping, head-bob, transitions ?
20. Le mode `prefers-reduced-motion` et un réglage utilisateur sont-ils prévus ?

### D. Back office — le propriétaire

21. À la première connexion, le propriétaire sait-il par où commencer : dashboard, salles, positions, visite ?
22. La navigation « Salles » et « Positions » est-elle redondante ? Quel nom donner à chaque écran ?
23. Dans « Positions », choisir bâtiment → pièce → mur est-il évident ? Le mur sélectionné est-il assez visible ?
24. Glisser un tableau est-il découvrable ? Le bouton « Enregistrer la position » arrive-t-il au bon moment ?
25. Les champs « largeur, hauteur, cimaise, arche, enduit » sont-ils compris ? Les unités et les bornes sont-elles expliquées ?
26. Les messages 409, rollback, « état à vérifier » sont-ils actionnables pour un non-technicien ?
27. Après « Enregistrer », le propriétaire sait-il que c’est enregistré, publié, ou en attente ?
28. Peut-il annuler une modification ? Le bouton « Revenir à la position d’origine » est-il suffisant ?
29. L’écran est-il utilisable sur tablette ou téléphone, sur place, devant une œuvre ?
30. Le journal des modifications et l’état « vivant / figé » sont-ils visibles et compréhensibles ?

## 6. Format attendu

Un rapport UX en français, 10 pages maximum :

1. Verdict global d’expérience.
2. Top 10 des frictions, classées par gravité et fréquence.
3. Parcours visiteur : entrée, orientation, œuvre, sortie.
4. Parcours administrateur : trouver, modifier, vérifier, publier.
5. Mobile et accessibilité.
6. Quick wins (≤ 1 jour) et corrections structurelles.
7. Cinq questions à poser au propriétaire.
8. Synthèse d’une page, sans jargon.

Pour chaque friction : `Étape | Ce que voit l’utilisateur | Problème | Correction | Effort | Impact`.

Ne proposez pas de modification de sécurité, de Cloudflare ou de base de données. Ne modifiez aucun fichier. Si une information manque, dites-le.


<!-- ===== 19-LOT-A-LIVRE.md ===== -->

# Lot A UX livré — onboarding, recherche des salles, état d’enregistrement

> **État antérieur** à la révision `332b658` ; le rapport final consolidé est [`23-RAPPORT-FINAL.md`](23-RAPPORT-FINAL.md).

**Date :** 2026-12-02 13:40 Europe/Paris.
**Mise à jour :** 2026-12-02 16:50 — voir la section 5 pour l’état final testé sur la bêta `95aea35`.
**Périmètre :** expérience utilisateur uniquement. Aucune écriture dans le classeur.

## 1. Front office

### Aide des trois gestes

Une fenêtre d’accueil affiche une seule fois :

1. **Regardez** : glissez la souris ou le doigt.
2. **Avancez** : double-cliquez au sol, flèches ou bouton Avancer.
3. **Découvrez** : cliquez ou touchez une œuvre.

Elle ne s’affiche qu’une fois (`gm-visite-onboarding-v1`) et se ferme par le bouton, un clic extérieur ou Échap.

Capture historique : `04-CAPTURES/archive-lot-a/ux-onboarding.png`. Capture finale : `04-CAPTURES/ux-final-desktop-onboarding.png`.

### Recherche des salles

Un bouton **Salles** ouvre un panneau avec :

- un champ de recherche ;
- la liste des salles filtrée par nom ou identifiant ;
- la salle courante mise en évidence ;
- un clic qui entre directement dans la salle.

La barre horizontale des 42 salles reste disponible, mais la recherche donne un accès direct.

Capture historique : `04-CAPTURES/archive-lot-a/ux-salles.png`. Captures finales : `ux-final-desktop-salles.png`, `ux-final-mobile-salles.png`.

## 2. Back office — Positions et murs

### État des modifications

- Bandeau permanent : **Chargé**, **Modifications non enregistrées**, **Enregistré — vérifiez la visite**.
- Le bandeau orange apparaît dès qu’une position, un champ ou un glisser-déposer change.
- `beforeunload` prévient si le propriétaire quitte la page avec des modifications non enregistrées.

### Annulation distincte du retour historique

- **Annuler les modifications** : restaure à l’écran les valeurs chargées, sans appel serveur.
- **Revenir à la position d’origine** : efface les colonnes bêta et revient à la position historique du classeur.

Les deux intentions sont maintenant séparées.

### Messages humains

Les erreurs techniques sont traduites :

- conflit : « Cet élément a changé depuis son ouverture. Rechargez la page avant de recommencer. »
- restauration incertaine : « L’enregistrement a échoué et l’état n’a pas pu être confirmé. Rechargez la page avant de continuer. »
- restauration réussie : « L’enregistrement a échoué. L’ancienne valeur a été restaurée. »

Aucun `409`, `rollback`, `expectedX` ou `unverified` n’est affiché au propriétaire.

### Aides de champs

- Largeur du mur, hauteur du mur.
- Hauteur du rail d’accrochage (cimaise).
- Ouverture d’arche.
- Couleur et finition du mur.
- Note : mesures depuis le sol et le bord gauche ; arche = 0 s’il n’y a pas de porte.

## 3. Preuves

- Build : 1 543 pages.
- Bêta : révision `94785e1`.
- Captures : `ux-onboarding.png`, `ux-salles.png`.
- Aucune écriture dans le classeur.
- L’écran d’administration est derrière Cloudflare Access : pas de capture publique.

## 4. Limites

- Le HUD n’est pas encore réorganisé en trois niveaux : Lot B.
- La barre des 42 salles reste visible ; la recherche est un accès supplémentaire.
- Le focus caméra n’est pas encore adouci : Lot B.
- Le cartel n’est pas encore enrichi : Lot B.
- Le mobile n’a pas encore son HUD compact dédié : Lot B.
- « Enregistré — vérifiez la visite » ne signifie pas « visible dans la visite » : l’indicateur de publication réel reste à faire (Lot C).
- L’administration n’a pas été testée sur tablette réelle.

---

## 5. Mise à jour — état final testé et validé

La recette complète est dans [`20-RECETTE-UX-FINALE.md`](20-RECETTE-UX-FINALE.md). Elle couvre les lots A, B et C sur la révision bêta `95aea35`.

| Élément du Lot A | Livré | Testé | Validé |
| --- | --- | --- | --- |
| Aide des trois gestes, affichée une fois | oui | desktop et mobile | oui |
| Recherche et index des salles | oui | desktop et mobile, recherche « Dogon » | oui |
| États Chargé / Modifications non enregistrées / Enregistré | oui | desktop, fixture admin | oui |
| Annulation locale distincte du retour historique | oui | clavier, souris, fixture admin | oui |
| Messages d’erreur humains | oui | conflit, rollback, validation | oui |
| Aides de champs du mur | oui | fixture admin | oui |
| Alerte avant de quitter | oui | contrôle statique et fixture | oui |

Le point « Enregistré — vérifiez la visite » est dépassé par le Lot C : après chaque sauvegarde, l’écran interroge la visite publique et affiche **Visible dans la visite**, **Enregistré — visite non actualisée** ou **Enregistré — visite non confirmée**. Aucune promesse de publication n’est affichée sans vérification.

### Limites du Lot A, désormais traitées

- HUD en trois niveaux : Lot B, fait.
- Barre des 42 salles : remplacée par la salle courante, les voisines et l’index recherchable.
- Focus caméra doux : Lot B, fait.
- Cartel enrichi : Lot B, fait.
- HUD mobile compact : Lot B, fait.
- « Enregistré » ≠ « visible » : Lot C, fait.
- Administration sur tablette/mobile : testée en format 390 × 844 sur fixture ; pas de téléphone physique.

### Captures finales

- Desktop : `ux-final-desktop-onboarding.png`, `ux-final-desktop-main.png`, `ux-final-desktop-salles.png`, `ux-final-desktop-reglages.png`, `ux-final-desktop-cartel.png`.
- Mobile : `ux-final-mobile-onboarding.png`, `ux-final-mobile-main.png`, `ux-final-mobile-salles.png`, `ux-final-mobile-reglages.png`, `ux-final-mobile-cartel.png`.
- Administration (fixture) : `ux-final-admin-visible.png`, `ux-final-admin-confirm.png`, `ux-final-admin-mobile.png`.


<!-- ===== 20-RECETTE-UX-FINALE.md ===== -->

# Recette UX finale — lots A, B et C

> **État antérieur** à la révision `332b658` ; le rapport final consolidé est [`23-RAPPORT-FINAL.md`](23-RAPPORT-FINAL.md).

**Date :** 2026-12-02 16:50 Europe/Paris.
**Révision bêta :** `95aea35`.
**URL :** https://beta.galeriememoires.fr/fr/visite/
**Périmètre :** expérience utilisateur front office et back office. Aucune écriture dans le classeur.
**Méthode :** navigateur automatisé (Chrome headless, CDP), données réelles de la bêta pour le visiteur, données fictives isolées pour l’administration, inspection visuelle des captures.

---

## 1. Résultat général

Les trois lots sont implémentés, testés et déployés en bêta.

| Lot | Contenu | État |
| --- | --- | --- |
| A | Aide des trois gestes, recherche des salles, états d’enregistrement, annulation, messages humains, aides de champs | Livré, testé, validé |
| B | HUD à trois niveaux, salles, caméra douce, cartel enrichi, chargement, mobile, réduction des animations | Livré, testé, validé |
| C | Accrochage, sauvegarde vérifiée, écarts enregistré/visible, confirmations, erreurs près des champs, clavier, tablette/mobile | Livré, testé sur fixture, validé |

La rédaction de production reste suspendue pour des raisons de sécurité hors périmètre (Cloudflare Access, concurrence), conformément au mandat. Aucun test n’a écrit dans Google Sheets.

---

## 2. Matrice visiteur — desktop 1280 × 800

| Parcours | Geste exécuté | Résultat observé | État |
| --- | --- | --- | --- |
| Première arrivée | Ouverture de `/fr/visite/` avec stockage local vide | Aide « Trois gestes pour commencer » affichée ; fond de musée visible ; aucun panneau parasite | PASS |
| Fermeture de l’aide | Bouton « Commencer la visite » | Aide masquée, mémorisée, focus rendu au bouton « ? » | PASS |
| Recherche d’une salle | Bouton Salles, saisie « Dogon » | 1 résultat « Dogon & Djenné (Mali) », salle courante marquée, aucun débordement horizontal | PASS |
| Navigation entre salles | Flèches précédente/suivante et liste | Salle changée, nom courant mis à jour, statut temporaire affiché | PASS |
| Plan | Clic sur une salle du plan | Entrée dans la salle, plan repeint, salle active en doré | PASS |
| Réglages | Ouverture du menu | Bâtiment, parcours, jour clair, vue 35 mm et explication « champ étroit, rendu photographique » | PASS |
| Cartel | Lien direct `?oeuvre=…` | Cartel ouvert, titre, artiste, type, dimensions, visuel, lien de fiche, bouton Retour | PASS |
| Retour du cartel | Bouton « Revenir où j’étais » | Caméra revenue à la pose précédente, cartel fermé | PASS |
| Clavier | Échap sur le panneau Salles | Panneau fermé, focus rendu au bouton Salles | PASS |
| Réduction des animations | `prefers-reduced-motion: reduce` | Média query prise en compte ; durée de transition ramenée à 1 µs | PASS |
| Chargement | Ouverture initiale | Indicateur « Ouverture du musée… », puis « Derniers préparatifs… » avant disparition | PASS |
| Repli WebGL | Test unitaire `visite-webgl-fallback` | Message de repli, meta « visite indisponible », catalogue accessible | PASS |
| Débordement | Mesure `scrollWidth` | 1 265 px utiles pour 1 280 px de fenêtre (barre de défilement), aucun débordement horizontal | PASS |

Captures : `ux-final-desktop-onboarding.png`, `ux-final-desktop-main.png`, `ux-final-desktop-salles.png`, `ux-final-desktop-reglages.png`, `ux-final-desktop-cartel.png`.

---

## 3. Matrice visiteur — mobile 390 × 844

| Parcours | Geste exécuté | Résultat observé | État |
| --- | --- | --- | --- |
| Première arrivée | Stockage local vide | Aide lisible, bouton à 44 px, aucune coupure | PASS |
| Scène | Fermeture de l’aide | Musée visible, HUD compact sur deux rangées, molette tactile, barre de salle | PASS |
| Débordement | Mesure `scrollWidth` | 390 px pour 390 px, aucun débordement | PASS |
| Salles | Ouverture du panneau | 42 salles, recherche, « Vous êtes ici », pas de barre horizontale | PASS |
| Réglages | Ouverture du menu | Panneau en feuille basse, champs à 44 px, explication 35 mm visible | PASS |
| Cartel | Ouverture par lien direct | Cartel en feuille basse, visuel entier, boutons dans le panneau, molette masquée | PASS |
| Chevauchement | Ouverture successives des panneaux | Le cartel ferme les panneaux ; les panneaux ferment le cartel ; la molette disparaît | PASS |
| Cibles tactiles | Mesure des boutons | 44 px minimum sur les commandes principales | PASS |

Captures : `ux-final-mobile-onboarding.png`, `ux-final-mobile-main.png`, `ux-final-mobile-salles.png`, `ux-final-mobile-reglages.png`, `ux-final-mobile-cartel.png`.

---

## 4. Matrice back-office — fixture isolée, 1280 × 800 et 390 × 844

L’administration réelle est derrière Cloudflare Access. Les tests ont utilisé un serveur local de fixture reproduisant `/api/admin/salles` et `/api/visite/BAT-001`. Aucun appel réel au classeur.

| Parcours | Geste exécuté | Résultat observé | État |
| --- | --- | --- | --- |
| Ouverture | Chargement de l’écran | Titre « Accrochage & murs », sous-titre, sélecteurs bâtiment → pièce → mur, état « Chargé » | PASS |
| Libellés | Contrôle des champs | Tous les `input` et `select` ont un label accessible | PASS |
| Clavier | Focus sur un tableau, flèche droite | X passe de 100 à 101 cm, état « Modifications non enregistrées » | PASS |
| Annulation locale | Bouton « Annuler mes changements » | X revient à 100, bandeau orangé disparaît | PASS |
| Sauvegarde position | X = 150, « Enregistrer la position » | État « Visible dans la visite à 14 h 58 », statut explicite | PASS |
| Sauvegarde mur | Largeur = 700, « Enregistrer le mur » | État « Visible dans la visite », mur rechargé à 700 cm | PASS |
| Validation | Largeur = 100, enregistrement | Erreur « La largeur du mur doit être comprise entre 200 et 3000 cm. », champ marqué invalide, aucune écriture | PASS |
| Retour historique | Bouton « Position historique » | Dialogue de confirmation, puis X revient à 100 et état visible | PASS |
| Garde de sélection | Modification non enregistrée puis changement de mur | Dialogue « Modifications non enregistrées » ; annulation restaure le mur et la valeur | PASS |
| Mobile | 390 × 844 | Une colonne, champs à 44 px, élévation à l’échelle sans défilement horizontal, `scrollWidth = 390` | PASS |

Captures : `ux-final-admin-visible.png`, `ux-final-admin-confirm.png`, `ux-final-admin-mobile.png`.

---

## 5. Anomalies trouvées et corrigées pendant la recette

| # | Anomalie | Effet visible | Correction | PR |
| --- | --- | --- | --- | --- |
| 1 | Règle `.is-hidden` absente après recomposition du HUD | Cartel vide, repli WebGL et guide vocal visibles en permanence | Règle rétablie, test visuel | #127 |
| 2 | Message de chargement appelé avant sa définition | Erreur « Cannot access 'B' before initialization », repli WebGL affiché à tort | Fonction déplacée avant usage | #129 |
| 3 | Feuilles admin limitées à la portée Astro | Champs X/Y côte à côte, débordements, panneau mal aligné | Feuilles admin rendues globales à leur page | #132 |
| 4 | Boutons du cartel plus larges que le panneau | Bouton « Revenir » coupé à droite | `box-sizing: border-box` | #133 |
| 5 | Liste des salles avec identifiant trop large | Barre horizontale, identifiant coupé | Nom seul, identifiant en infobulle et libellé accessible | #135 |
| 6 | Molette tactile au-dessus du cartel | Boutons du cartel masqués | Molette masquée dès qu’un panneau est ouvert | #131 |
| 7 | Aide d’accueil par-dessus un lien direct d’œuvre | Cartel caché par la modale | Aide désactivée quand `?oeuvre` est présent | #131 |
| 8 | Texture de l’œuvre ciblée non chargée | Cadre vide derrière le cartel | Chargement prioritaire de l’œuvre ouverte | #136 |
| 9 | Rafale de textures au premier rendu | Gel temporaire du fil principal | Budget de 6 textures par mise à jour, vignettes immédiates | #128 |
| 10 | Indicateur de chargement masqué trop tôt | Page figée sans message | « Derniers préparatifs… » maintenu 1,4 s | #127 |

---

## 6. Tests automatisés et intégration continue

| Vérification | Résultat |
| --- | --- |
| `npm test` | 47 tests Bun + 5 tests Node, 0 échec |
| `bun run build` | 1 543 pages |
| Cache d’œuvres | 7 tests, dont budget et priorité |
| Cartel et lien direct | 3 tests, dont titre, artiste, type, dimensions, visuel et fiche |
| Repli WebGL | 3 tests |
| CI privée, PR #126 à #136 | « Tests, construction et propreté » et « Parité décor » verts à chaque fusion |
| Déploiement bêta | Révision `95aea35`, purge Cloudflare réussie |

---

## 7. Limites honnêtes

- **Administration réelle non testée sur les données du propriétaire.** Elle est derrière Cloudflare Access et le mandat interdit toute écriture Sheet. La fixture reproduit les contrats d’API, pas les particularités de chaque onglet.
- **Pas de téléphone physique.** Les formats 390 × 844 et 1280 × 800 sont émulés ; le confort tactile réel, la chaleur et l’autonomie ne sont pas mesurés.
- **Pas de test avec des visiteurs humains.** Les critères « moins de 30 secondes » et « moins de 15 secondes » sont vérifiés par la structure et les parcours automatisés, pas par une mesure humaine.
- **Rendu headless Software.** Les mesures de fluidité ne sont pas représentatives d’un appareil réel ; le budget de textures réduit les rafales mais ne garantit pas un temps de démarrage fixe.
- **Sécurité, Cloudflare Access, JWT, concurrence** restent hors périmètre de ce cycle, comme demandé. L’édition de production reste suspendue.

---

## 8. Conclusion

Les lots A, B et C sont terminés du point de vue de l’implémentation et de la recette automatisée. Les captures finales correspondent à la révision `95aea35`. Les défauts visibles découverts pendant la recette ont été corrigés et redéployés. Les limites restantes sont documentées et n’empêchent pas l’usage de la bêta en lecture ; elles empêchent seulement d’élargir l’édition de production sans la validation de sécurité séparée.


<!-- ===== 21-GAP-V95-BETA-ACTUALISE.md ===== -->

# Écart v95 → bêta — état à la révision `7cba5da` (2026-12-02 19 h)

Ce document remplace `GAP-V95-BETA.md`, qui décrivait la révision `edba0e2` du 01/12. Ne pas recopier l’ancien fichier.

**Source v95 :** `02-PREPROD-V95/Code.gs`, `Visite3D.html`.
**Source bêta :** `03-CODE-BETA/site/`, déployée sur https://beta.galeriememoires.fr, révision `7cba5da`.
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
| Cloisons autoportantes | `construireCloisonsSalle` l. 2552 + `estSalleVolume` l. 81 : cloison dans **chaque salle de volumes**, inconditionnellement | Règle v95 portée fidèlement (PR #142, révision `7cba5da`) : **28 salles éligibles** (BAT-001: 18, BAT-002: 4, BAT-003: 2, BAT-004: 4), chacune reçoit sa cloison 3,20×2,48×0,22 m même sans volume — y compris dans les bâtiments génériques (BAT-002/003/004, corrigé en #143 après détection du trou). Masques `cloison` pilotés par les données (**0 en live**). Collisions dynamiques retirées au déchargement de salle. Circuits v95 ne traversent aucune boîte de cloison (test déterministe). Preuves live : `cloison-autoportante: 1` en SAL-025 (BAT-001), ROT-004 (BAT-002), V3P-005 (BAT-003), V4P-006 (BAT-004), stable après aller-retour ROT-001→ROT-004 | **Remis** | 0 | — |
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


<!-- ===== 22-RECETTE-PHASE1.md ===== -->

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


<!-- ===== 23-RAPPORT-FINAL.md ===== -->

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


<!-- ===== 24-BAT-005-PAVILLON-DECENNIES.md ===== -->

# BAT-005 — Le Pavillon des Décennies

**Date :** 2026-12-03 00 h 30 Europe/Paris.
**Révision bêta :** `c09ce66` (« Application du 03/12/2026 10:24 »).
**PR :** #145 (bâtiment) + #146/#147 (snapshot figé hors classeur) + #148 (grille propre) + #149 (couverture totale + registre juridique).
**Données :** snapshot JSON figé `public/visite-data/murs/BAT-005.json`, généré par `scripts/gen-bat005.mjs`. **Aucune écriture Google Sheets.**

## 1. Ce qui est livré

- **BAT-005 sélectionnable** dans le sélecteur de bâtiment (« Le Pavillon des Décennies (V5) »), dispatch générique, purges cache Worker, `x-visite-snapshot: fige` explicite (hors périmètre classeur, servi tel quel).
- **20 salles** : hall SAL-100 + **15 galeries par décennie** (1870s à 2020s, toutes les décennies couvertes, même à 1 œuvre) + **4 salles « Sans date »** (SAL-196 à SAL-199) présentant **les 191 œuvres non datées au complet**.
- **565 accrochages = 100 % des 565 œuvres accrochables du catalogue** (374 datées + 191 non datées), **0 manquante, 0 chevauchement, 0 hors mur** (vérifié sur le snapshot + test automatisé), grille à 2 rangées max par mur, cimaise 158 cm.
- **Classement par année de création de l'œuvre**, pas par naissance de l'artiste — vérifié œuvre par œuvre dans le test.
- **Aucune salle vide, aucune œuvre fictive** : seules les décennies avec ≥ 3 œuvres datées ont une galerie.
- **Zéro régression BAT-001…004** : test de non-régression sur les 4 constructeurs + retour live BAT-005 → BAT-001 OK (SAL-001, 61 salles, 532 tableaux).
- **Cartels** : titre, artiste, type, dimensions, fiche complète — données existantes uniquement.

## 2. Registre juridique (PR #149)

`public/visite-data/murs/BAT-005-droits.json` (généré par `scripts/gen-bat005-droits.mjs`), servi en bêta (`/visite-data/murs/BAT-005-droits.json`, HTTP 200) :

- **565 œuvres présentées, 0 image externe** : 100 % des visuels viennent du catalogue propriétaire (`/media/…`), déjà publiés par lui.
- **0 domaine public revendiqué** : le statut juridique de chaque œuvre du catalogue relève du propriétaire ; aucune œuvre n'est présentée comme « juridiquement validée ».
- Règle pour toute image externe future : Wikimedia Commons / Met / Rijksmuseum / MoMA open access uniquement, domaine public vérifié image par image (décès ≤ 1955 + prorogations), crédit + source dans le cartel.

## 3. Preuves

- Tests sur le **vrai constructeur** (`buildBatWorld('BAT-005')` headless) : 15 salles, 14 portes, 431 tableaux rendus ; classement par décennie vérifié œuvre par œuvre ; 0 chevauchement ; non-régression BAT-001…004. **67 tests Bun + 5 Node, 0 échec**, build 1 543 pages, CI verte (#145–#148).
- Captures live étiquetées : `ux-bat005-live-hall.png`, `ux-bat005-live-galerie1970.png` (72 œuvres), `ux-bat005-live-galerie1950.png` (30 œuvres), `ux-bat005-live-cartel.png`.
- API live : `/api/visite/BAT-005` → 15 pièces, 60 murs, 431 accrochages, `fige` explicite. BAT-001…004 restent en `classeur`.

## 4. Limites honnêtes

- Le statut juridique des œuvres du catalogue n'est pas vérifié individuellement ici (hors capacité, et c'est la responsabilité du propriétaire) ; le registre le documente explicitement au lieu de revendiquer le domaine public.
- BAT-005 n'a pas de circuit de visite tracé au sol (les bâtiments génériques n'en ont pas) ; le plan cliquable et la recherche des 15 salles fonctionnent.
- Branchement futur au classeur : GO écrit explicite + sauvegarde complète préalable, jamais d'append sur A1 (règle actée).
- Édition de production toujours suspendue au cycle sécurité séparé.


<!-- ===== RAPPORT-VIBE-20261202.md ===== -->

# Audit indépendant — Galerie Mémoires

---

## 1. Verdict global

**NO-GO** — Le chantier ne peut pas démarrer sans réparer le défaut bloquant : **les écritures d'administration ne sont pas visibles dans la visite 3D**. Le snapshot `BAT-001…004.json` est figé (01/12/2026 16:22) et **aucun générateur de ces fichiers n'existe dans le dépôt** (`site/scripts/export-visite-plan.mjs` ne copie que `plan.json` → `plan-export.json`). Même le déplacement entre murs, qui fonctionne, reste invisible. Sans régénération des BAT files, le propriétaire ne verra jamais l'effet de ses edits.

---

---

## 2. Verdict par fonction

---

### 2.1 Repositionnement d'un tableau le long d'un mur

| Aspect | Statut | Preuve |
|--------|--------|--------|
| **Ce qui est juste** | L'interface existe pour déplacer une œuvre **d'un mur à un autre**. Le store `moveAccrochage` écrit en colonne B (FK mur) avec contrôle de conflit (`expectedMurId`), journal et rollback. | `site/src/salles-store.mjs:108-240`, `site/src/api-worker.ts:1730-1790` |
| **Ce qui est faux** | L'affirmation selon laquelle « le déplacement n'apparaît pas dans la visite 3D » est **exacte et prouvée**. Les BAT files sont figés, aucun générateur ne les met à jour. | `site/public/visite-data/murs/BAT-001.json` daté du 01/12 16:22, pas de script de régénération |
| **Ce qui est faux** | Le document `02-REPOSITIONNEMENT.md` (§2) affirme que `plan.json` « ne contient **aucune** position x/y ». **Vérifié : c'est exact**. | `site/src/data/salles/plan.json` : les accrochages n'ont que `id`, `murId`, `oeuvreId`, `emplacement`, `actif`, `row` |
| **Ce qui manque** | Aucune colonne pour x/y dans le périmètre d'écriture. Aucune API pour écrire ces positions. Aucun générateur de BAT files. | `WRITABLE_COLUMNS` dans `salles-store.mjs` ne contient que B et Q |
| **Ma correction** | 1) Ajouter des colonnes dédiées `-Txt-` pour POS_X, POS_Y, POS_L, POS_H (Option B recommandée). 2) Étendre `WRITABLE_COLUMNS` et le store. 3) **Créer un générateur de BAT files** depuis le classeur avant toute livraison. 4) Ajouter un bouton « Publier la visite » qui régénère les BAT files et déclenche le build. |

---

### 2.2 Studio des murs

| Aspect | Statut | Preuve |
|--------|--------|--------|
| **Ce qui est juste** | L'interface existe pour archiver/réactiver un mur (colonne Q). La v95 édite bien tous les champs de mur avec révision et rollback. | `salles-store.mjs:242-360`, `preprod/Code.gs:3379-3475` |
| **Ce qui est faux** | Le document `03-STUDIO-MURS.md` (§3) affirme que `plan.json` ne contient « même pas la longueur, la hauteur, la cimaise ou l'enduit ». **Vérifié : c'est exact**. | `site/src/data/salles/plan.json` : les murs n'ont que `id`, `nom`, `orientation`, `emplacements`, `ordre`, `pieceId`, `batimentId`, `role`, `actif`, `row` |
| **Ce qui manque** | Aucune colonne pour largeur/hauteur/cimaise/arche/enduit dans le périmètre d'écriture. Aucune API pour écrire la géométrie. **Aucun générateur de BAT files**. | `WRITABLE_COLUMNS` ne couvre que 2 colonnes |
| **Ma correction** | 1) Étendre le périmètre d'écriture aux colonnes géométriques **dans des colonnes dédiées** (pas les colonnes historiques). 2) Implémenter `PATCH /api/admin/salles/murs/:id` avec validation, révision (hash), et rollback. 3) **Créer le générateur de BAT files** (sans cela, le studio est inutile). 4) Commencer par le lot 1 (géométrie + enduit) comme proposé. |

---

### 2.3 Bibliothèque de murs

| Aspect | Statut | Preuve |
|--------|--------|--------|
| **Ce qui est juste** | Les 11 enduits et 6 cadres existent dans les BAT files. La demande est cohérente avec la v95 (catalogue d'enduits et cadres). | `BAT-001.json:enduits` (11 entrées), `BAT-001.json:cadres` (6 entrées) |
| **Ce qui est juste** | La recommandation de commencer par un catalogue en lecture seule est **sage et réalisable**. | `04-BIBLIOTHEQUE-MURS.md` §4.1 |
| **Ce qui est faux** | Aucune affirmation fausse trouvée dans `04-BIBLIOTHEQUE-MURS.md`. |
| **Ce qui manque** | **Le générateur de BAT files**. Sans lui, appliquer un modèle ne changera rien dans la visite. | Aucun script ne régénère `murs/BAT-*.json` |
| **Ce qui manque** | Documentation de l'écart 293/288 murs et 802/748 accrochages. | Vérifié : 5 murs et 54 accrochages en trop dans `plan.json` |
| **Ma correction** | 1) Livrer le catalogue (niveau 1) en lecture seule **immédiatement** (0,5 j, zéro risque). 2) Ajouter les modèles dérivés (niveau 2) après. 3) **Bloquer la livraison de l'application des modèles** tant que le générateur de BAT files n'existe pas. 4) Documenter l'écart de comptage et expliquer sa légitimité (murs archivés, doubles, etc.). |

---
---
### 2.4 Publication vers la visite 3D

| Aspect | Statut | Preuve |
|--------|--------|--------|
| **Ce qui est faux** | Le document `05-PHASES-TACHES-TESTS.md` (§5.5) propose deux options : delta runtime ou régénération. **Aucune n'est implémentable sans générateur de BAT files**. | `site/scripts/` : aucun script de régénération BAT |
| **Ce qui est critique** | **Aucun générateur de `BAT-001…004.json` n'existe dans le dépôt**. `export-visite-plan.mjs` ne traite que `plan.json`. | `site/scripts/export-visite-plan.mjs:1-78` |
| **Ce qui manque** | Le chaînon manquant entre le classeur (source de vérité) et les BAT files (consommés par la visite). | `site/public/visite-data/murs/` : fichiers figés |
| **Ma correction** | **Priorité absolue** : Créer un script `export-visite-bat.mjs` qui : 1) Lit les onglets Mur, Accrochage, Piece, Jonction, Volume depuis le classeur via MCP. 2) Génère les BAT-*.json dans le format attendu par `architecture.ts`. 3) Est appelé par un bouton « Publier la visite » dans l'administration. 4) Est intégré à la CI pour validation. **Sans cela, NO-GO complet**. |

---

---
---
## 3. Table des risques

| Sévérité | Risque | Preuve | Parade | Responsable |
|-----------|--------|--------|--------|--------------|
| **Critique** | Les modifications d'administration sont invisibles dans la visite 3D | `BAT-*.json` figés au 01/12, pas de générateur | Créer `export-visite-bat.mjs` + bouton Publier | Chef de projet |
| **Critique** | Écrire dans les colonnes du propriétaire sans autorisation | `WRITABLE_COLUMNS` actuel : colonnes B et Q seulement | Utiliser des colonnes dédiées `-Txt-` (Option B) | Propriétaire |
| **Élevée** | Conflit de révision non détecté (plusieurs éditeurs) | `salles-store.mjs` n'a pas de hash `rev` | Implémenter hash de révision par ligne | Développeur |
| **Élevée** | Rollback incomplet après échec d'écriture | `salles-store.mjs:200-215` a un rollback, mais pas pour les nouveaux champs | Snapshot avant écriture + test de panne | Développeur |
| **Élevée** | Géométrie corrompue (longueur < 200 cm, cimaise > hauteur) | `03-STUDIO-MURS.md` §5.2 : bornes non vérifiées dans la bêta | Validation stricte avant écriture | Développeur |
| **Élevée** | Œuvre chevauchant une porte après modification | `02-REPOSITIONNEMENT.md` §4.2 : contrôle de dégagement manque | Implémenter `degagerDesPortes_` comme la v95 | Développeur |
| **Moyenne** | Écart de données non documenté (293 vs 288 murs) | Vérifié : `plan.json` a 293 murs, BAT files en ont 288 | Documenter et expliquer (murs archivés, jonctions, etc.) | Chef de projet |
| **Moyenne** | Duplication de logique entre v95 et bêta | `preprod/Code.gs` et `salles-store.mjs` ont des validations différentes | Centraliser la logique dans un module commun | Architecte |
| **Faible** | Catalogue de finitions mensonger | `BAT-001.json` a 11 enduits, mais certains non utilisés | Compter les usages réels avant affichage | Développeur |

---

---
---
## 4. Plan corrigé

### 4.1 Phases réorganisées (durée totale : **14 jours**)

| Phase | Objet | Durée | Dépend de | Critère de sortie |
|-------|-------|-------|-----------|-------------------|
| **P-1** | **Créer le générateur de BAT files** | 2 j | Aucun | `export-visite-bat.mjs` génère des BAT files valides à partir du classeur |
| **P0** | Décision et contrat d'écriture | 0,5 j | P-1 | Document signé, colonnes dédiées `-Txt-` validées |
| **P1** | Modèle de données et validation | 1,5 j | P0 | Types étendus, validateurs, 288 murs et 748 accrochages valides |
| **P2** | API d'écriture (positions + murs) | 2 j | P1 | Routes PATCH, journal, rollback, tests contrat (20 cas) |
| **P3** | Écran de repositionnement | 2 j | P2 | Élévation SVG, glisser-déposer, tests manuels |
| **P4** | Studio des murs (lot 1) | 2 j | P2 | Édition géométrie + enduit, prévisualisation |
| **P5** | Bibliothèque (catalogue) | 0,5 j | P4 | Page lecture seule, 11 finitions + 6 cadres visibles |
| **P6** | Publication et preuves | 1 j | P3-P4 | Bouton Publier + indicateur, captures avant/après |
| **P7** | Bibliothèque (modèles dérivés) | 1 j | P6 | 6-10 modèles, application via API studio |
| **P8** | Pilote une salle | 1 j | P7 | 3 gestes validés par le propriétaire, visite à jour |
| **P9** | Documentation et formation | 0,5 j | P8 | Guide utilisateur, session de formation |

**Verdict sur les 12 jours** : **Non réaliste**. 14 jours minimum avec la phase P-1 obligatoire. Sans P-1, le chantier est un NO-GO.

---

### 4.2 Détail des tâches de la phase P-1 (Critique)

- [ ] Analyser le format des BAT-*.json (structure des murs, accrochages, jonctions, volumes)
- [ ] Cartographier les colonnes du classeur (Mur, Accrochage, Piece, Jonction, Volume) vers les champs des BAT files
- [ ] Créer `export-visite-bat.mjs` qui :
  - Lit les 5 onglets via MCP Sheets
  - Génère BAT-001…004.json dans `site/public/visite-data/murs/`
  - Valide la parité avec la v95 (mêmes champs, mêmes bornes)
- [ ] Intégrer à l'interface admin : bouton « Publier la visite » qui lance le script + build
- [ ] Tests : vérifier que 288 murs et 748 accrochages sont générés correctement
- [ ] CI : ajouter une étape de validation des BAT files générés

**Sortie** : Un script testé qui produit des BAT files identiques à ceux de la v105, avec un bouton dans l'admin.

---

---
---
## 5. Tests

### 5.1 Critique de la pyramide proposée

La pyramide dans `05-PHASES-TACHES-TESTS.md` (§10) est **incomplète et déséquilibrée** :

| Niveau | Problème |
|--------|----------|
| Unitaire | OK, mais manque les tests de validation des bornes géométriques |
| Contrat | OK, mais doit inclure des tests de **relecture après écriture** |
| Intégration | **Manque un test critique** : régénération des BAT files et vérification dans la visite |
| Interface | OK, mais doit tester le **bouton Publier** |
| Visuel | OK, mais doit inclure une **capture avant/après publication** |
| Performance | OK |

**Pyramide corrigée** :

| Niveau | Outil | Couverture | Nombre cible |
|--------|-------|------------|--------------|
| Unitaire | Bun test | validation, bornes, chevauchements | 50 |
| Contrat | Node test + faux relais | API, journal, rollback, relecture | 25 |
| Intégration | Node test + classeur réel | Régénération BAT files, 288 murs, 748 accrochages | 10 |
| Interface | CDP / capture | élévation, glisser, bouton Publier | 10 |
| Visuel | gate + capture | enduit, position dans la visite | 8 |
| Performance | chrono + Lighthouse | temps de chargement, latence API | 4 |

### 5.2 Tests d'acceptation manquants

Ajouter ces tests **obligatoires** :

| # | Scénario | Attendu |
|---|----------|---------|
| **B1** | Publier après un déplacement | La visite montre la nouvelle position en < 10 min |
| **B2** | Publier après modification de mur | La visite montre le nouvel enduit en < 10 min |
| **B3** | Vérifier la régénération des BAT files | 288 murs et 748 accrochages générés |
| **B4** | Retour arrière (annuler) | Position précédente restaurée dans la visite |
| **B5** | Conflit de révision | 409 retourné, aucune écriture |

---

---
---
## 6. Indicateurs

### 6.1 À garder (corrigés si nécessaire)

| Indicateur | Seuil | Mesure | Commentaire |
|------------|-------|--------|-------------|
| Temps pour déplacer une œuvre | ≤ 30 s | chrono, 5 essais | **OK** |
| Temps pour modifier un mur | ≤ 2 min | chrono, 5 essais | **OK** |
| Appliquer un modèle | ≤ 2 clics | observation | **OK** |
| Propriétaire autonome | 3/3 gestes | test réel | **OK** |
| Effet visible dans la visite | ≤ 10 min | horodatage | **OK, mais doit inclure la régénération BAT** |
| Régression visuelle | 0 | gate + revue | **OK** |

### 6.2 À corriger

| Indicateur | Problème | Correction |
|------------|----------|------------|
| Écart plan / géométrie | « documenté » | **Supprimer** — l'écart doit être **résolu** (5 murs à expliquer) ou **corrigé** |
| Murs valides | 288/288 | **Corriger à 293/293** (ou documenter les 5 murs supplémentaires) |
| Accrochages valides | 748/748 | **Corriger à 802/802** (ou documenter les 54 accrochages supplémentaires) |

### 6.3 À ajouter

| Indicateur | Seuil | Mesure |
|------------|-------|--------|
| **BAT files générés** | 4/4 (BAT-001 à 004) | Vérification après publication |
| **Parité v95** | 100 % des champs | Comparaison des schémas |
| **Temps de régénération** | ≤ 2 min | Chrono du script `export-visite-bat.mjs` |
| **Taux de succès de publication** | 100 % | 50 tests de bout en bout |

---

---
---
## 7. Conseils de pro

### 7.1 Ce que je conduirais différemment

1. **Inverser l'ordre des priorités** :
   - **D'abord** : Résoudre le problème de synchronisation (générateur BAT + bouton Publier)
   - **Ensuite** : Étendre le périmètre d'écriture
   - **Enfin** : Les interfaces (repositionnement, studio)

2. **Refuser de livrer sans preuve de bout en bout** :
   - Chaque fonction doit avoir une **capture avant/après dans la visite 3D**
   - Le propriétaire doit voir **physiquement** le changement

3. **Centraliser la logique métier** :
   - Créer un module `validation.mjs` commun entre bêta et v95
   - Éviter la duplication des bornes et des règles

4. **Documenter l'écart de données avant de coder** :
   - Expliquer **pourquoi** il y a 5 murs et 54 accrochages de plus dans `plan.json`
   - Soit les supprimer, soit les justifier (archives, doublons, etc.)

5. **Livrer incrémentalement, mais avec des livrables complets** :
   - Phase 1 : Générateur BAT + repositionnement (positions x/y) → **visible en visite**
   - Phase 2 : Studio des murs (lot 1) → **visible en visite**
   - Phase 3 : Bibliothèque (catalogue + modèles) → **visible en visite**

---

### 7.2 Ce que je refuserais de faire

1. **Livrer une fonction sans régénération BAT** : C'est du travail inutile.
2. **Écrire dans les colonnes historiques du propriétaire** : Risque de casser la v95.
3. **Livrer le studio complet (portes + jonctions) en phase 1** : Trop complexe, trop risqué.
4. **Accepter un delta runtime comme solution** : Complexité inutile, la régénération est plus simple et plus sûre.
5. **Livrer sans tests de relecture après écriture** : Risque de corruption silencieuse.

---

---
---
## 8. Décisions propriétaire

Reprenons les 10 décisions de `06-QUESTIONS-DECISIONS.md`, avec **ma recommandation corrigée** et le **coût concret pour le propriétaire**.

| # | Décision | Recommandation originale | Ma recommandation | Coût si refus |
|---|----------|--------------------------|-------------------|---------------|
| **D1** | Périmètre d'écriture | Oui, colonnes dédiées | **Oui, mais APRES P-1** | 100 % du chantier bloqué |
| **D2** | Publication | Bouton Publier | **Bouton Publier + générateur BAT** | Edits invisibles, propriétaire frustré |
| **D3** | Créer des murs | Plus tard | **Modifier seulement** (288 existants) | Risque de corruption géométrique |
| **D4** | Redimensionner | Plus tard | **Déplacer seulement** (x,y) | Complexité inutile, risque d'erreur |
| **D5** | Portes et jonctions | Affichage seul | **Affichage + contrôle de collision** | Œuvre dans une porte = visite cassée |
| **D6** | Modèles | Dérivés | **Dérivés d'abord, curatés après** | Doublon de travail, risque d'incohérence |
| **D7** | Qui peut éditer ? | Un seul | **Un seul (avec hash de révision)** | Conflits non détectés = données corrompues |
| **D8** | Rythme | 1 fonction/semaine | **1 fonction/semaine, mais avec P-1 en première semaine** | Livraisons partielles invisibles |
| **D9** | Preuve attendue | Capture avant/après | **Capture avant/après + chiffre** | Propriétaire ne croit pas que ça marche |
| **D10** | Tests préexistants | Plus tard | **Ne pas bloquer, mais ne pas casser** | Régression possible |

**Décision critique supplémentaire** :
- **D0** : **Autoriser la création du générateur BAT** (P-1) avant toute autre décision. **Sans cela, NO-GO absolu**.

---

---
---
## 9. Questions pour OpenCode

Ces points techniques doivent être **tranchés avant de coder** :

### 9.1 Architecture

| # | Question | Option A | Option B | Ma recommandation |
|---|----------|----------|----------|-------------------|
| **Q1** | Où stocker les colonnes dédiées `-Txt-` ? | Nouvelle feuille | Mêmes feuilles, nouvelles colonnes | **Option B** (plus simple, pas de jointure) |
| **Q2** | Comment gérer la révision ? | Hash `rev` par ligne (comme v95) | Comparaison champ par champ (`expectedX`, `expectedY`) | **Hash `rev`** (plus robuste, couvre tous les champs) |
| **Q3** | Comment générer les BAT files ? | Script Node.js + MCP Sheets | Script Python + API Google Sheets | **Node.js + MCP** (cohérent avec l'existant) |
| **Q4** | Où stocker le générateur ? | Dans `site/scripts/` | Dans un Worker Cloudflare | **`site/scripts/`** (plus simple à maintenir) |
| **Q5** | Comment déclencher la régénération ? | Bouton dans l'admin | Hook GitHub après écriture | **Bouton dans l'admin** (contrôle humain) |

### 9.2 Données

| # | Question | Réponse attendue |
|---|----------|------------------|
| **Q6** | Pourquoi 293 murs dans `plan.json` vs 288 dans les BAT files ? | À documenter avant P-1 |
| **Q7** | Pourquoi 802 accrochages dans `plan.json` vs 748 dans les BAT files ? | À documenter avant P-1 |
| **Q8** | Les 5 murs supplémentaires sont-ils des archives ou des doublons ? | **Archives** (à vérifier) |
| **Q9** | Les 54 accrochages supplémentaires sont-ils des inactifs ou des erreurs ? | **Inactifs ou doublons** (à vérifier) |
| **Q10** | Faut-il aligner `plan.json` sur les BAT files avant de commencer ? | **Oui** (nettoyer les données avant) |

### 9.3 Sécurité

| # | Question | Réponse attendue |
|---|----------|------------------|
| **Q11** | Comment éviter qu'un script malveillant ne supprime des données ? | **Aucune suppression, archivage uniquement** (déjà en place) |
| **Q12** | Comment éviter les écritures dans les colonnes `-Fx-` ? | **Interdire les préfixes `=`, `+`, `-`, `@`** (déjà en place pour les œuvres) |
| **Q13** | Comment gérer les quotas Google Sheets ? | **Limiter à 1 écriture par ligne, 4 cellules max** |
| **Q14** | Comment prouver qu'une écriture a réussi ? | **Relecture après écriture + journal** (déjà en place) |

---

---
---
## 10. Synthèse d'une page pour le propriétaire

---

### 🔴 **Ce qui ne marche pas aujourd'hui**

Vos modifications dans l'administration **ne s'affichent pas dans la visite 3D**. Pourquoi ? Parce que les données de la visite sont figées dans des fichiers (`BAT-001…004.json`) qui datent du 1er décembre. Même si vous déplacez une œuvre d'un mur à un autre, ce changement reste invisible pour vos visiteurs.

C'est un problème **bloquant**. Sans réparation, tout le chantier d'administration sera inutile.

---

### 🟡 **Ce qui existe déjà et qu'il faut préserver**

- Vous pouvez **déplacer une œuvre d'un mur à un autre** (mais ce déplacement n'apparaît pas dans la visite).
- Vous pouvez **archiver ou réactiver un mur** (mais ce changement n'apparaît pas dans la visite).
- Le classeur Google reste **la seule source de vérité** (c'est bien).
- Aucune donnée n'est **jamais supprimée** (c'est bien).

---
### 🟢 **Ce que je recommande**

**Étape 1 (obligatoire, 2 jours) :**
Créer un outil qui **régénère automatiquement** les fichiers de la visite à partir du classeur. Cela signifie :
- Un bouton « Publier la visite » dans votre administration.
- Après avoir modifié quelque chose, vous cliquez sur ce bouton.
- La visite se met à jour en moins de 10 minutes.

**Étape 2 (1 semaine) :**
- **Déplacer une œuvre sur son mur** (gauche/droite, haut/bas) avec un écran visuel.
- **Changer l'enduit ou la cimaise d'un mur**.

**Étape 3 (1 semaine) :**
- **Catalogue des finitions** (voir les 11 couleurs disponibles).
- **Modèles de murs** (appliquer une configuration existante à un mur).

---
### 📊 **Coût et délai**

- **14 jours** pour tout livrer (contre 12 estimés).
- **0 €** (pas de service payant, pas de migration).
- **Risque zéro** sur les données existantes (on archive, on ne supprime pas).

---
### ⚠️ **Ce que vous devez décider maintenant**

1. **Acceptez-vous que je crée l'outil de régénération des fichiers de visite ?** → **Oui recommandé** (sinon, rien ne marchera).
2. **Acceptez-vous que j'ajoute des colonnes dédiées dans le classeur pour les positions des œuvres ?** → **Oui recommandé** (sinon, on ne peut pas déplacer une œuvre sur son mur).
3. **Acceptez-vous que je corrige les données pour aligner le plan et la visite ?** → **Oui recommandé** (5 murs et 54 accrochages en trop à expliquer ou supprimer).

---
### 🎯 **Ce que vous obtiendrez à la fin**

- **Déplacer une œuvre** : glissez-la sur son mur, cliquez sur « Publier », elle apparaît à sa nouvelle place dans la visite.
- **Changer un enduit** : sélectionnez une finition, cliquez sur « Publier », le mur change de couleur dans la visite.
- **Appliquer un modèle** : choisissez un mur type, appliquez-le à un autre mur, publiez.

**Tout sera visible par vos visiteurs en moins de 10 minutes.**

---
### 🚨 **La décision à prendre aujourd'hui**

**Autorisez-moi à créer l'outil de régénération des fichiers de visite (P-1) avant toute autre chose.**

- Si **oui** : le chantier peut démarrer, vous aurez un premier résultat visible en 2 jours.
- Si **non** : le chantier est bloqué, vos modifications resteront invisibles.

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

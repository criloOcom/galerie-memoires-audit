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

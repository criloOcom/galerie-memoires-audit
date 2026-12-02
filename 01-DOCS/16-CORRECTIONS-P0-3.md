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

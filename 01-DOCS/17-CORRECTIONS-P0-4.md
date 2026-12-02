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

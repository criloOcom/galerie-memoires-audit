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

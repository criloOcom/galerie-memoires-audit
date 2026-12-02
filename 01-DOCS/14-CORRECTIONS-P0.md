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

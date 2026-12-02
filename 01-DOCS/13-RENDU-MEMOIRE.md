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

# Colonnes existantes branchées : recadrage, cadres, hauteur de pose

**Date :** 2026-12-02 03:00 Europe/Paris.
**Principe :** aucune colonne ajoutée. On exploite trois ensembles qui existaient déjà.

## 1. Recadrage 4 coins (`Image` T à W)

- `bootstrap.oeuvres.recadrage` contient les quatre coins normalisés : `tl`, `tr`, `br`, `bl`.
- `normaliserRecadrage` les convertit en `NormalizedCorners` et refuse un quadrilatère incomplet, non numérique ou hors bornes.
- `ArtworkCache` redresse la photo sur un canvas via `warpOntoCanvas` avant l'envoi au GPU, plafonné à 512 px. Si le redressement échoue, la photo d'origine est conservée.
- Le cadre et la toile gardent leurs dimensions réelles : pas de déformation.
- Données mesurées : 1 090 photos principales, 1 031 recadrages renseignés, 964 photos principales avec recadrage.

## 2. Cadres réels (`Accrochage` I et `Quoi.cadreDefaut`)

- `makeFrame` reçoit désormais l'identifiant de cadre de l'accrochage.
- Les six matières de `bat.cadres` sont construites une fois : ocre, noir, noyer, chêne, laiton, blanc.
- Le cadre par défaut reste `ocre-galerie` si l'accrochage n'a pas de cadre.
- Données mesurées : 760 accrochages avec un cadre renseigné ; répartition noyer 233, chêne 200, laiton 16, etc.

## 3. Hauteur de pose des volumes (`Volume` L)

- Le Worker lit désormais l'onglet Volume (`A:M`) en plus de Mur, Accrochage et Jonction.
- `parseVolumes` récupère `hauteurPose` (`VoL2yBaS`) et le publie en `yBaseCm`.
- `mergeBat` superpose les volumes par identifiant, sans remplacer leur type calculé.
- `placerVolumes` utilise déjà `yBaseCm` pour les masques muraux : les masques ne retombent plus à la hauteur par défaut.
- Données mesurées : 282 volumes avec une hauteur de pose renseignée sur 1 046 lignes.
- Si l'onglet Volume est vide ou illisible, les murs et accrochages sont publiés quand même ; seuls les volumes gardent leurs valeurs figées.

## 4. Preuves

- 15 tests passent : 13 sur la fusion vivante, 2 sur le recadrage.
- Build : 1 543 pages.
- `wrangler deploy --dry-run` : compilation OK.
- Aucune écriture dans le classeur.
- Aucune colonne ajoutée.

## 5. Limites

- Le recadrage n'est appliqué qu'aux photos principales, pas aux volumes détourés.
- Le cadre par défaut du Type (`Quoi.cadreDefaut`) n'est pas encore exporté ; on utilise le cadre de l'accrochage, avec `ocre-galerie` en repli.
- La hauteur de pose n'est appliquée qu'aux masques muraux ; les statues sur socle gardent leur hauteur de socle.
- Les textures de mur (`Mur` J/K) restent à brancher.

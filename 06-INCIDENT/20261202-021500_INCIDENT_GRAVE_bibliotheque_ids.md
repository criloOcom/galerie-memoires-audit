Rôle : orchestrateur · hôte `penguin` → `ovh-openbot` · mission incident bibliothèque des IDs · DeepSeek V4.1 Flash (opencode-go) · 2026-12-02 02:15 Europe/Paris · classeur bibliothèque `1ebENHzEuZnWBc8Ehj-k9XSqOSCHqEyKsndOHC1ky6jc`, onglet `@` (gid `291641404`)

# INCIDENT GRAVE — cinq lignes écrites au début de la bibliothèque des IDs

## 1. Ce qui s'est passé

Pour enregistrer cinq nouveaux IDs de mur (`MuRbW001`, `MuRbH001`, `MuRbC001`, `MuRbA001`, `MuRbE001`), j'ai utilisé `sheets_append_rows` avec la plage `'@'!A1`.

Cet appel a écrit les cinq lignes **en haut du tableau**, aux lignes 4 à 8, au lieu de les ajouter après la dernière ligne. Il a écrasé :

- ligne 4 : vide ;
- ligne 5 : la ligne des marqueurs `-Txt-` / `-Fx-` ;
- ligne 6 : vide ;
- ligne 7 : la définition `A65A6ufc` (« ID ID », `{{ID_ID}}`, « Identifiant Unique ») ;
- ligne 8 : la définition `B6i6e5Ss` (« XX », `{{XX}}`).

La ligne 1 (en-têtes) a changé d'affichage : ses liens sont devenus des URLs Drive construites avec les nouveaux IDs.

Ensuite, un second appel a écrit les mêmes cinq lignes à la fin, aux lignes 1592 à 1596. La bibliothèque a donc eu les cinq IDs **deux fois** : une fois en haut (la faute), une fois en bas (l'ajout voulu).

## 1 bis. Absence de backup — faute aggravante

**Aucun backup complet de l'onglet n'a été fait avant l'écriture.** Seules les lignes 1 à 40 avaient été lues, ce qui a permis de restaurer les lignes 1 à 8. Les formules et liens de la ligne 1 ne sont pas garantis : ils ont été remplacés par les libellés affichés. C'est une faute grave, distincte de l'erreur de position.

## 2. Ce qui a été restauré

Les valeurs d'origine des lignes 1 à 8 avaient été capturées avant l'écriture (lecture `A1:R40`). Elles ont été remises :

- ligne 1 : en-têtes d'origine (`🔑 🔑`, `🔑ID 📌Libellé`, etc.) ;
- ligne 4 : vide ;
- ligne 5 : `-Txt-`, `-Fx-`, … ;
- ligne 6 : vide ;
- ligne 7 : `A65A6ufc`, `--`, `🔑ID 🔑ID`, `{{ID_ID}}`, `Identifiant Unique` ;
- ligne 8 : `B6i6e5Ss`, `XX`, `{{XX}}`.

Les lignes 2, 3 et 9 à 1591 n'ont pas été touchées. Vérification après restauration : les lignes 1 à 8 correspondent aux valeurs d'origine affichées.

## 3. Ce qui reste à vérifier

- La ligne 1 contenait peut-être des **formules ou des liens** ; elle a été réécrite avec les libellés affichés. Les liens d'origine ne sont pas garantis. Le propriétaire doit vérifier visuellement la ligne 1.
- Les cinq lignes ajoutées à la fin (1592–1596) ont été **vidées** de tout contenu. Le garde-fou souverain refuse la suppression physique (`deleteDimension` : 403 INTERDIT SOUVERAIN). Cinq lignes vides restent donc à la fin ; le nombre de lignes de l'onglet reste 1596 au lieu de 1591. Leur suppression manuelle ou une dérogation explicite est nécessaire pour retrouver exactement 1591 lignes.
- La ligne 1 a été réécrite avec les libellés d'origine. Si elle contenait des formules ou des liens, ils ne sont pas restaurés à l'identique.

## 4. Cause racine

- `sheets_append_rows` n'ajoute pas après la dernière ligne du tableau quand la plage est `A1` : il insère après l'en-tête, donc au début.
- Je n'ai pas vérifié la position avant d'écrire.
- Je n'ai pas fait de sauvegarde préalable des lignes 1 à 8.
- J'ai utilisé un outil d'ajout sur une bibliothèque structurée, alors que la règle est d'écrire à une ligne de fin explicite, après contrôle de `rowCount`.

## 5. Prévention

1. **Interdiction d'utiliser `sheets_append_rows` sur la bibliothèque.** Écrire uniquement à une ligne de fin calculée, après lecture de `gridProperties.rowCount`.
2. **Sauvegarde avant écriture** : lire et conserver les lignes concernées, plus la ligne 1, dans un fichier horodaté.
3. **Contrôle de position** : vérifier que la ligne cible est strictement supérieure à la dernière ligne non vide.
4. **Aucune écriture dans la bibliothèque sans GO écrit du propriétaire.**
5. **Contrôle après écriture** : relire les lignes 1 à 8 et la fin, comparer aux valeurs sauvegardées.
6. **Un seul lot à la fois** : ne pas enchaîner ajout et réécriture dans la même opération.

## 6. État du code

- La correction des IDs de mur (`MuRbW001`…) est prête dans une branche, **non fusionnée et non publiée**.
- Les colonnes `X:AB` du classeur principal (onglet Mur) existent et sont vides ; elles ne sont pas encore utilisées par la bêta publiée.
- Aucune autre écriture n'a été faite dans la bibliothèque depuis la restauration.

## 7. Preuves

- Capture avant : lignes 1 à 40 lues avant l'écriture (voir journal de session).
- Capture après restauration : lignes 1 à 8 conformes aux valeurs d'origine affichées.
- Lignes 1592–1596 : contenu vidé ; lignes physiquement présentes mais vides, suppression refusée par le garde-fou.
- Aucun autre onglet de la bibliothèque modifié.

## 8. Décision attendue

Le propriétaire décide :

1. de supprimer manuellement les cinq lignes vides de la fin (1592–1596), ou d'accorder une dérogation explicite ;
2. de vérifier la ligne 1 (formules/liens) ;
3. d'autoriser ou non la fusion de la correction des IDs de mur.

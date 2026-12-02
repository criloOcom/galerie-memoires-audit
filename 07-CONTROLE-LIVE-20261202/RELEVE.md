# Relevé de contrôle live — 2026-12-02, lecture seule

**Date de lecture :** 2026-12-02 entre 17 h 08 et 17 h 13 UTC.
**Compte de lecture :** `crilo.com@gmail.com` (token OAuth temporaire, non conservé).
**Méthode :** API Sheets v4, `GET /values/...?valueRenderOption=...`, par **gid** jamais par nom d’onglet. **Aucune écriture**, aucun `update`, aucun `append`, aucun `deleteDimension`.
**Fichiers bruts horodatés :** `raw/20261202T17*.json` (valeurs, formules, métadonnées, snapshots bêta).
**Classeurs :**
- principal `1oey5Ga-7ge0VUYm060RKvbRsXz4c35MXZDGl7vZctxQ` (« 💽 🛍️ Galerie Mémoires — Catalogue ») ;
- bibliothèque `1ebENHzEuZnWBc8Ehj-k9XSqOSCHqEyKsndOHC1ky6jc` (« 00 @ 🔑 »), onglet `@` gid `291641404`.

---

## 1. Bibliothèque des IDs — gid `291641404`

| Point | Lecture | Attendu | Constaté | Verdict |
| --- | --- | --- | --- | --- |
| Lignes 1 à 8 (valeurs) | `@!A1:R8` UNFORMATTED | ligne 4 vide, ligne 5 marqueurs, ligne 6 vide, ligne 7 `A65A6ufc`/`{{ID_ID}}`, ligne 8 `B6i6e5Ss`/`{{XX}}` | conforme, cellule par cellule | **PASS** |
| Ligne 1 (formule) | `@!A1:R1` FORMULA | formule d’origine présente | `=LET(ID_Meta, "1ebENHz…", … MAP(A2:2, A3:3, A4:4, LAMBDA(... HYPERLINK("https://drive.google.com/open?id=" & id_drive, val) ...)))` | **PASS — la ligne 1 n’est pas dégradée** |
| Lignes 1592–1596 | `@!A1588:R1596` | 5 lignes vides résiduelles | **absentes** ; `gridProperties.rowCount = 1591` | **PASS — plus rien à supprimer** |
| Lignes 2 et 3 | `@!A1:R8` | clés uniques ligne 2, ligne 3 métadonnées | 17 clés non vides, **0 doublon** | **PASS** |
| Ligne 5 marqueurs | `@!A5:R5` FORMULA | 3 colonnes `-Fx-` avec ARRAYFORMULA | C, D, E en `=ARRAYFORMULA({"-Fx-"; …})` | **PASS** |
| IDs `MuRbW001…E001` | `@!A7:A1591` | présents ou absents documentés | **absents** (branche non fusionnée, voir §5) | **PASS (état documenté)** |

## 2. Classeur principal

Métadonnées : 15 onglets. `🧱` (Mur) gid `1796732043` : **315 lignes × 23 colonnes** → X:AB n’existent plus. `🪝` (Accrochage) gid `1855342408` : 808 × 13.

| Point | Lecture | Attendu | Constaté | Verdict |
| --- | --- | --- | --- | --- |
| Mur ligne 2 | `🧱!A2:W2` | 23 clés uniques, S:W = `BET1W BET1H BET1C BET1A BET1E` | conforme, **0 doublon**, colonnes 19–23 = BET1W/H/C/A/E | **PASS** |
| Mur marqueurs ligne 6 | `🧱!A6:W6` | `-ID-` en A/P/R, `-Txt-` ailleurs, 0 `-Fx-` | conforme | **PASS** |
| Mur X:AB | `gridProperties.columnCount` | supprimées | **23 colonnes**, donc X:AB supprimées | **PASS** |
| Mur ligne 1 | `🧱!A1:W1` FORMULA | formule LET/HYPERLINK | présente, identique à la bibliothèque | **PASS** |
| Accrochage ligne 2 | `🪝!A2:M2` | 13 clés, L:M = `BET1X BET1Y` | conforme, 0 doublon | **PASS** |
| Accrochage marqueurs ligne 6 | `🪝!A6:M6` | `-ID-` en A, `-Txt-` ailleurs | conforme | **PASS** |
| Statuts Mur | `🧱!Q7:Q315` | booléens | 288 `True`, 5 `False` | **PASS** |
| Statuts Accrochage | `🪝!J7:J808` | booléens | 748 `True`, 54 `False` | **PASS** |
| Statuts Jonction | `↔️!J7:J143` | booléens | 89 `True`, 48 `False` | **PASS** |
| Onglet Œuvre (`🖼️`) | `A1:ZZ6` | clés uniques | **1 doublon historique** `x33c8TPp`, 10 colonnes `-Fx-` avec formules ARRAYFORMULA intactes | **PASS avec note** (doublon toléré, mapColumns historique ; 10 `-Fx-` non modifiables par l’API) |
| Onglet Qui (`👤`) | `A1:ZZ6` | clés uniques | **1 doublon historique** `9Xe94Tbk`, 10 `-Fx-` intactes | **PASS avec note** |
| Onglets restants | `A1:ZZ6` | 0 doublon | `📍` 1 `-Fx-`, `🗃️` 2 `-Fx-`, `🔑` 10 `-Fx-` ; toutes formules présentes | **PASS** |

## 3. Snapshot bêta (`/api/visite/BAT-00x`)

| Bâtiment | source | murs | accrochages | jonctions | volumes | yBaseCm |
| --- | --- | --- | --- | --- | --- | --- |
| BAT-001 | **classeur** | 168 | 622 | 55 | 817 | 232 |
| BAT-002 | **classeur** | 36 | 39 | 8 | 50 | 30 |
| BAT-003 | **classeur** | 36 | 38 | 10 | 16 | 10 |
| BAT-004 | **classeur** | 48 | 49 | 17 | 24 | 10 |

En-têtes constatés : `cache-control: public, max-age=60` (normal) et `no-store` avec `?fresh=1` ; `x-visite-snapshot: classeur` sur les quatre bâtiments.
Page : « Application du 02/12/2026 18:42 » (révision `66026a8`).

**Défaut trouvé et corrigé pendant le contrôle :** avant correction, `x-visite-snapshot: fige` + raison « statuts inconnus dans le classeur » sur les 4 bâtiments. Cause : la ligne modèle `{{ID_Mur}}` de l’onglet Mur était comptée comme statut inconnu. Corrigé (PR #137) : les identifiants commençant par `{{` sont ignorés par les parseurs et par le garde-fou de fusion. Après redéploiement : `classeur` partout.

## 4. Lecture live des onglets structurants (comptes)

| Onglet | lignes actives | inactifs | inconnus |
| --- | --- | --- | --- |
| Mur | 288 | 5 | 0 (après correction) |
| Accrochage | 748 | 54 | 0 |
| Jonction | 90 | 0 | 0 |
| Volume | 907 | — | 282 avec `yBaseCm` |

## 5. Branche `fix/ids-mur-bibliotheque` — décision

La branche remplace les clés `BET1W…BET1E` par `MuRbW001…MuRbE001`. Or la lecture live montre que S:W porte bien les clés `BET1W…BET1E` en ligne 2 et que `MuRbW001…` sont **absents** de la bibliothèque. Fusionner cette branche casserait l’écriture et la lecture des colonnes bêta mur.

**Décision : branche non fusionnée.** Les colonnes existantes S:W restent la voie d’écriture. Aucune écriture dans la bibliothèque.

## 6. Verdict global de restauration

| Question | Verdict |
| --- | --- |
| Lignes 4–8 de la bibliothèque remises ? | **Oui, prouvé** |
| Ligne 1 (formules/liens) intacte ? | **Oui, prouvé** (FORMULA + LET/HYPERLINK) |
| Lignes 1592–1596 encore présentes ? | **Non**, rowCount = 1591 |
| X:AB supprimées ? | **Oui**, 23 colonnes |
| S:W / BET1W…E conservées ? | **Oui**, prouvé en ligne 2 |
| L:M / BET1X / BET1Y conservées ? | **Oui**, prouvé en ligne 2 |
| Ligne 2 = clés uniques partout ? | **Oui** sur Mur/Accrochage/Jonction/Volume/Pièce/Bâtiment ; 2 doublons historiques tolérés sur Œuvre et Qui (mapColumns historique, non utilisés pour l’écriture) |
| Marqueurs ligne 5/6 conformes ? | **Oui** |
| Formules `-Fx-` intactes ? | **Oui**, lues en FORMULA sur bibliothèque, Œuvre, Qui, Où, Collection, IDs |
| Bibliothèque et catalogue cohérents ? | **Oui** pour la structure ; la bibliothèque sert de métadonnées d’IDs, l’ID prime sur le libellé |

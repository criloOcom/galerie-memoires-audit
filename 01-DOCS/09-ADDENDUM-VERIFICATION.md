# Addendum de vérification — rapport Vibe du 02/12/2026

**Rédacteur :** OpenCode, DeepSeek V4.1 Flash (opencode-go), 2026-12-02 01:20 Europe/Paris.
**Objet :** vérifier les affirmations du rapport Vibe avant de les transmettre au propriétaire. Le rapport est conservé **verbatim** dans `RAPPORT-VIBE-20261202.md` ; cet addendum corrige ce qui est faux ou imprécis.

## 1. Ce qui est confirmé

- **Aucun générateur de `BAT-001…004.json` n'existe dans le dépôt.** `site/scripts/export-visite-plan.mjs` ne copie que `plan.json` vers `plan-export.json`.
- **Les écritures d'administration ne sont pas visibles dans la visite 3D.** Le snapshot est figé ; la visite lit les BAT files sans delta.
- **Le périmètre d'écriture est limité à deux colonnes** : accrochage B (mur) et mur Q (actif).
- **`plan.json` ne contient ni position x/y, ni géométrie de mur, ni enduit.**
- **Le déplacement entre murs existe** mais reste invisible dans la visite.
- **Le verdict NO-GO est correct** : sans publication, les trois fonctions seraient inutiles.

## 2. Corrections factuelles

### 2.1 Date des fichiers

Le rapport dit « BAT files datés du 01/12 16:22 ». C'est la date de copie/commit des fichiers, pas la date des données. La donnée est datée du **29/11/2026 23:38 UTC**, affichée « 30/11/2026 00:38:41 » dans la visite. La conclusion (snapshot périmé) reste vraie, mais la date citée doit être corrigée.

### 2.2 Rollback du déplacement

Le rapport affirme que `moveAccrochage` a « journal et rollback » et cite `salles-store.mjs:200-215`. **C'est faux.** Le store :

1. lit la cellule ;
2. journalise ;
3. écrit la colonne B ;
4. relit la cellule ;
5. si la relecture diverge, **annule l'entrée de journal** mais **ne restaure pas l'ancienne valeur**.

Il n'y a donc **pas de rollback** sur ce chemin. Le risque est plus élevé que ne le dit Vibe, pas plus faible. C'est un point à corriger avant d'étendre l'écriture.

### 2.3 Écart 293 / 288 murs et 802 / 748 accrochages

Le rapport parle de « 5 murs et 54 accrochages en trop » et propose de les expliquer ou de les supprimer. Vérification faite :

- **5 murs** : `MUR-0001`, `MUR-0002`, `MUR-0003`, `MUR-0004`, `MUR-0013` — **tous archivés**, dont « Mur d'essai ». Ils n'ont pas de géométrie dans la visite.
- **54 accrochages** : **tous inactifs** ; 24 sont sur les murs archivés, 30 sur d'autres murs. Aucun n'est actif.
- La comparaison correcte est **plan.json contre l'union des quatre BAT files**, pas contre BAT-001 seul.

Conclusion : l'écart est **légitime** (archives et inactifs), pas un défaut de données. Il n'y a **rien à supprimer**. Les cibles des indicateurs doivent être : 288 murs actifs + 5 archivés, 748 accrochages actifs + 54 inactifs.

### 2.4 « Risque zéro »

Le rapport conclut « risque zéro sur les données existantes ». C'est trop fort : il n'y a pas de suppression, mais une écriture peut encore échouer, écraser une valeur ou laisser un état partiel. Le risque est **maîtrisable**, pas nul. Les tests de rollback et de relecture restent obligatoires.

### 2.5 Générateur BAT

Le rapport propose un script Node + MCP Sheets appelé par un bouton. C'est cohérent avec l'existant, mais il faut vérifier que le Worker/MCP expose bien **tous** les onglets nécessaires (mur, accrochage, pièce, jonction, volume, enduits, cadres) et que le format de sortie est strictement celui attendu par `architecture.ts`. La phase P-1 doit inclure un **test de parité** avec le snapshot actuel : mêmes 288 murs, mêmes 748 accrochages, mêmes identifiants.

## 3. Ce qui change dans le plan

- **P-1 (générateur BAT + bouton Publier) reste la priorité absolue**, avant toute écriture.
- **Aucune suppression** des 5 murs ni des 54 accrochages : ce sont des archives/inactifs.
- **Ajouter un rollback réel** au déplacement existant avant d'étendre le périmètre ; le contrôle actuel ne restaure pas la cellule.
- **Corriger les cibles** : 293 murs (288 actifs + 5 archivés), 802 accrochages (748 actifs + 54 inactifs).
- **Ne pas présenter le risque comme nul** au propriétaire.

## 4. Verdict

Le rapport Vibe est **globalement juste et utile** : il identifie la bonne faille bloquante et propose le bon ordre (publication d'abord, interfaces ensuite). Ses erreurs sont des imprécisions de vérification, pas des contresens. Le NO-GO est confirmé.

La décision à prendre reste celle de l'issue #96 : autoriser la création du générateur de snapshot et l'écriture dans des colonnes dédiées. Sans cela, rien de visible ne peut être livré.

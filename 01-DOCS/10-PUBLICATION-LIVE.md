# Publication vivante de la visite — P-1

**Date :** 2026-12-02 01:10 Europe/Paris.
**Décision propriétaire :** GO du 02/12 pour la fabrication de l'outil de publication en lecture seule.
**Portée :** murs, accrochages et jonctions. Aucune écriture dans le classeur.

## 1. Problème résolu

La visite lisait `BAT-001…004.json` figés au 30/11. Les écritures d'administration (déplacement entre murs, archivage) n'y apparaissaient jamais. Le propriétaire pouvait donc modifier le classeur sans jamais voir l'effet.

## 2. Solution

Le Worker expose `GET /api/visite/BAT-001` à `BAT-004`.

À chaque requête :

1. il lit les onglets **Mur**, **Accrochage** et **Jonction** par leur `gid` (jamais par nom) ;
2. il transforme les lignes en objets du format `BAT-*.json` ;
3. il superpose ces objets au fichier figé du bâtiment ;
4. il renvoie le JSON, avec `x-visite-snapshot: classeur` ou `fige`.

La visite charge cette route en priorité (`chargerBatJson`) et retombe sur le fichier statique si la route manque, si le réseau échoue ou si le classeur ne répond pas.

## 3. Règles de fusion

- Une ligne `actif = FALSE` disparaît de la visite : c'est un archivage, pas une suppression.
- Un mur n'est publié que dans son bâtiment (`batimentId`).
- Un accrochage n'est publié que si son mur est publié.
- Une jonction n'est publiée que si ses murs sont publiés.
- Les pièces, volumes, enduits, cadres et textures restent ceux du fichier figé : ils ne sont pas édités par ce lot.
- Les champs absents gardent la valeur figée ; aucune donnée n'est inventée.
- Les bornes de la v95 sont appliquées : largeur 200–3000 cm, hauteur 200–600, cimaise 80–260, arche 0–2000, capacité 1–32.

## 4. Garde-fous

- **Lecture seule** : aucun `writeCell`, aucun `sheets_update_values`.
- **Repli** : lecture vide, incomplète de plus de la moitié, ou erreur MCP → fichier figé.
- **Cache** : 60 s en mémoire Worker et 60 s HTTP. Après une écriture admin réussie, le cache local des quatre bâtiments est purgé.
- **Aucun secret exposé** : le jeton reste dans le Worker.
- **Aucune suppression** : les lignes inactives restent dans le classeur.
- **Titre d'onglet par gid** : Règle R4 respectée.

## 5. Preuve de parité

Lecture réelle du classeur le 02/12 à 01:05 UTC, comparaison avec les quatre fichiers figés :

| Bâtiment | Murs | Accrochages | Jonctions | Écarts |
| --- | --- | --- | --- | --- |
| BAT-001 | 168 | 622 | 55 | **0** |
| BAT-002 | 36 | 39 | 8 | **0** |
| BAT-003 | 36 | 38 | 10 | **0** |
| BAT-004 | 48 | 49 | 17 | **0** |

« Écart 0 » signifie que, pour chaque mur, accrochage et jonction, chaque champ du fichier figé est reproduit à l'identique depuis le classeur. La chaîne de lecture est donc fidèle avant d'être utilisée pour publier des changements.

## 6. Tests

- 8 tests Bun sur la fusion : parité, modification de cimaise/enduit, déplacement x/y, archivage d'un mur et de ses accrochages, lecture vide, lecture amputée, mur d'un autre bâtiment, bornes.
- 34 tests du musée passent (volumes, circuits, cache, snapshot).
- Build 1 542 pages.
- `wrangler deploy --dry-run` : compilation OK.

## 7. Limites

- Première requête après 60 s de cache : trois lectures MCP, donc quelques secondes. Les suivantes sont servies par le cache.
- Le cache Cloudflare peut conserver 60 s de plus après une écriture ; le propriétaire voit le changement en moins d'une minute.
- Les volumes et pièces ne sont pas encore relus en direct.
- La route est publique en lecture : elle ne renvoie que des données déjà publiques (murs, accrochages, jonctions).
- Aucune écriture de position ou de géométrie n'est encore active : c'est l'objet des lots suivants.

## 8. Ce que cela change pour le propriétaire

Déplacer une œuvre d'un mur à un autre ou archiver un mur **se voit désormais dans la visite**, sans reconstruction ni publication manuelle. C'est la première fois que la chaîne complète fonctionne.

## 9. Suite

- Colonnes dédiées pour les positions x/y et les champs de mur.
- API d'écriture avec révision, journal, relecture et rollback.
- Écran de repositionnement et studio des murs.
- Bibliothèque de murs.

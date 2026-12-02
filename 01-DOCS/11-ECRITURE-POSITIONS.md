# Écriture des positions et des murs — colonnes dédiées

**Date :** 2026-12-02 01:40 Europe/Paris.
**Décision :** GO du propriétaire pour l'écriture des positions et des champs de mur dans des colonnes dédiées, jamais dans les colonnes existantes.

## 1. Colonnes ajoutées

Ajout en fin d'onglet, après la dernière colonne existante. Aucune colonne historique n'a été déplacée ni modifiée.

### Onglet Accrochage (gid `1855342408`)

| Colonne | Clé | Rôle |
| --- | --- | --- |
| L | `BET1X` | position X (cm), bord gauche de l'œuvre |
| M | `BET1Y` | position Y (cm), centre de l'œuvre |

### Onglet Mur (gid `1796732043`)

| Colonne | Clé | Rôle |
| --- | --- | --- |
| S | `BET1W` | largeur (cm), 200–3000 |
| T | `BET1H` | hauteur (cm), 200–600 |
| U | `BET1C` | cimaise (cm), 80–260 |
| V | `BET1A` | arche (cm), 0–2000 |
| W | `BET1E` | enduit, parmi les 11 finitions |

Chaque colonne porte en ligne 2 sa clé. Le marqueur `-Txt-` est en ligne 6 pour Mur et Accrochage, en ligne 5 pour la bibliothèque. Le garde-fou détecte la ligne réelle ; aucune formule, aucune clé primaire.

## 2. Lecture

`site/src/visite-live.mjs` lit la valeur bêta si elle est renseignée ; sinon, elle retombe sur la colonne historique. Une colonne bêta vide ne change donc rien. Les colonnes historiques restent la référence par défaut.

## 3. API

### Position d'une œuvre

`PATCH /api/admin/salles/accrochages/:id`

```json
{ "x": 300, "y": 170, "expectedX": 120, "expectedY": 160 }
```

- refuse x/y négatifs, hors largeur du mur, sous la plinthe ou au-dessus de la hauteur ;
- refuse un accrochage inactif ou un mur archivé ;
- `expectedX`/`expectedY` renvoient 409 si la valeur a changé ;
- journal avant écriture, relecture après écriture, rollback si écart ;
- n'écrit que L et M.

`PATCH ... { "reset": true }` efface L/M : la visite retombe sur la position
historique, sans toucher à celle-ci. Journal, relecture et rollback inclus.

### Mur

`PATCH /api/admin/salles/murs/:id`

```json
{
  "largeur": 1250,
  "hauteur": 330,
  "cimaise": 158,
  "arche": 0,
  "enduit": "bleu-nuit",
  "expected": { "largeur": 1200, "enduit": "blanc-mat" }
}
```

- bornes largeur 200–3000, hauteur 200–600, cimaise 80–260 ;
- cimaise ≤ hauteur - 40 ;
- arche ≤ largeur - 120, sinon ramenée à 0 comme la v95 ;
- enduit parmi les 11 ;
- journal, relecture, rollback ;
- n'écrit que S à W.

L'archivage existant (`actif`) reste séparé et utilise toujours la colonne Q.

## 4. Écran

`/admin/positions/` :

- sélection bâtiment → pièce → mur ;
- élévation du mur à l'échelle, plinthe, cimaise, arche ;
- tableaux placés à leur largeur et hauteur réelles ;
- glisser un tableau, aimantation au centimètre, limites automatiques ;
- formulaire X/Y et bouton « Enregistrer la position » ;
- formulaire du mur (largeur, hauteur, cimaise, arche, enduit) et bouton « Enregistrer le mur » ;
- erreurs affichées en français, aucune suppression.

## 5. Preuves

- Colonnes relues après écriture : `BET1W`…`BET1E` présentes en S:W, `BET1X`/`BET1Y` en L:M.
- 24 tests passent, dont 6 nouveaux sur l'écriture et 11 sur la fusion vivante.
- Tests d'écriture : L/M écrits, E/F jamais touchés, hors mur refusé, conflit 409 sans écriture, S/W écrits, cimaise invalide refusée.
- Test réel sur `ACC-0033` (ligne 38, mur `MUR-0010`) : L passe de 65 à 66, relecture 66, puis retour à 65 ; la colonne bêta a ensuite été remise à vide pour rendre le classeur exactement comme avant. Les colonnes E/F n'ont jamais été touchées.
- `wrangler deploy --dry-run` : compilation OK.
- Build : 1 543 pages.

## 6. Limites

- Le chevauchement entre deux œuvres du même mur n'est pas encore refusé ; il est visible à l'écran.
- Le bouton « Revenir à la position d'origine » efface les colonnes bêta ; il ne touche pas aux colonnes historiques.
- La rotation d'une œuvre n'est pas gérée.
- Le déplacement entre murs (colonne B) reste séparé de la position (L/M).
- Les colonnes bêta ne sont pas lues par la v95 ; elles sont propres à la bêta.
- Si le classeur est réorganisé et que les colonnes changent de lettre, l'API doit être mise à jour ; un contrôle de la clé en ligne 2 est recommandé avant chaque écriture.

## 7. Suite

- Contrôle de chevauchement et de porte dans l'écran.
- Test réel sur une œuvre inactive, puis sur une œuvre active avec accord.
- Studio lot 2 : arche et jonctions.
- Rollback de lot et journal d'annulation.

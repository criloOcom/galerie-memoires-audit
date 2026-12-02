# Fonction 2 — Studio des murs

## 1. Problème

L'administration ne peut ni créer ni modifier un mur. Elle peut seulement l'archiver. Un mur est pourtant un objet complet : longueur, hauteur, cimaise, arche de porte, enduit, rôle, capacité d'accrochage, ordre. La v95 éditait tout cela et enregistrait le mur avec ses placements en une seule opération.

## 2. Ce que la v95 éditait

Champs du mur :

| Champ | Bornes v95 | Remarque |
| --- | --- | --- |
| `id` | `MUR-\d+` | généré si absent |
| `nom` | 80 caractères | défaut « Mur sans nom » |
| `salle` | 80 caractères | nom lisible |
| `pieceId` | 20 caractères | lien vers la pièce |
| `role` | 20 caractères | `salle`, `jonction`, `facade-entree` |
| `orientation` | north/east/south/west | 4 valeurs |
| `largeur` | 200–3000 cm | défaut 600 |
| `hauteur` | 200–600 cm | défaut 280 |
| `cimaise` | 80–260 cm | défaut 160 |
| `arche` | 0–2000 cm | ramenée à 0 si > largeur - 120 |
| `enduit` | 11 valeurs | défaut `blanc-mat` |
| `rendu` | `photo` ou `dessin` | |
| `texture` | URL https | photo de finition |
| `emplacements` | 1–32 | capacité |
| `ordre` | ≥ 0 | tri |

La sauvegarde :

- verrou de 20 s ;
- validation de toutes les œuvres avant écriture ;
- dégagement des tableaux qui mordent une porte ;
- hash de révision `revMur_` ;
- écriture de la ligne du mur ;
- écriture des placements (x, y, largeur, hauteur, cadre) ;
- désactivation des placements retirés ;
- contrôle après écriture ;
- rollback complet en cas d'erreur.

## 3. Ce que la bêta peut faire aujourd'hui

- Archiver / réactiver un mur (colonne Q).
- Rien d'autre.
- L'écran n'affiche même pas la longueur, la hauteur, la cimaise ou l'enduit, car `plan.json` ne les contient pas.
- Aucune création de mur.
- Aucune révision de mur.
- Aucune publication vers la visite.

## 4. Options de périmètre

### Option 1 — Studio complet d'un coup

Géométrie + finition + portes + jonctions + placements, comme la v95.

- **Avantage** : parité.
- **Risque** : énorme surface d'écriture, nombreuses colonnes, rollback complexe, régressions 3D. Le propriétaire attend un résultat, pas une réécriture de la v95.

### Option 2 — Studio incrémental (recommandé)

**Lot 1** : nom, orientation, longueur, hauteur, cimaise, enduit, capacité, ordre. Prévisualisation 2D. Aucune porte, aucune jonction.
**Lot 2** : arche de porte et rôle.
**Lot 3** : jonctions et portes (lecture puis édition).
**Lot 4** : création d'un mur neuf dans une pièce existante.

Chaque lot est livrable et testable seul. Le lot 1 couvre 80 % du besoin réel : corriger un mur trop court, changer un enduit, remonter une cimaise.

### Option 3 — Lecture seule enrichie

Afficher la géométrie et l'enduit, sans édition.

- **Avantage** : zéro risque.
- **Inconvénient** : ne répond pas à la demande. À écarter comme livraison, utile seulement comme étape de diagnostic.

## 5. Proposition de conception (lot 1)

### 5.1 Écran

Trois zones :

1. **Liste** des murs de la pièce, avec finition, longueur, hauteur, cimaise, état.
2. **Élévation** du mur sélectionné, à l'échelle, avec plinthe, cimaise, œuvres, arche si elle existe.
3. **Panneau de réglages** : nom, orientation, longueur, hauteur, cimaise, enduit, capacité, ordre, boutons Appliquer / Annuler.

Comportements :

- l'élévation se redessine en direct pendant la saisie ;
- les œuvres sont affichées mais non déplaçables dans ce lot (le repositionnement est la fonction 1) ;
- un changement de longueur ou de cimaise qui rend une œuvre hors cadre est signalé avant sauvegarde ;
- l'enduit est prévisualisé par sa texture ou sa couleur ;
- aucune suppression ; l'archivage reste le seul retrait.

### 5.2 Validation

- longueur 200–3000 cm, pas 0, pas négative ;
- hauteur 200–600 cm ;
- cimaise 80–260 cm et `cimaise ≤ hauteur - 40` ;
- arche 0–2000 cm et `arche ≤ largeur - 120`, sinon ramenée à 0 ;
- capacité 1–32 ;
- enduit parmi les 11 ;
- orientation parmi les 4 ;
- nom non vide, 80 caractères maximum ;
- une pièce existante ;
- aucun chevauchement de porte après modification (si arche) ;
- aucune œuvre ne doit se retrouver dans le vide ou sous la plinthe.

### 5.3 API

`PATCH /api/admin/salles/murs/:id` (étendre l'existant) ou `POST /api/admin/salles/murs` pour la création.

Corps (lot 1) :

```json
{
  "nom": "Paroi Nord · Maîtres Contemporains",
  "orientation": "north",
  "largeur": 1200,
  "hauteur": 330,
  "cimaise": 158,
  "enduit": "blanc-mat",
  "emplacements": 18,
  "ordre": 11,
  "expectedRev": "ea3d6ca89ab6b1ec"
}
```

Réponses : `200`, `400` (borne), `409` (révision), `502` (relais).

Règles :

- une ligne de mur par requête ;
- 8 cellules maximum ;
- refus des colonnes `-Fx-` ;
- journal avant écriture ;
- lecture après écriture ;
- rollback de la ligne en cas d'échec ;
- pas de suppression, pas de changement de clé primaire.

### 5.4 Révision

La v95 calcule un hash des champs du mur et des placements. La bêta peut :

- reprendre ce hash et le stocker dans une colonne dédiée `REV` ;
- ou comparer les champs envoyés (`expectedLargeur`, `expectedEnduit`, etc.).

Recommandation : hash unique `rev` dans une colonne dédiée, car il couvre aussi les placements et protège le studio complet.

### 5.5 Publication

Comme pour le repositionnement : la visite ne voit rien tant que le snapshot n'est pas régénéré. Le studio doit inclure un bouton « Publier la visite » et un indicateur « modifications en attente ». Sans cela, le propriétaire modifiera un mur et ne verra aucun changement.

## 6. Phases et tâches

### Phase S0 — Contrat de mur (0,5 j)

- [ ] Vérifier les colonnes réelles de l'onglet mur (gid, en-têtes, formules).
- [ ] Décider quelles colonnes sont éditables (lot 1).
- [ ] Définir la colonne de révision.
- [ ] Écrire le contrat dans un document d'une page.
- [ ] Obtenir l'autorisation d'écriture.

### Phase S1 — Modèle et validation (1 j)

- [ ] Étendre le type mur du plan (géométrie, finition, révision).
- [ ] Implémenter les bornes et les contrôles de cohérence.
- [ ] Tests unitaires : 25 cas, dont arche, cimaise, longueur nulle, enduit inconnu.
- [ ] Test de non-régression : les 288 murs existants passent la validation.

### Phase S2 — API (1,5 j)

- [ ] Étendre le store avec `updateMur`.
- [ ] Route PATCH, concurrence, journal, rollback, lecture après écriture.
- [ ] Tests de contrat : 200, 400, 409, 502, journal en échec.
- [ ] Test de verrouillage : deux écritures simultanées, une seule réussit.

### Phase S3 — Écran (2 j)

- [ ] Liste + élévation + panneau.
- [ ] Prévisualisation de l'enduit.
- [ ] Signalement des œuvres impactées.
- [ ] Clavier et contraste.
- [ ] Test manuel : changer la cimaise d'un mur de 12 m, changer un enduit, allonger un mur.

### Phase S4 — Portes et jonctions (2 j, lot 2)

- [ ] Afficher l'arche et les jonctions.
- [ ] Éditer l'arche avec contrôle de dégagement.
- [ ] Refuser une arche qui traverse une œuvre.
- [ ] Tests de collision.

### Phase S5 — Publication (1 j)

- [ ] Bouton Publier, indicateur, capture avant/après.
- [ ] Test de bout en bout : modifier un enduit → publier → visiter.

## 7. Tests d'acceptation

| # | Scénario | Attendu |
| --- | --- | --- |
| 1 | Changer la longueur de 1200 à 1250 | 200, une ligne, valeur relue = 1250 |
| 2 | Longueur 100 cm | refus 400 |
| 3 | Cimaise 300 cm sur mur de 280 | refus 400 |
| 4 | Enduit inconnu | refus 400, mur inchangé |
| 5 | Deux onglets, même mur | second 409 |
| 6 | Relais absent | 502, aucune écriture |
| 7 | Journal en échec | aucune écriture |
| 8 | Rollback après erreur de lecture | ligne restaurée |
| 9 | Arche qui traverse une œuvre | refus, œuvre nommée |
| 10 | Publier puis visiter | nouvel enduit visible |
| 11 | Archiver puis éditer | refus explicite |
| 12 | Les 288 murs existants | validation passante |

## 8. Indicateurs

| Indicateur | Seuil | Mesure |
| --- | --- | --- |
| Temps pour modifier un mur | ≤ 2 min | chrono, 5 essais |
| Champs faux après sauvegarde | 0 | relecture |
| Conflits détectés | 100 % | test concurrent |
| Murs invalides après édition | 0 | contrôle sur les 288 |
| Écritures hors colonnes autorisées | 0 | journal |
| Délai édition → visite | ≤ 10 min | horodatage |
| Tests d'acceptation | 12/12 | CI |

## 9. Risques

| Risque | Gravité | Parade |
| --- | --- | --- |
| Écrire dans une colonne propriétaire | Critique | contrat + GO écrit |
| Casser une œuvre en changeant la géométrie | Élevée | prévisualisation + refus si hors cadre |
| Conflit de révision | Élevée | hash `rev`, 409 |
| Rollback partiel | Élevée | snapshot de ligne + test de panne |
| Complexité des portes/jonctions | Moyenne | lots séparés |
| Visite non publiée | Élevée | bouton Publier + indicateur |

## 10. Questions pour l'auditeur

1. Le lot 1 (géométrie + enduit, sans portes) est-il un livrable acceptable, ou faut-il tout d'un coup ?
2. Faut-il créer des murs, ou seulement éditer les 288 existants ?
3. Le hash `rev` doit-il couvrir les placements, comme la v95 ?
4. Comment traiter les 5 murs présents dans le plan et absents de la géométrie ?
5. Faut-il permettre de changer l'orientation d'un mur, ou est-ce une opération trop risquée pour la 3D ?

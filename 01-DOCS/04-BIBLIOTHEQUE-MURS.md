# Fonction 3 — Bibliothèque de murs

## 1. Problème

Il existe 288 murs, 11 finitions et 6 cadres. Rien ne permet de réutiliser un mur existant comme modèle, ni de comparer deux murs, ni d'appliquer une finition proprement. L'administrateur doit ressaisir chaque champ, avec le risque d'incohérence.

La « bibliothèque de murs » n'existe pas dans la v95 sous ce nom. C'est une demande du propriétaire, cohérente avec la v95 : la v95 avait un catalogue d'enduits (`ENDUITS_MURS`) et de cadres (`CADRES_MURS`), et chaque mur combinait ces valeurs. La bêta doit rendre ce catalogue visible et réutilisable.

## 2. Ce qu'il faut entendre par « bibliothèque »

Trois niveaux, du plus sûr au plus puissant :

1. **Catalogue de finitions** : les 11 enduits et 6 cadres, avec aperçu, usage, description. Lecture seule.
2. **Modèles de murs** : des combinaisons nommées (longueur, hauteur, cimaise, enduit, arche, capacité), issues de murs réels ou créées par le propriétaire. Appliquer un modèle à un mur copie les champs.
3. **Gabarits de salle** : un ensemble de murs types pour une salle (paroi nord, paroi sud, etc.). Plus complexe, à repousser.

Recommandation : niveaux 1 et 2. Le niveau 3 n'a de sens qu'après le studio et le repositionnement.

## 3. État actuel

- Les 11 enduits sont dans `BAT-001…004.json` (`enduits`), avec leur identifiant et probablement leur texture.
- Les 6 cadres sont dans `BAT-*.json` (`cadres`).
- L'administration ne les affiche pas.
- Aucun modèle nommé n'existe.
- Aucune notion de « mur type » dans le classeur.

## 4. Proposition de conception

### 4.1 Catalogue

Une page `/admin/murs/` avec deux onglets :

- **Finitions** : grille des 11 enduits, vignette, nom, nombre de murs qui l'utilisent, contraste, description. Bouton « Voir les murs ».
- **Modèles** : liste des modèles, vignette d'élévation, champs, nombre d'utilisations, bouton « Appliquer ».

### 4.2 Modèles

Un modèle contient :

```json
{
  "id": "MODELE-PAROI-NORD-12M",
  "nom": "Paroi nord 12 m · blanc mat",
  "largeur": 1200,
  "hauteur": 330,
  "cimaise": 158,
  "arche": 0,
  "enduit": "blanc-mat",
  "emplacements": 18,
  "role": "salle",
  "description": "Mur droit, cimaise 1,58 m, 18 places."
}
```

Provenance :

- **Dérivé** : calculé automatiquement à partir des murs existants (par exemple, la combinaison la plus fréquente par orientation). Aucune écriture.
- **Curaté** : créé par le propriétaire, stocké dans une feuille dédiée ou un fichier JSON versionné.

Recommandation : commencer par les modèles **dérivés** (zéro écriture, zéro risque), puis ajouter la curation si le besoin est confirmé.

### 4.3 Appliquer un modèle

Appliquer un modèle à un mur, c'est écrire les champs du mur (fonction 2). Il n'y a pas de nouvelle écriture : l'opération réutilise l'API du studio.

- prévisualisation avant / après ;
- confirmation ;
- refus si une œuvre devient hors cadre ;
- refus si le mur est archivé ;
- journal ;
- possibilité d'annuler.

### 4.4 Création d'un modèle

Deux options :

- **A. Fichier JSON versionné** dans le dépôt : simple, relu par l'administration, aucune écriture classeur. Le propriétaire ne peut pas créer un modèle sans passer par nous.
- **B. Feuille `MODELE_MUR`** : le propriétaire crée ses modèles. Demande un nouveau contrat d'onglet et une écriture.
- **C. « Enregistrer ce mur comme modèle »** : copie les champs du mur dans un fichier ou une feuille.

Recommandation : **A** pour la bêta, **C** ensuite si le propriétaire le demande. Ne pas ouvrir un troisième onglet sans nécessité.

## 5. Phases et tâches

### Phase L0 — Catalogue (0,5 j)

- [ ] Extraire les 11 enduits et 6 cadres du snapshot.
- [ ] Générer les vignettes (texture ou couleur).
- [ ] Afficher le nombre d'utilisations par finition.
- [ ] Page en lecture seule, aucun risque.

### Phase L1 — Modèles dérivés (1 j)

- [ ] Calculer les combinaisons fréquentes (orientation, longueur, hauteur, cimaise, enduit).
- [ ] Nommer les 6 à 10 modèles les plus utiles.
- [ ] Afficher une élévation miniature.
- [ ] Trier par usage.

### Phase L2 — Appliquer (1 j)

- [ ] Bouton Appliquer depuis un modèle.
- [ ] Prévisualisation avant / après.
- [ ] Contrôles de cohérence (œuvres, arche, cimaise).
- [ ] Réutiliser l'API du studio ; aucun nouvel endpoint.
- [ ] Journal et annulation.

### Phase L3 — Modèles curatés (1,5 j, optionnel)

- [ ] Décider du stockage (fichier ou feuille).
- [ ] Écran de création / duplication.
- [ ] Validation et versionnage.
- [ ] Tests de non-régression.

## 6. Tests d'acceptation

| # | Scénario | Attendu |
| --- | --- | --- |
| 1 | Ouvrir le catalogue | 11 finitions, 6 cadres, vignettes visibles |
| 2 | Compter les usages | total = 288 murs |
| 3 | Appliquer un modèle à un mur | champs copiés, une seule ligne |
| 4 | Appliquer un modèle incompatible | refus explicite, mur inchangé |
| 5 | Appliquer deux fois | idempotent |
| 6 | Appliquer sur un mur archivé | refus |
| 7 | Modèle avec arche | contrôle de dégagement |
| 8 | Après application, publier | visite à jour |
| 9 | Annuler | champs précédents restaurés |
| 10 | Modèle dérivé supprimé du calcul | l'écran ne casse pas |

## 7. Indicateurs

| Indicateur | Seuil | Mesure |
| --- | --- | --- |
| Temps pour appliquer un modèle | ≤ 2 clics | chrono |
| Champs copiés correctement | 100 % | comparaison |
| Murs cassés après application | 0 | validation |
| Modèles utilisés | ≥ 3 en une semaine | journal |
| Écritures nouvelles | 0 (réutilise le studio) | revue de code |

## 8. Risques

| Risque | Gravité | Parade |
| --- | --- | --- |
| Modèle inadapté à un mur | Moyenne | prévisualisation + refus |
| Duplication de la logique d'écriture | Élevée | réutiliser l'API du studio |
| Catalogue qui mensonge (finitions non utilisées) | Faible | compter les usages |
| Modèles curatés = nouveau schéma | Moyenne | attendre le besoin réel |

## 9. Questions pour l'auditeur

1. La bibliothèque doit-elle être un catalogue de finitions, des modèles de murs, ou les deux ?
2. Les modèles doivent-ils être dérivés automatiquement ou créés par le propriétaire ?
3. Faut-il stocker les modèles dans le classeur ou dans un fichier versionné ?
4. Une bibliothèque sans édition de mur a-t-elle un intérêt, ou faut-il la livrer après le studio ?
5. Comment mesurer l'utilité réelle de cette fonction ?

# Fonction 1 — Repositionner un tableau le long d'un mur

## 1. Problème

L'administration sait déplacer une œuvre **d'un mur à un autre**. Elle ne sait pas la déplacer de quelques centimètres **sur le même mur**, ni changer sa hauteur d'accrochage. Or la v95 le faisait : chaque placement porte `x`, `y`, `largeur`, `hauteur`, `cadre`, et l'écran d'édition enregistrait la liste complète du mur.

Sans cette fonction, un administrateur ne peut pas :

- centrer une œuvre sur une cimaise ;
- corriger un décalage de 5 cm ;
- remonter ou descendre un tableau ;
- répartir six œuvres sur un mur de 12 m sans passer par le classeur.

## 2. État actuel, prouvé

- `plan.json` ne contient **aucune** position x/y.
- `BAT-001…004.json` contient x/y, largeur, hauteur, cadre pour chaque accrochage.
- L'API `PATCH /api/admin/salles/accrochages/:id` n'accepte que `murId` et `expectedMurId`.
- Le store `moveAccrochage` écrit uniquement la colonne B de l'onglet accrochage.
- L'interface ne propose qu'un tiroir « déplacer vers un autre mur ».
- **Même ce déplacement n'apparaît pas dans la visite 3D** : le snapshot est figé au 30/11.

## 3. Options

### Option A — Étendre l'écriture aux colonnes de position existantes

Écrire `x`, `y` (et éventuellement `largeur`, `hauteur`, `cadre`) dans les colonnes du contrat accrochage.

- **Avantages** : une seule source, pas de duplication, la v95 faisait ainsi.
- **Risques** : colonnes du propriétaire, schéma non documenté dans la bêta, écriture multi-colonnes, rollback à construire, conflits avec les formules `-Fx-`.
- **Verdict provisoire** : possible seulement avec autorisation écrite et contrat de colonnes vérifié.

### Option B — Ajouter des colonnes dédiées `-Txt-` (recommandée)

Ajouter quatre colonnes en fin d'onglet accrochage : `POS_X`, `POS_Y`, `POS_L`, `POS_H` (ou `BETA_X`, etc.), clairement identifiées comme un miroir d'édition. Le site les lit en priorité ; si elles sont vides, il retombe sur les colonnes historiques.

- **Avantages** : ne touche pas aux colonnes du propriétaire, réversible, lisible, migration douce, zéro ambiguïté.
- **Inconvénients** : la v95 ne les connaît pas ; il faut un export qui les fusionne ; double lecture à maintenir.
- **Verdict provisoire** : le meilleur compromis pour la bêta.

### Option C — Brouillon local + export

L'administrateur déplace, voit le résultat dans la visite, exporte un fichier, et le classeur est mis à jour ailleurs.

- **Avantages** : zéro écriture, zéro risque.
- **Inconvénients** : ce n'est pas une fonction d'administration, c'est un formulaire. Le propriétaire a explicitement demandé que ça marche.
- **Verdict provisoire** : acceptable comme étape de conception, pas comme livraison.

## 4. Proposition de conception (à auditer)

### 4.1 Écran

Une **élévation du mur** en 2D, à l'échelle, dans l'administration :

- le mur en fond, avec la plinthe, la cimaise et, s'il existe, l'arche de porte ;
- les œuvres déjà accrochées, à leur largeur et hauteur réelles ;
- l'œuvre sélectionnée avec une poignée ;
- glisser horizontalement et verticalement, aimantation au centimètre ;
- affichage en direct de `x`, `y`, `largeur`, `hauteur`, `cadre` ;
- boutons « Annuler » (avant sauvegarde), « Enregistrer », « Revenir à la position d'origine » ;
- avertissement si l'œuvre chevauche une autre, une porte ou une jonction.

### 4.2 Contraintes de validation

Pour un mur de largeur `L`, hauteur `H`, cimaise `C`, arche `A` :

- `0 ≤ x` et `x + largeur ≤ L` ;
- `80 ≤ y` et `y + hauteur ≤ H - 20` (marge de sécurité) ;
- l'œuvre reste dans la zone d'accrochage : `y ≥ 60`, `y + hauteur ≤ C + 80` (à confirmer auprès de la v95) ;
- pas de recouvrement avec une autre œuvre active du même mur (rectangle + 5 cm de marge) ;
- pas de recouvrement avec l'ouverture de porte `[position arche - largeur/2, position arche + largeur/2]` sur toute la hauteur ;
- pas de recouvrement avec une jonction active ;
- largeur et hauteur minimales 20 cm, maximales 300 cm ;
- l'œuvre doit exister au catalogue et ne pas être déjà accrochée ailleurs.

### 4.3 API

`PATCH /api/admin/salles/accrochages/:id`

Corps :

```json
{
  "x": 245,
  "y": 158,
  "expectedX": 240,
  "expectedY": 158,
  "expectedMurId": "MUR-0010"
}
```

Réponses :

- `200` : `{ ok: true, accrochage: { ... }, journalId }` ;
- `400` : position hors mur, chevauchement, œuvre inconnue ;
- `409` : conflit de révision (x/y ou mur ont changé) ;
- `502` : relais classeur indisponible, aucune écriture.

Règles :

- une seule ligne modifiée par requête ;
- jamais plus de quatre cellules (x, y, largeur, hauteur) ;
- refus si une colonne est `-Fx-` ;
- journal avant écriture, avec acteur, ancienne et nouvelle valeur ;
- lecture après écriture et comparaison ;
- rollback si la lecture ne correspond pas ;
- pas de suppression.

### 4.4 Concurrence

La bêta ne connaît pas le hash `rev` de la v95. Deux solutions :

1. **Révision par ligne** : ajouter une colonne `REV` (hash des champs du placement) et la renvoyer au client ; refuser si elle a changé.
2. **Comparaison champ par champ** : le client envoie `expectedX`, `expectedY` ; la lecture précédente sert de garde. Plus simple, suffisant pour un seul éditeur.

Recommandation : commencer par la comparaison champ par champ, puis ajouter `REV` si plusieurs administrateurs travaillent en même temps.

### 4.5 Publication vers la visite

Après écriture, le snapshot 3D doit refléter le changement. Trois voies :

- **A. Delta runtime** : le Worker expose `/visite-data/placements-delta.json` (dernier état des accrochages modifiés) ; la visite fusionne le delta au chargement. Complexité moyenne, effet immédiat.
- **B. Régénération + publication** : un bouton « Publier la visite » régénère `BAT-*.json` depuis le classeur et déclenche le déploiement. Effet différé, mais une seule vérité.
- **C. Lecture directe du classeur au runtime** : rejetée (latence, quotas, secret).

Recommandation : **B** pour la cohérence, avec un indicateur « visite à jour / en retard » dans l'administration. Le delta (A) peut venir ensuite si le propriétaire exige l'instantané.

## 5. Phases et tâches

### Phase R0 — Décision et contrat (0,5 j)

- [ ] Obtenir l'autorisation écrite du propriétaire sur le périmètre d'écriture.
- [ ] Vérifier les colonnes réelles de l'onglet accrochage (gid, en-têtes, `-Fx-`).
- [ ] Choisir Option A ou B ; documenter le contrat.
- [ ] Définir la règle de publication (delta ou régénération).
- [ ] Figer les bornes de validation avec le propriétaire.

**Sortie** : un document d'une page signé, une colonne par champ, zéro ambiguïté.

### Phase R1 — Modèle et validation (1 j)

- [ ] Ajouter x/y/largeur/hauteur au type d'accrochage du plan.
- [ ] Écrire les fonctions de validation (bornes, chevauchement, porte, jonction).
- [ ] Tests unitaires : 20 cas limites, dont arche, cimaise, bord de mur, chevauchement.
- [ ] Jeu de données de test : un mur de 12 m, six œuvres, une porte.

**Sortie** : 100 % des cas passent, aucune écriture.

### Phase R2 — API d'écriture (1 j)

- [ ] Étendre le store avec `moveAccrochagePosition`.
- [ ] Ajouter la route PATCH et le contrôle de concurrence.
- [ ] Journal + lecture après écriture + rollback.
- [ ] Tests de contrat : 200, 400, 409, 502, journal en échec.
- [ ] Test de non-écriture si le relais manque.

**Sortie** : une écriture d'une seule ligne, prouvée par un test qui inspecte la cellule.

### Phase R3 — Écran d'élévation (2 j)

- [ ] Composant d'élévation à l'échelle.
- [ ] Glisser-déposer, aimantation, clavier (flèches ±1 cm, Maj ±10 cm).
- [ ] Affichage des conflits en rouge, message clair.
- [ ] Bouton Enregistrer avec état d'attente et erreur.
- [ ] Test manuel sur un mur de 12 m et un mur de 3 m.
- [ ] Accessibilité : contraste, focus, alternative clavier.

**Sortie** : déplacer une œuvre en trois gestes, sans notice.

### Phase R4 — Publication et preuve (1 j)

- [ ] Bouton « Publier la visite » ou delta.
- [ ] Indicateur « dernière publication » et « modifications en attente ».
- [ ] Régénérer le snapshot, build, gate visuel.
- [ ] Vérifier la position dans la visite (capture avant/après).
- [ ] Test de retour arrière (annuler la dernière écriture).

**Sortie** : la visite montre la nouvelle position, capture à l'appui.

## 6. Tests d'acceptation

| # | Scénario | Attendu |
| --- | --- | --- |
| 1 | Déplacer une œuvre de 10 cm vers la droite | x augmente de 10, aucune autre ligne modifiée |
| 2 | Déplacer au-delà du bord droit | refus 400, aucune écriture |
| 3 | Déplacer sous la cimaise | refus 400, message explicite |
| 4 | Chevauchement avec une autre œuvre | refus 400, œuvre fautive nommée |
| 5 | Déplacement sur une porte | refus 400, aucune écriture |
| 6 | Deux onglets, même œuvre, positions différentes | le second reçoit 409 |
| 7 | Relais indisponible | 502, aucune écriture, journal inchangé |
| 8 | Journal en échec | aucune écriture classeur |
| 9 | Après écriture, relire la cellule | valeur = valeur envoyée |
| 10 | Publier puis ouvrir la visite | l'œuvre est à la nouvelle position |
| 11 | Annuler la dernière écriture | position précédente restaurée |
| 12 | Clavier seul | déplacement possible, focus visible |

## 7. Indicateurs

| Indicateur | Seuil | Mesure |
| --- | --- | --- |
| Temps pour déplacer une œuvre | ≤ 30 s | chrono utilisateur, 5 essais |
| Erreur de position | ≤ 1 cm | comparaison cellule / écran |
| Écritures par action | 1 ligne, ≤ 4 cellules | journal |
| Conflits non détectés | 0 sur 20 essais concurrents | test automatisé |
| Positions hors bornes après sauvegarde | 0 | requête de contrôle |
| Délai écriture → visite | ≤ 10 min | horodatage publication |
| Taux d'échec API | < 1 % | journal, 50 actions |
| Tests d'acceptation | 12/12 | CI |

## 8. Risques

| Risque | Gravité | Parade |
| --- | --- | --- |
| Écrire dans une colonne du propriétaire | Critique | Option B, colonnes dédiées, contrat vérifié |
| Écraser une modification concurrente | Élevée | expectedX/expectedY, 409, rechargement |
| Casser la géométrie 3D | Élevée | validation bornes + test de parité |
| Le propriétaire ne voit pas l'effet | Élevée | publication + indicateur + capture |
| Rollback incomplet | Moyenne | snapshot de ligne avant écriture, test de panne |
| Complexité de l'élévation | Moyenne | composant SVG simple, pas de moteur 3D |

## 9. Questions pour l'auditeur

1. L'Option B (colonnes dédiées) est-elle préférable à l'Option A (colonnes historiques) pour un classeur qui doit rester lisible par la v95 ?
2. Faut-il autoriser le redimensionnement (`largeur`, `hauteur`) ou seulement le déplacement ?
3. La règle de cimaise `y + hauteur ≤ C + 80` est-elle correcte, ou faut-il la déduire de la v95 ?
4. Delta runtime ou régénération : quel compromis coût / fraîcheur recommandez-vous ?
5. Comment prouver au propriétaire, sans jargon, que la position a bien changé ?

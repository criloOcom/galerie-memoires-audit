# Décisions qui appartiennent au propriétaire

Ces questions ne sont pas techniques. Elles déterminent ce que le site a le droit de faire au classeur, et donc ce qui peut être livré.

## D1 — Périmètre d'écriture

**Question** : le site peut-il écrire la position d'un tableau sur son mur et les caractéristiques d'un mur (longueur, hauteur, cimaise, enduit) ?

- **Oui** : les trois fonctions peuvent être livrées, avec journal, contrôle et retour arrière.
- **Non** : on ne peut livrer qu'un catalogue en lecture et des brouillons non enregistrés.

**Recommandation** : oui, mais dans des **colonnes dédiées** ajoutées en fin d'onglet, jamais dans les colonnes existantes du propriétaire. Le classeur reste maître, et la v95 continue de fonctionner.

**Impact** : sans cette décision, 60 % du chantier s'arrête.

## D2 — Publication vers la visite

**Question** : après une modification, la visite doit-elle se mettre à jour tout de suite, ou au moment où l'on clique sur « Publier » ?

- **Immédiat** : plus agréable, plus complexe, un delta à maintenir.
- **Publier** : plus simple, plus sûr, un bouton et un indicateur « modifications en attente ».

**Recommandation** : « Publier » pour la première version. Le propriétaire voit clairement ce qui est en ligne et ce qui ne l'est pas. L'immédiat pourra venir après.

## D3 — Créer des murs ou seulement modifier les 288 existants ?

**Question** : le studio doit-il permettre d'ajouter un mur neuf dans une salle, ou seulement corriger les murs existants ?

- **Modifier seulement** : couvre l'essentiel, moins de risque, pas de nouvelle géométrie de salle.
- **Créer aussi** : plus puissant, mais il faut gérer l'ordre, les jonctions et la cohérence de la salle.

**Recommandation** : modifier d'abord. Créer ensuite, après le pilote.

## D4 — Redimensionner les tableaux ou seulement les déplacer ?

**Question** : dans l'écran d'élévation, peut-on changer la largeur et la hauteur d'un tableau, ou seulement sa position ?

- **Déplacer seulement** : plus simple, moins de risque de déformer une œuvre.
- **Déplacer et redimensionner** : utile pour les cadres, mais demande des règles supplémentaires.

**Recommandation** : déplacer d'abord. Le redimensionnement est une seconde étape.

## D5 — Portes et jonctions

**Question** : le studio doit-il éditer les portes et les jonctions, ou seulement afficher leur position pour éviter les collisions ?

- **Afficher** : suffisant pour ne pas accrocher un tableau dans une porte.
- **Éditer** : parité v95, mais chantier beaucoup plus lourd.

**Recommandation** : afficher et contrôler d'abord. Éditer seulement si le propriétaire le demande explicitement.

## D6 — Bibliothèque : dérivée ou créée par le propriétaire ?

**Question** : les modèles de murs sont-ils calculés à partir des murs existants, ou créés un par un par le propriétaire ?

- **Dérivés** : zéro saisie, zéro écriture, disponibles tout de suite.
- **Créés** : plus personnels, mais il faut un écran et un stockage.

**Recommandation** : dérivés d'abord (6 à 10 modèles utiles), création ensuite si l'usage le justifie.

## D7 — Qui peut éditer ?

**Question** : une seule personne (le propriétaire) ou plusieurs administrateurs ?

- **Une** : concurrence rare, comparaison champ par champ suffisante.
- **Plusieurs** : il faut un hash de révision et des conflits visibles.

**Recommandation** : une seule personne au début. Le hash reste utile pour se protéger d'un double onglet.

## D8 — Combien de temps le propriétaire accepte-t-il d'attendre ?

**Question** : vaut-il mieux livrer une fonction par semaine, utilisable, ou tout à la fin ?

**Recommandation** : une fonction par semaine, dans cet ordre :

1. repositionnement (le plus attendu) ;
2. studio des murs (géométrie + enduit) ;
3. bibliothèque ;
4. portes et jonctions si nécessaire.

## D9 — Preuve attendue

**Question** : qu'est-ce qui prouve, pour le propriétaire, que la fonction marche ?

**Recommandation** : une capture avant / après dans la visite, plus un chiffre : « déplacé de 12 cm, visible en 4 minutes ». Pas de rapport technique.

## D10 — Tests préexistants

**Question** : faut-il réparer les 16 tests en échec avant ce chantier ?

**Recommandation** : non, sauf s'ils touchent l'administration ou la visite. Ils sont suivis séparément. En revanche, aucun nouveau test ne doit échouer.

## Tableau de décision

| Décision | Recommandation | Bloque | Coût si refus |
| --- | --- | --- | --- |
| D1 écriture | oui, colonnes dédiées | tout le chantier | 60 % |
| D2 publication | bouton Publier | visibilité | edits invisibles |
| D3 création | plus tard | studio | limité |
| D4 redimension | plus tard | reposition | limité |
| D5 portes | affichage seul | studio | modéré |
| D6 modèles | dérivés | bibliothèque | faible |
| D7 éditeurs | un seul | concurrence | faible |
| D8 rythme | une fonction/semaine | confiance | élevé |
| D9 preuve | capture avant/après | adhésion | élevé |
| D10 tests | plus tard | CI | faible |

## Ce que l'auditeur doit dire

Pour chaque décision : confirmer ou corriger la recommandation, et expliquer en une phrase le coût pour le propriétaire. Si une décision peut être évitée, le dire.

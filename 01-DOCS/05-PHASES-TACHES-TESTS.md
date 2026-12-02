# Phases, tâches, tests et indicateurs — plan consolidé

Ce document est le plan que l'auditeur doit challenger. Il suppose que le propriétaire autorise un périmètre d'écriture élargi. Sans cette autorisation, seules les phases de lecture (catalogue, prévisualisation) sont réalisables.

## 1. Vue d'ensemble

| Phase | Objet | Durée | Dépend de | Sortie |
| --- | --- | --- | --- | --- |
| P0 | Décision, contrat d'écriture, publication | 1 j | propriétaire | document signé, colonnes figées |
| P1 | Modèle de données et validation | 1,5 j | P0 | types, validateurs, tests unitaires |
| P2 | API d'écriture (positions + murs) | 2 j | P1 | routes, journal, rollback, tests contrat |
| P3 | Écran de repositionnement | 2 j | P2 | élévation, glisser, tests |
| P4 | Studio des murs (lot 1) | 2 j | P2 | édition géométrie + enduit |
| P5 | Bibliothèque (catalogue + modèles) | 1,5 j | P4 | page catalogue, application |
| P6 | Publication et preuves | 1 j | P3–P5 | bouton Publier, captures, gate |
| P7 | Pilote une salle, puis généralisation | 1 j | P6 | 1 salle validée, puis 10 murs |

Total : **12 jours ouvrés** pour un développeur, hors temps de décision et hors imprévus. C'est une estimation à challenger.

## 2. P0 — Décision et contrat

### Tâches

- [ ] Le propriétaire autorise par écrit l'écriture des positions et des champs de mur.
- [ ] Vérifier les colonnes réelles (gid, en-tête, `-Fx-`) de l'onglet accrochage et de l'onglet mur.
- [ ] Choisir : colonnes historiques ou colonnes dédiées.
- [ ] Définir la colonne de révision.
- [ ] Définir la règle de publication (delta ou régénération).
- [ ] Définir qui peut éditer (Cloudflare Access, un seul compte ou plusieurs).
- [ ] Écrire le contrat : une colonne, un champ, une borne, un exemple.

### Critère de sortie

Un document d'une page, relu par le propriétaire, qui dit exactement ce que le site a le droit d'écrire. Aucune ligne de code avant.

## 3. P1 — Modèle et validation

### Tâches

- [ ] Étendre le type `AccrochagePlan` avec `x`, `y`, `largeur`, `hauteur`, `cadre`.
- [ ] Étendre le type `MurPlan` avec `largeur`, `hauteur`, `cimaise`, `arche`, `enduit`, `role`, `rev`.
- [ ] Écrire `validerPlacement(mur, placement, autres)`.
- [ ] Écrire `validerMur(mur)`.
- [ ] Écrire `degagerDesPortes(placement, portes)`.
- [ ] Tests unitaires : bornes, chevauchements, arche, cimaise, valeurs vides, valeurs négatives, chaînes numériques.

### Critère de sortie

Les 288 murs et 748 accrochages existants passent la validation sans erreur. Les 20 cas limites produisent le bon refus.

## 4. P2 — API

### Tâches

- [ ] `PATCH /api/admin/salles/accrochages/:id` : x, y, largeur, hauteur, expectedX/Y.
- [ ] `PATCH /api/admin/salles/murs/:id` : nom, orientation, longueur, hauteur, cimaise, enduit, capacité, ordre, rev.
- [ ] Fonction de lecture avant écriture.
- [ ] Journal avant écriture, avec acteur et valeurs.
- [ ] Écriture d'une seule ligne, colonnes autorisées uniquement.
- [ ] Lecture après écriture, comparaison, rollback si écart.
- [ ] Gestion 400 / 409 / 502.
- [ ] Tests de contrat avec un faux relais Sheets.

### Critère de sortie

Chaque test prouve : une seule ligne modifiée, aucune écriture si erreur, rollback complet, journal présent.

## 5. P3 — Repositionnement

### Tâches

- [ ] Composant d'élévation SVG.
- [ ] Échelle, plinthe, cimaise, arche.
- [ ] Œuvres en rectangles, titre au survol.
- [ ] Glisser horizontal/vertical, aimantation 1 cm.
- [ ] Clavier : flèches 1 cm, Maj 10 cm.
- [ ] Conflits en rouge, message en français.
- [ ] Bouton Enregistrer, état d'attente, erreur.
- [ ] Test manuel sur mur de 3 m et mur de 12 m.

### Critère de sortie

Déplacer une œuvre en moins de 30 secondes, sans notice, avec un retour visuel immédiat.

## 6. P4 — Studio des murs

### Tâches

- [ ] Liste des murs de la pièce avec finition et dimensions.
- [ ] Élévation du mur.
- [ ] Panneau de réglages (8 champs du lot 1).
- [ ] Prévisualisation de l'enduit.
- [ ] Signalement des œuvres impactées.
- [ ] Enregistrer / Annuler.
- [ ] Test manuel : allonger un mur, changer la cimaise, changer l'enduit.

### Critère de sortie

Modifier un mur en moins de 2 minutes, avec prévisualisation, sans casser une œuvre.

## 7. P5 — Bibliothèque

### Tâches

- [ ] Extraire les 11 finitions et 6 cadres.
- [ ] Vignettes et compteurs d'usage.
- [ ] 6 à 10 modèles dérivés.
- [ ] Appliquer un modèle via l'API du studio.
- [ ] Prévisualisation avant / après.
- [ ] Tests d'idempotence et de refus.

### Critère de sortie

Appliquer un modèle en deux clics, avec preuve que le mur est identique au modèle après relecture.

## 8. P6 — Publication

### Tâches

- [ ] Bouton « Publier la visite ».
- [ ] Indicateur « dernière publication » et « modifications en attente ».
- [ ] Régénérer le snapshot (BAT + bootstrap) ou appliquer le delta.
- [ ] Build, gate visuel, capture avant / après.
- [ ] Test de retour arrière.

### Critère de sortie

Une modification est visible dans la visite en moins de 10 minutes, avec capture et horodatage.

## 9. P7 — Pilote

### Tâches

- [ ] Choisir une salle représentative : 6 à 10 œuvres, une porte, un mur de jonction.
- [ ] Former le propriétaire en 10 minutes.
- [ ] Le laisser faire seul : déplacer une œuvre, changer un enduit, appliquer un modèle.
- [ ] Relever les frictions.
- [ ] Corriger avant généralisation.
- [ ] Étendre à 10 murs, puis à toutes les salles.

### Critère de sortie

Le propriétaire réussit les trois gestes sans aide, et le résultat est visible dans la visite.

## 10. Pyramide de tests

| Niveau | Outil | Ce qui est couvert | Nombre cible |
| --- | --- | --- | --- |
| Unitaire | Bun test | validation, bornes, chevauchements | 40 |
| Contrat | Node test + faux relais | API, journal, rollback, conflits | 20 |
| Intégration | Node test + plan réel | 288 murs, 748 accrochages | 10 |
| Interface | CDP / capture | élévation, glisser, erreur | 8 |
| Visuel | gate + capture | enduit, position dans la visite | 6 |
| Performance | chrono + Lighthouse | temps de chargement, latence API | 4 |

## 11. Indicateurs de succès

### Indicateurs produit

| Indicateur | Seuil | Méthode |
| --- | --- | --- |
| Déplacer une œuvre | ≤ 30 s | chrono, 5 essais |
| Modifier un mur | ≤ 2 min | chrono, 5 essais |
| Appliquer un modèle | ≤ 2 clics | observation |
| Propriétaire autonome | 3/3 gestes | test réel |
| Effet visible dans la visite | ≤ 10 min | horodatage |
| Régression visuelle | 0 | gate + revue |

### Indicateurs techniques

| Indicateur | Seuil | Méthode |
| --- | --- | --- |
| Écritures hors périmètre | 0 | journal |
| Lignes modifiées par action | 1 | test |
| Conflits détectés | 100 % | 20 essais concurrents |
| Rollback réussi | 100 % | test de panne |
| Latence API p95 | < 800 ms | journal |
| Taux d'erreur API | < 1 % | journal |
| Tests d'acceptation | 100 % | CI |
| Build | < 60 s | CI |

### Indicateurs de qualité de données

| Indicateur | Seuil | Méthode |
| --- | --- | --- |
| Murs valides | 288/288 | validation |
| Accrochages valides | 748/748 | validation |
| Positions hors bornes | 0 | requête |
| Doubles accrochages | 0 | requête |
| Œuvres dans une porte | 0 | requête |
| Écart plan / géométrie | documenté | rapport |

## 12. Definition of Done

Une fonction est « finie » si :

1. le code est fusionné après CI verte ;
2. les tests d'acceptation passent ;
3. une capture ou une preuve rejouable existe ;
4. la documentation est à jour ;
5. le propriétaire a réussi le geste seul ;
6. la visite montre le résultat ;
7. aucun test préexistant n'a été cassé ;
8. le journal contient l'action.

## 13. Rollback et sécurité

- Avant chaque écriture : snapshot de la ligne.
- En cas d'échec : restauration de la ligne, désactivation des lignes créées.
- Pas de suppression : archivage uniquement.
- Si le journal échoue : aucune écriture.
- Si la lecture après écriture diverge : rollback et alerte.
- Si le propriétaire veut revenir en arrière : bouton « Annuler la dernière modification » (journal), pendant 24 h.

## 14. Ce que l'auditeur doit challenger

1. La durée de 12 jours est-elle réaliste ?
2. La phase P0 est-elle suffisante, ou faut-il un audit de schéma plus profond ?
3. La publication par régénération est-elle acceptable, ou faut-il un delta immédiat ?
4. Le pilote sur une salle est-il le bon niveau de risque ?
5. Manque-t-il une phase de formation ou de documentation propriétaire ?
6. Les indicateurs sont-ils mesurables sans outil payant ?

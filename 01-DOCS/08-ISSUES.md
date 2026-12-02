# Issues GitHub qui portent le plan

État au 2026-12-02 01:00 Europe/Paris. Toutes les issues sont dans `criloOcom/galerie-memoires`.

| Issue | Titre | Rôle | État |
| --- | --- | --- | --- |
| [#101](https://github.com/criloOcom/galerie-memoires/issues/101) | Audit indépendant Vibe | relecture du plan | rapport rendu : NO-GO, voir addendum |
| [#96](https://github.com/criloOcom/galerie-memoires/issues/96) | Décision : périmètre d'écriture et publication | bloquant | à décider |
| [#97](https://github.com/criloOcom/galerie-memoires/issues/97) | Repositionner un tableau le long d'un mur | fonction 1 | bloquée par #96 et #101 |
| [#98](https://github.com/criloOcom/galerie-memoires/issues/98) | Studio des murs — géométrie et finition | fonction 2 | bloquée par #96 et #101 |
| [#99](https://github.com/criloOcom/galerie-memoires/issues/99) | Bibliothèque de murs — catalogue et modèles | fonction 3 | bloquée par #98 et #101 |
| [#100](https://github.com/criloOcom/galerie-memoires/issues/100) | Vignette basse résolution (LQIP) | hors audit admin | peut avancer seule |

## Ce que l'auditeur doit regarder dans les issues

- Les critères d'acceptation sont-ils vérifiables, ou déclaratifs ?
- Les dépendances sont-elles correctes ?
- Manque-t-il une issue (schéma, révision, rollback, formation, documentation propriétaire) ?
- Les indicateurs sont-ils mesurables sans outil payant ?
- Une issue est-elle trop grosse pour être livrée en une semaine ?

## Phase P-1 ajoutée par l’audit

Le rapport Vibe impose une phase préalable : **créer le générateur de snapshot `BAT-001…004.json` et le bouton « Publier la visite »**. Sans elle, aucune écriture n’est visible. Elle doit être traitée avant les fonctions 1 à 3.

## Règle de blocage

Aucune écriture dans le classeur avant la décision #96. Aucun code des fonctions 1 à 3 avant le rapport #101. La vignette #100 ne touche pas au classeur et peut être traitée en parallèle.

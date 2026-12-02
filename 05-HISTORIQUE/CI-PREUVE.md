# Preuve CI — dépôt privé de production

Le dépôt public d’audit est un **snapshot de relecture**, pas un environnement exécutable : il ne contient pas toutes les données runtime, les médias ni la configuration de déploiement.

Le workflow public a été retiré pour ne pas laisser croire qu’il valide ce snapshot. Les exécutions réelles ont lieu dans le dépôt privé `criloOcom/galerie-memoires`.

## Cycle UX final

| PR | Vérification | Résultat |
| --- | --- | --- |
| #126 | Tests, construction et propreté | pass |
| #126 | Parité décor pré-prod → site natif | pass |
| #127 | Tests, construction et propreté | pass |
| #127 | Parité décor pré-prod → site natif | pass |
| #128 | Tests, construction et propreté | pass |
| #128 | Parité décor pré-prod → site natif | pass |
| #129 | Tests, construction et propreté | pass |
| #129 | Parité décor pré-prod → site natif | pass |
| #130 | Tests, construction et propreté | pass |
| #130 | Parité décor pré-prod → site natif | pass |
| #131 | Tests, construction et propreté | pass |
| #131 | Parité décor pré-prod → site natif | pass |
| #132 | Tests, construction et propreté | pass |
| #132 | Parité décor pré-prod → site natif | pass |
| #133 | Tests, construction et propreté | pass |
| #133 | Parité décor pré-prod → site natif | pass |
| #134 | Tests, construction et propreté | pass |
| #134 | Parité décor pré-prod → site natif | pass |
| #135 | Tests, construction et propreté | pass |
| #135 | Parité décor pré-prod → site natif | pass |
| #136 | Tests, construction et propreté | pass |
| #136 | Parité décor pré-prod → site natif | pass |

## Résultat local final

- `npm test` : 47 tests Bun + 5 tests Node, 0 échec.
- `bun run build` : 1 543 pages.
- Révision bêta déployée : `95aea35`.
- Captures finales : `04-CAPTURES/ux-final-*.png`.
- Aucune écriture dans Google Sheets.

La commande Bun de la CI inclut visite-live, salles-sheets-write, sheet-layout, recadrage, LQIP, cache d’œuvres et le test du cartel/lien direct.

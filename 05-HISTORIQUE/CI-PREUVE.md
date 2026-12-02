# Preuve CI — dépôt privé de production

Le dépôt public d’audit est un snapshot de relecture ; il ne contient pas toutes les données nécessaires au build. Les exécutions réelles ont lieu dans le dépôt privé `criloOcom/galerie-memoires`.

| PR | Vérification | Résultat |
| --- | --- | --- |
| #120 | Tests, construction et propreté | pass |
| #120 | Parité décor pré-prod → site natif | pass |
| #122 | Tests, construction et propreté | pass |
| #122 | Parité décor pré-prod → site natif | pass |

Le workflow correspondant est fourni dans `.github/workflows/verifier.yml`. La commande Bun inclut visite-live, salles-sheets-write, sheet-layout, recadrage et LQIP.

Les résultats détaillés restent consultables par le propriétaire dans le dépôt privé ; ils ne sont pas rejoués dans ce dépôt public.

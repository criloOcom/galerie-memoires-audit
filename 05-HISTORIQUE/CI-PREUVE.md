# Preuve CI — dépôt privé de production

Le dépôt public d’audit est un **snapshot de relecture**, pas un environnement exécutable : il ne contient pas toutes les données runtime, les médias ni la configuration de déploiement.

Le workflow public a été retiré pour ne pas laisser croire qu’il valide ce snapshot. Les exécutions réelles ont lieu dans le dépôt privé `criloOcom/galerie-memoires`.

| PR | Vérification | Résultat |
| --- | --- | --- |
| #120 | Tests, construction et propreté | pass |
| #120 | Parité décor pré-prod → site natif | pass |
| #122 | Tests, construction et propreté | pass |
| #122 | Parité décor pré-prod → site natif | pass |

La commande Bun de la CI privée inclut visite-live, salles-sheets-write, sheet-layout, recadrage et LQIP. Les résultats détaillés restent consultables par le propriétaire dans le dépôt privé.

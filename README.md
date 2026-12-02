# Audit Galerie Mémoires — 2 décembre 2026

Dépôt **public de relecture**. Il contient l’archive complète transmise à l’auditeur indépendant : documentation, pré-production v95, code bêta, tests, échantillon de données, captures avant/après, historique et incident.

Le dépôt de production `criloOcom/galerie-memoires` reste **privé**. Les liens vers ce dépôt privé sont donnés pour le propriétaire ; un auditeur externe ne peut pas les ouvrir et doit utiliser les fichiers de ce dépôt.

## Commencer ici

1. Lire [`00-LIRE-EN-PREMIER.md`](00-LIRE-EN-PREMIER.md) : contexte, état réel, 30 questions, format attendu.
2. Pour l’audit UX : [`01-DOCS/18-AUDIT-UX.md`](01-DOCS/18-AUDIT-UX.md).
3. Pour l’état final des lots A, B et C : [`01-DOCS/20-RECETTE-UX-FINALE.md`](01-DOCS/20-RECETTE-UX-FINALE.md) et [`01-DOCS/19-LOT-A-LIVRE.md`](01-DOCS/19-LOT-A-LIVRE.md).
4. Lire [`AUDIT-COMPLET.md`](AUDIT-COMPLET.md) : brief + documents principaux en un seul fichier.
5. Pour BAT-005 : [`01-DOCS/24-BAT-005-PAVILLON-DECENNIES.md`](01-DOCS/24-BAT-005-PAVILLON-DECENNIES.md).
6. Pour le rapport final consolidé : [`01-DOCS/23-RAPPORT-FINAL.md`](01-DOCS/23-RAPPORT-FINAL.md).
6. Pour la preuve de restauration du classeur : [`07-CONTROLE-LIVE-20261202/RELEVE.md`](07-CONTROLE-LIVE-20261202/RELEVE.md).
7. Parcourir :
   - [`01-DOCS/`](01-DOCS/) — état des lieux, écarts, spécifications, décisions, rapports ;
   - [`02-PREPROD-V95/`](02-PREPROD-V95/) — référence Apps Script ;
   - [`03-CODE-BETA/`](03-CODE-BETA/) — code du musée, Worker, store, admin, tests ;
   - [`04-CAPTURES/`](04-CAPTURES/) — captures finales desktop/mobile et administration ;
   - [`05-HISTORIQUE/`](05-HISTORIQUE/) — journal Git, PR, issues ;
   - [`06-INCIDENT/`](06-INCIDENT/) — incident bibliothèque et note de rendu ;
   - [`07-CONTROLE-LIVE-20261202/`](07-CONTROLE-LIVE-20261202/) — relevé de contrôle live lecture seule + réponses brutes horodatées.

## Règles de l’audit

Aucun fichier modifié. Aucune écriture Google Sheets. Aucun service payant proposé. Distinguer fait vérifié, hypothèse et opinion. Citer le fichier et la phrase pour chaque contradiction. Si une information manque, le dire au lieu de l’inventer.

## Nature du dépôt

- Archive de relecture, pas la production.
- Aucun secret, aucun jeton, aucune donnée binaire lourde.
- Les images de captures sont des vues de l’interface, pas des données du classeur.
- `MANIFEST.sha256` contient les empreintes de tous les fichiers.

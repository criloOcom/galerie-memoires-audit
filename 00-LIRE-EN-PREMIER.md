# Audit indépendant — Galerie Mémoires

**Destinataire :** ChatGPT, en relecture indépendante.
**Demandeur :** Sébastien Grazide, propriétaire.
**Date :** 2026-12-02.
**Dépôt :** `criloOcom/galerie-memoires` (privé — ChatGPT n’y a pas accès ; tous les fichiers utiles sont dans cette archive).
**Bêta :** `https://beta.galeriememoires.fr`, révision `c09ce66`, version « Application du 03/12/2026 10:24 ».
**Référence qualité :** pré-production Apps Script v95.
**Mise à jour :** la recette finale des lots A, B et C est dans [`01-DOCS/20-RECETTE-UX-FINALE.md`](01-DOCS/20-RECETTE-UX-FINALE.md). Les sections 3 et 4 ci-dessous décrivent l’état au début de l’audit ; elles sont partiellement dépassées par les lots A à C.

## 1. Votre mission

Lire l’ensemble des documents, du code et des captures, puis produire un audit indépendant. Vous ne modifiez rien. Vous ne proposez ni service payant, ni migration de framework, ni écriture dans le classeur Google. Vous distinguez clairement :

- **fait vérifié** (fichier, ligne, capture) ;
- **hypothèse** ;
- **opinion**.

Le propriétaire ne lit pas le code : chaque conclusion doit avoir une traduction concrète pour lui.

## 1 bis. Hiérarchie des sources

Les documents `01-DOCS/01` à `09` sont des **états historiques datés**. Les documents `10-PUBLICATION-LIVE.md` à `24-BAT-005-PAVILLON-DECENNIES.md` (révision `c09ce66`) et le code de `03-CODE-BETA/` décrivent l’état courant. En cas de contradiction, le code et les documents 10 à 24 priment. Le relevé de contrôle live est dans `07-CONTROLE-LIVE-20261202/RELEVE.md`. Le fichier agrégé `AUDIT-COMPLET.md` reprend des états antérieurs : il ne doit pas être lu seul.

## 2. Contexte

Le musée 3D « Galerie Mémoires » existe en deux générations :

- **v95** : pré-production Apps Script, rendu DOM 3D, source de vérité historique. Fichiers dans `02-PREPROD-V95/`.
- **bêta** : site Astro/Three.js, Cloudflare Worker, Google Sheet comme source de vérité, snapshot JSON et superposition vivante. Code dans `03-CODE-BETA/`.

Chiffres actuels :

- 4 bâtiments, 72 salles, 288 murs, 748 accrochages, 817 volumes, 1 101 œuvres.
- BAT-001 : 42 salles, 168 murs, 622 accrochages, 817 volumes.
- Le classeur est maître ; le site ne doit jamais écrire dans les colonnes `-Fx-`.
- Contrainte : 0 €, mobile et desktop, aucun service payant.

## 3. Ce qui a été livré récemment

1. **Snapshot vivant** : le Worker lit Mur, Accrochage, Jonction et Volume, superpose au fichier figé et sert `/api/visite/BAT-00x`. Repli atomique sur le figé si un onglet structurant manque. Chargement statique d’abord, vivant en cache de session.
2. **Écriture des positions et des murs** : colonnes dédiées `BET1X`/`BET1Y` (L:M) et `BET1W`…`BET1E` (S:W), résolution des colonnes par la ligne 2, journal, relecture, rollback, garde-fou `-Txt-`/`-Fx-`. Écran `/admin/positions/`.
3. **Colonnes existantes branchées** : recadrage 4 coins, cadres réels (six matières), hauteur de pose des volumes (`yBaseCm`), sans nouvelle colonne.
4. **Rendu** : Neutral Tone Mapping, PMREM partagé, vignettes LQIP 16 px, cache textures en octets réels (48/140 Mo peintures, 24/64 Mo volumes).
5. **Incident** : une écriture accidentelle dans la bibliothèque des IDs a écrasé des lignes 4 à 8 et des colonnes `-Fx-`. Le propriétaire a restauré le fichier. L’incident #1341 est ouvert ; la cause mécanique est documentée dans `06-INCIDENT/`.

## 4. Ce qui n’est pas fait

- Rendu à la demande et gouverneur de qualité.
- FOV adaptatif, accélération/décélération, head-bob, chanfreins de porte, focus calculé.
- Textures de mur (`Mur` J/K).
- Validation automatique des 288 murs / 748 accrochages.
- Hash de révision, rollback par lot, indicateurs P50/P95.
- Test sur appareil réel : le démarrage mesuré sur le serveur (27 s en Chromium logiciel) n’est pas une mesure mobile.

## 5. Structure de l’archive

- `00-LIRE-EN-PREMIER.md` — ce document.
- `01-DOCS/` — dossier d’audit Vibe, état des lieux, spécifications, décisions, rapports, documentation produit.
- `02-PREPROD-V95/` — `Code.gs`, `Visite3D.html`, guide utilisateur, extraits.
- `03-CODE-BETA/` — code du musée, Worker, store, snapshot vivant, admin, tests, échantillon de données.
- `04-CAPTURES/` — captures finales desktop/mobile, administration et archive des premières captures Lot A.
- `05-HISTORIQUE/` — journal Git, PR fusionnées/ouvertes, issues ouvertes.
- `06-INCIDENT/` — note d’incident et note de rendu.
- `MANIFEST.sha256` — empreintes de tous les fichiers.

## 6. Questions d’audit (30)

### A. Données et sécurité

1. La règle « ligne 2 = ID unique, jamais le libellé » est-elle appliquée partout dans le code fourni ? Citez les endroits où ce n’est pas le cas.
2. Le garde-fou `-Fx-` est-il suffisant ? Peut-il être contourné par un appel direct au connecteur ?
3. La fusion vivante est-elle réellement atomique ? Que se passe-t-il si un onglet revient vide, partiel, ou avec un schéma modifié ?
4. Le repli sur le snapshot figé peut-il masquer une panne pendant des jours sans alerte ?
5. Les colonnes `BET1W`…`BET1E` sont libellées « Bâtiment » dans la bibliothèque mais utilisées pour le Mur. Est-ce un risque de sémantique, ou l’ID suffit-il ?
6. Le journal et le rollback cellule par cellule sont-ils suffisants pour une édition de mur ?
7. Que manque-t-il pour un rollback par lot vérifiable ?
8. L’incident bibliothèque pouvait-il être évité par un test automatique ? Lequel ?

### B. Rendu et performance

9. Neutral Tone Mapping + PMREM : est-ce le bon choix pour un musée blanc, ou faut-il AgX/ACES ? Justifiez sur les captures.
10. Le PMREM partagé est-il adapté aux quatre bâtiments, ou faut-il un environnement par bâtiment ?
11. Les vignettes LQIP 16 px sont-elles un bon compromis ? Le chargement limité à la salle courante est-il correct ?
12. Le cache en octets (48/140 Mo, 24/64 Mo) est-il correctement dimensionné pour iOS ?
13. Le rendu continu reste un risque mobile. Quel serait le plan de passage à la demande, sans casser les animations ?
14. Les cadres réels et le recadrage 4 coins sont-ils appliqués sans déformation ? Voyez-vous un défaut sur les captures ?
15. Les textures de mur J/K méritent-elles d’être branchées, ou le procédural suffit-il ?
16. Quelles trois mesures feraient le plus gagner en qualité perçue, à coût nul ?

### C. Administration

17. L’écran `/admin/positions/` est-il utilisable par un non-technicien ? Que manque-t-il ?
18. Le glisser-déposer, l’aimantation et les limites sont-ils corrects ?
19. La validation des positions (bordures, porte, chevauchement) est-elle suffisante ? Que manque-t-il en priorité ?
20. Le studio des murs (géométrie + finition) est-il prêt pour un pilote, ou trop risqué ?
21. La bibliothèque de murs doit-elle être un catalogue, des modèles dérivés, ou les deux ?
22. Comment prouver au propriétaire, sans jargon, qu’une modification est bien visible dans la visite ?

### D. Tests et gouvernance

23. Les tests couvrent-ils les scénarios critiques ? Lesquels manquent ?
24. Le CI et le gate visuel sont-ils suffisants pour éviter une régression comme l’incident bibliothèque ?
25. Les captures avant/après sont-elles comparables ? Le protocole est-il reproductible ?
26. Quels indicateurs P50/P95, mémoire, draw calls, TTFR faut-il imposer ?
27. La documentation permet-elle à un autre agent de reprendre sans casser le classeur ?
28. Quelles règles doivent être mécanisées (et non simplement écrites) ?
29. Que feriez-vous dans les 48 heures, puis dans les 7 jours ?
30. Quelles trois choses refuseriez-vous de faire ?

## 7. Format attendu

Un rapport Markdown en français, 12 pages maximum :

1. Verdict global.
2. Verdict par domaine (données, rendu, administration, tests, gouvernance).
3. Table `Sévérité | Constat | Preuve | Correction`.
4. Contradictions ou affirmations non prouvées, avec fichier et citation.
5. Plan corrigé en phases, avec critères de sortie.
6. Tests et indicateurs, avec seuils.
7. Trois priorités classées par gain/coût.
8. Trois choses à refuser.
9. Synthèse d’une page pour le propriétaire, sans jargon.

Ne supposez pas que les chiffres sont justes : vérifiez-les dans les fichiers et les captures. Si une information manque, dites-le au lieu de l’inventer.

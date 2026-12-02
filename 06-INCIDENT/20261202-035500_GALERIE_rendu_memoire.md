Rôle : orchestrateur · hôte `penguin` → `ovh-openbot` · mission rendu et mémoire · DeepSeek V4.1 Flash (opencode-go) · 2026-12-02 03:55 Europe/Paris · `main` @ `f71d2d9` · bêta « Application du 02/12/2026 03:28 »

# Rendu et mémoire — état après exécution

## 1. Ce qui a été livré

- **Neutral Tone Mapping** (exposition 0,98) et **PMREM partagé** (RoomEnvironment, intensité 0,35).
- **Recadrage 4 coins** appliqué au canvas avant le GPU.
- **Cadres réels** : six matières depuis `bat.cadres`, cadre d'accrochage respecté.
- **Hauteur de pose des volumes** : 232 masques avec `yBaseCm` réel, lus depuis Volume L.
- **Vignettes LQIP** : 1 731 fichiers de 16 px, 207 Ko, chargées pour la salle courante ou à moins de 8 m.
- **Cache en octets réels** : 48 Mo mobile / 140 Mo desktop pour les peintures, 24/64 Mo pour les volumes, salle courante épinglée.
- **Garde-fou `-Fx-`** : détection de la ligne des marqueurs (ligne 6 pour Mur/Accrochage, ligne 5 pour la bibliothèque) et refus de toute colonne non `-Txt-`.

## 2. Preuves

- PR #110 (garde-fou), #111 (colonnes), #112 (Neutral/PMREM), #113 (LQIP), #114 (LQIP salle courante), #115 (cache octets), #116 (documentation).
- Tests : 10/10 cache/LQIP/recadrage, 40 tests du musée, build 1 543 pages.
- Snapshot vivant : 168 murs, 622 accrochages, 55 jonctions, 817 volumes, 232 `yBaseCm`.
- Captures avant/après : `~/GALERIE-AUDIT/captures-ref-20261202/`.
- Aucune écriture dans le classeur. Aucune colonne ajoutée.

## 3. Ce qui reste

- Rendu à la demande et gouverneur de qualité.
- FOV adaptatif, accélération/décélération, head-bob, chanfreins de porte, focus calculé.
- Textures de mur (`Mur` J/K).
- Validation automatique des 288 murs / 748 accrochages.
- Hash de révision, rollback par lot, indicateurs P50/P95.
- Test sur appareil réel : le démarrage mesuré sur le serveur (27 s en Chromium logiciel) n'est pas une mesure mobile.

## 4. Incident bibliothèque

L'incident #1341 reste ouvert. La bibliothèque a été restaurée par le propriétaire. Aucune écriture n'a été refaite depuis. La leçon est appliquée : ligne 2 pour les IDs, ligne de marqueurs détectée, jamais `-Fx-`, backup complet avant toute écriture.

## 5. État du classeur

- Mur : 23 colonnes, S:W conservé (`BET1W`…`BET1E`, marqueurs `-Txt-` en ligne 6), X:AB supprimé.
- Accrochage : L:M (`BET1X`/`BET1Y`, marqueurs ligne 6).
- Bibliothèque : restaurée par le propriétaire ; ne plus y toucher sans GO écrit.

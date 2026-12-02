# Passation finale — Galerie Mémoires après AGY

OpenCode · hôte `penguin` → `ovh-openbot` · clôture de la session AGY et passation · DeepSeek V4.1 Flash (opencode-go) · 2026-12-01 20:30 Europe/Paris · `main` @ `edba0e2` · bêta « Application du 01/12/2026 20:26 »

## 1. État vérifié en ligne

| Contrôle | Résultat |
| --- | --- |
| Révision `main` | `dcc2349` |
| PR #81 | fusionnée — portes adjacentes, fusion des ouvertures, circuits v95, hygiène VRAM |
| PR #82 | fusionnée — collections unifiées sur `ty`, onglets Sheets par gid (R4) |
| Pages construites | 1 541 |
| Visite | HTML 10 048 octets, `visiteCartel` présent, gate visuel PASS |
| `/fr/` `/fr/visite/` `/fr/collections/` | 200 |
| `/admin/` | 302 sans session |
| Collections | `Statue · 332`, plus de `Statue Fétiche` ni `Pipe` |
| CSP / HSTS | présents (`default-src 'self'`, `max-age=31536000`) |
| `noindex` | conservé |

## 2. Ce qu'AGY a réellement livré

- Audit de 23 issues et 57 PR, avec grille de compréhension 20/20 et grille d'audit.
- Deux défauts de fond trouvés et corrigés :
  1. des noms d'onglets Sheets codés en dur (`Œuvre`, `Image`) au lieu des gid — corrigé par `SHEET_GIDS` + `rangeIn` ;
  2. une fuite VRAM résiduelle de la PR #62 : double `loader.load` sur la même URL et absence de `disposeAll()` au démontage — corrigée par déduplication `inFlight` et libération explicite.
- Ajout de corridors et de portes pour rendre les circuits praticables, rétablissement des branches émeraude et carmin, fusion des ouvertures superposées, plaques de salle hors des baies.
- Tests ajoutés (`portes-circuits-v95.test.mjs`, `collections-et-r4.test.mjs`), build vert, PR fusionnées, bêta publiée.
- Endpoint lecture seule `GET /api/admin/parametres/sync-status` et bouton de vérification de fraîcheur, sans écriture classeur.

## 3. Ce qui n'est pas prouvé

- **Marche continue de 10 minutes** : le processus a été lancé à 18 h 14, n'a écrit aucun résultat, et a été arrêté à 19 h 22. Seuls deux relevés (t=0, t=1 min) existent. La stabilité longue reste **UNKNOWN**.
- **Tactile réel** : AGY a validé l'émulation tactile (390×844, quatre directions, 0,98 m par direction, dérive nulle, zéro erreur console). Ce n'est pas un essai sur téléphone physique.
- **Rendu des nouveaux couloirs et portes** : aucun regard humain ni revue indépendante depuis les changements.
- **Tests d'AGY** : écrits par lui-même ; ils ne remplacent pas une revue contradictoire.
- **Cadres et plinthes** après les nouvelles portes : captures AGY favorables, mais non validées par le propriétaire.

## 4. Incident de consommation

- Modèle : Gemini 4 Carbon medium (Antigravity CLI).
- Quota individuel épuisé en moins d'une heure ; réinitialisation annoncée vers 23 h 15.
- Aucun autre modèle payant ne doit être relancé sans plafond explicite.
- Le processus de marche orphelin a été arrêté ; aucun résultat partiel n'a été conservé.

## 5. Points ouverts

1. `#61` reste ouvert : la stabilité longue et l'essai propriétaire manquent.
2. `#65` : PR obsolète encore ouverte, à fermer.
3. 20 alertes Dependabot sur la branche par défaut (1 critique, 4 hautes).
4. 242 échecs de `crilo-intranet-surveillance` sur 24 h (hors galerie, mais bruit d'exploitation).
5. Synchronisation du classeur : endpoint de fraîcheur en lecture seule livré, mais pas de détection automatique ni de republication.
6. Sauvegardes : archive du 01/12 vérifiée (sha256 OK, 88 964 entrées), seuil dynamique en place.

## 6. Suite recommandée, budget 0

1. **Revue indépendante gratuite** (OpenCode ou FreeBuff) des PR #81 et #82, avec captures et lecture du diff.
2. **Test de marche de 10 minutes** relancé proprement, avec relevés chaque minute et arrêt garanti.
3. **Essai propriétaire** sur téléphone réel (tactile + GPU).
4. **Correction uniquement des défauts prouvés**, sans redessiner le musée.
5. **Documentation** de chaque lot dans `_logs`.

## 7. Mise à jour après la revue indépendante (20 h 30)

- Revue indépendante (Mistral Vibe, DeepSeek V4.1 Flash 1017) : **PR #81 fond 13/13 PASS**, **PR #82 fond 8/8 PASS**, **marche de 10 minutes PASS** (11 relevés, 0 perte de contexte WebGL, 0 erreur console, tas stable), **traversée du circuit Or PASS** (8 salles de bout en bout), **11 vues visuelles PASS**.
- Deux FAIL de processus : aucun test automatique en CI, et PR fusionnées sans revue préalable.
- Quatre correctifs de forme livrés en **PR #83** (fusionnée, bêta `edba0e2`, version 20:26) :
  1. CI `verifier.yml` : tests Bun + Node, construction, contrôle des pages et arbre propre ;
  2. `PROJECT-STATUS` corrigé de 1 543 à **1 541** pages ;
  3. libellé admin sans nom d'onglet codé en dur (fallback « plage résolue par gid ») ;
  4. `splitAt` déterministe : la construction ne salit plus les deux JSON suivis.
- Preuves : 19 tests Bun, 21 tests Node, build 1 541 pages, `git status` propre après construction, collections 200, CSP/HSTS présents.
- Reste : les **16 tests préexistants en échec** (identiques avant/après les PR #81/#82), l'essai téléphone réel, l'acceptation esthétique.

## 8. Prompt de reprise pour l'agent suivant

```
Tu reprends Galerie Mémoires après AGY. Lis ~/GALERIE-AUDIT/PASSATION-FINALE.md,
AUDIT-AGY.md et REVUE-EXECUTION.md.

État : main edba0e2, bêta 20:26, PR #81, #82 et #83 fusionnées, collections 332,
CSP/HSTS présents, noindex conservé.

Ta mission : vérifier les PR #81, #82 et #83 (dont la CI), puis un test de marche de
10 minutes avec relevés chaque minute. Tu ne redessines pas le musée.
Budget 0, aucun modèle payant, aucune écriture classeur, aucun DNS.

Rends PASS/FAIL/UNKNOWN avec preuves. Corrige seulement les défauts prouvés,
par branche et PR, avec build, captures et publication bêta.
```

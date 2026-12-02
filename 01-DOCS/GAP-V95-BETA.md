# Écart v95 → bêta — Galerie Mémoires

Exécutant : Mistral Vibe · hôte `penguin` · inventaire avant code · Mistral (Vibe CLI) · 2026-12-01 20 h 30–21 h 10 Europe/Paris · référence `~/GALERIE-AUDIT/preprod/Visite3D.html` (191 982 o, 4 503 lignes) · cible `criloOcom/galerie-memoires` @ `edba0e2` · bêta `https://beta.galeriememoires.fr` (repère « Application du 01/12/2026 20:26 », 10 048 o)

Budget 0,00 €. Aucun modèle payant. Aucune écriture classeur. Aucun DNS. Aucune suppression. Aucun code écrit avant ce document.

## 0. Nature des deux moteurs — à lire avant les écarts

La v95 et la bêta ne rendent pas les œuvres avec la même technique. Cela change la nature de plusieurs « écarts ».

| | v95 (Apps Script) | bêta (Astro + Three.js) |
|---|---|---|
| Murs, sols, plafonds | Three.js | Three.js |
| **Œuvres** | **HTML/CSS** positionné en 3D (`creerTableauCss`, `visite-monde`), occlusion par `clip-path` | **Maillages Three.js** (`makeFrame`) |
| Occlusion | `clipperItemParCheminPortes` : découpe du quad de l'œuvre par les plans de portails, 1er et 2e saut | **aucune** |
| Chargement image | `chargerImageTableau` à la demande, par tableau | `ArtworkCache` LRU, distance 12 m |
| Éclairage | Ambient + Hémisphérique + 2 directionnelles, `ACESFilmic` 1,06, `lightMap` cuit 0,62 | Hémisphérique + clé + remplissage, **aucun tone mapping**, `aoMap` cuit |
| Volumes 3D | `construireVolumesSalle` : 817 volumes placés | **non placés** |

Conséquence : l'occlusion v95 **ne se porte pas telle quelle** (elle découpe du DOM). Il faut en retrouver l'effet avec des maillages. Tout le reste se porte.

## 1. Circuits de visite

**v95** — `construireMarquageSolParcours` (l. 2294). Trois circuits : Or `001→008→009→010→011→002`, Émeraude en boucle par `012` puis deux branches, Carmin `001→003→004→005→006→007→020→017`. Une seule pastille de départ dans le hall. Rubans de 0,18 m, trois hauteurs distinctes (0,0067 / 0,0070 / 0,0073). Traversée d'une salle par `waypointsTransit` (l. 2389) :
- **portes en vis-à-vis** → segment droit, le ruban passe **sous le socle de la banquette** (0 à 0,18 m) ;
- **sinon** → un seul coude à 90°, à `min(1,42 ; 0,24 × côté)` du centre.

**bêta** — `circuits.ts`. Trois circuits complets, 115 segments, 8 pastilles, trois départs séparés à ±0,55 m. Mais `waypointsPiece` (l. 270) **contourne systématiquement la banquette** par un anneau à ±2,4 m en X et ±2,0 m en Z, avec un côté différent par circuit (`nom === 'carmin' ? +offZ : -offZ`). `pointArriveeSalle` (l. 327) et les hubs de bifurcation utilisent le même anneau.

**Écart** — La bêta a remplacé le passage droit par une ficelle autour du meuble. C'est visible : le ruban fait un détour de 2 m dans chaque salle. Les trois circuits ne suivent plus le même chemin, ce qui casse la lecture « trois lignes parallèles » de la v95.

**Priorité : P0** (c'est le défaut le plus visible). **Effort : 1 h.**

## 2. Banquettes

**v95** — `construireBanquetteSalle` (l. 2856). Ombre de contact 2,56 × 1,44 m à y = 0,005 ; socle 1,76 × 0,18 × 0,72 à y = 0,09 ; assise 1,92 × 0,28 × 0,84 à y = 0,32. Une banquette par salle, deux dans le hall (à ±2,2 m, z = centre). Trois tons de cuir alternés (cognac / noir / bordeaux). Colliders : 4 segments + 1 boîte.

**bêta** — `architecture.ts:177`. **Géométrie identique** (mêmes trois volumes, mêmes cotes). Deux différences : le hall place les deux banquettes à ±2,35 m et **z + 2,15** (la v95 les met au centre) ; le cuir est toujours cognac.

**Écart** — Aucun écart de structure. Deux écarts cosmétiques : position des banquettes du hall, ton unique.

**Priorité : P2.** **Effort : 15 min.** Non bloquant.

## 3. Cadres de porte

**v95** — `ajouterEmbrasure` (l. 1801). Chambranle mouluré gris ardoise `0x3b4046`, largeur `cw = 0,11`, profondeur `cd = 0,032`, posé **côté salle** (décalé de `cd/2` vers l'intérieur), plus un linteau. Deux montants + un linteau par ouverture, **par face**. Embrasure (joues + soffit) dans l'épaisseur du mur.

**bêta** — `walls.ts:109` `ajouterCadrePorte`. Un **tunnel extrudé d'un seul tenant** à travers le mur, `cw = 0,11`, `prof = épaisseur + 0,044` (débord 22 mm de chaque côté), matériau clair `0xe9e5dc`. Posé une seule fois par porte, dédupliqué.

**Écart** — La bêta est **meilleure** sur la structure (un seul tunnel, pas de doublon, pas de couture). Deux écarts : le cadre est **clair** au lieu d'ardoise, et il ne déborde que de 22 mm. Le débord de 22 mm est trop proche du débord de plinthe (18 mm) : 4 mm d'écart seulement, d'où des faces quasi coplanaires et du scintillement en vision rasante.

**Priorité : P1.** **Effort : 30 min.**

## 4. Plinthes

**v95** — `ajouterMurSegment` (l. 1760). Plinthe en **plan** de 0,14 m de haut, décalée de 4 mm du mur, sur toute la longueur du segment de mur. Pas de découpe à l'ouverture : le segment de mur s'arrête déjà à l'ouverture.

**bêta** — `walls.ts:51`. Plinthe en **boîte** de 0,14 × 0,018, centrée à 9 mm du mur, prolongée de 12 mm aux angles de pièce. Elle s'arrête **exactement** au bord de l'ouverture : sa face de bout est donc coplanaire avec la face de bout du segment de mur, et le cadre ne la couvre pas entièrement.

**Écart** — Face de bout coplanaire → scintillement et « clipping » visible au ras du chambranle. La v95 n'a pas ce défaut parce que sa plinthe est un plan sans épaisseur.

**Priorité : P1.** **Effort : 30 min** (même lot que le cadre).

## 5. Volumes et vitrines

**v95** — `construireVolumesSalle` (l. 2656), `construireIlotsPodiumSalle` (l. 2594), `construireCloisonsSalle` (l. 2552), `orienterVolumesFaceCamera` (l. 2829). Lit `data.volumes`, filtre par `pieceId`, et place :
- **masques** (`type: masque`, `murOrient` renseigné) → tablette-console à 1,18 m sur le mur, tige, ombre portée, image en `alphaTest` ;
- **statues et tabourets** → socle ou **vitrine** (cloche de verre + 4 arêtes métalliques) à `(xM + posX/100, zM + posZ/100)`, hauteur dérivée de `hauteurCm` ;
- **îlots-podiums à gradins** pour les statues en mode `ilot` ;
- **cloisons autoportantes** à mi-hauteur pour les masques en mode `cloison`.

**bêta** — **Rien.** Aucun placement. `BAT-001.json` contient **817 volumes** sur 18 salles, et la bêta ne s'en sert que pour savoir si une œuvre est un volume (`volumes-index.json` → texture de cadre). Aucune cloison, aucun îlot, aucune vitrine.

**Écart** — **817 objets absents.** C'est le plus gros écart de contenu du musée : les salles d'art africain (SAL-025 à SAL-042) sont vides de leurs sculptures et de leurs masques.

Répartition mesurée : `vitrine` 353, `console` 232, `mur-masque` 232 ; `masque` 464, `statue` 346, `tabouret` 7. Salles les plus chargées : SAL-042 (232 masques muraux), SAL-029 (58), SAL-025 (52), SAL-026 (44), SAL-030 (43), SAL-035 (40).

**Priorité : P0.** **Effort : 3 h** (placement + vitrines + consoles + comptage).

## 6. Éclairage

**v95** — `construireEclairagePlafondSalle` (l. 2128). Deux traitements distincts :
- **salle à verrière** → caissons en croix (4 poutres NS + 4 poutres EO), liseré bronze ;
- **salle ordinaire** → **rail périmétrique** à 3,2 cm du plafond + **mini spots orientés** vers les œuvres (cylindre + lentille émissive), jusqu'à 3 spots par mur, positionnés d'après les accrochages réels.

Ambiance : `AmbientLight` 0,24 + `HemisphereLight` 0,84 + deux directionnelles 0,44 / 0,24, `ACESFilmicToneMapping` à 1,06, `lightMap` cuit à 0,62, brouillard 30 → 82 m.

**bêta** — `lighting.ts:53`. Caissons pour **toutes** les salles (y compris sans verrière), plus un panneau lumineux central. Corridors : profils + bandeaux. Ambiance : hémisphérique 1,0 + clé 1,0 + remplissage 0,35, **aucun tone mapping**, `aoMap` cuit, brouillard 26 → 148 m.

**Écart** — Trois écarts : (a) le rail + spots de la v95 a disparu, remplacé par des caissons partout ; (b) pas de tone mapping, donc hautes lumières écrasées ; (c) brouillard repoussé à 148 m, ce qui laisse voir des salles lointaines non éclairées.

**Priorité : P1.** **Effort : 2 h.**

## 7. Occlusion

**v95** — `mettreAJourVisibiliteTableaux` (l. 1578) + `clipperItemParCheminPortes` (l. 1533) + `plansPourOuverture` (l. 1478). Pour chaque tableau : test de face (normale), puis découpe du quad par les **plans de portail** de la chaîne de portes (1er et 2e saut), plus le plan de proximité. Résultat : `clip-path` CSS, `z-index` par distance, et **flou de profondeur** progressif au-delà de 11,5 m hors salle courante. Un tableau hors champ est `display: none`.

**bêta** — **Aucune occlusion.** Tous les maillages sont rendus ; seul le frustum culling de Three.js agit. Les tableaux des salles voisines restent donc visibles à travers les murs si la caméra les cadre par une baie — et surtout, les 622 accrochages sont tous en mémoire.

**Écart** — Pas d'occlusion par portails, pas de flou d'enfoncement, pas de masquage hors champ. Effet secondaire : le coût de rendu ne baisse pas quand on regarde un mur.

**Priorité : P2** (invisible en marche normale, sensible en vue d'ensemble). **Effort : 2 h** pour un équivalent maillage (masquage par salle + distance), pas pour un portage littéral.

## 8. Double-clic / double-tap

**v95** — `avancerVersPointEcran` (l. 3931) + `marcherSansCollision` (l. 3913) + `afficherMarqueurSol` (l. 3889) + `textureMarqueurSol` (l. 3861). Calcul du point de sol par lancer de rayon, distance bornée 1,2 → 11 m, avance par pas de 0,25 m **avec résolution de collision et arrêt propre** si un mur bloque, **glissement fluide** de 0,38 à 0,76 s, **marqueur de sol animé** (anneau doré qui pulse), et rotation partielle du regard vers la cible.

**bêta** — `main.ts:207` `walkToFloor`. N'accepte que `userData.type === 'sol'`. **Téléportation** immédiate (`nav.x = resolved.x`), sans marqueur, sans glissement, sans pas intermédiaire. Le double-tap tactile existe déjà (`onPointerUp`, l. 288) et le `dblclick` aussi (l. 314).

**Écart** — Trois manques : (a) le **tapis** n'a pas de type, donc double-cliquer sur l'allée ne fait rien ; (b) pas de marqueur de cible ; (c) pas de marche fluide — on saute. Le double-tap mobile, lui, est déjà là.

**Priorité : P1.** **Effort : 1 h 30.**

## 9. Joystick

**v95** — `initJoystick` (l. 4074). Capture de pointeur, rayon max 36 % de la largeur, normalisation `joyX`/`joyY`, remise à zéro sur `pointerup` et `pointercancel`.

**bêta** — `main.ts:89`. Capture de pointeur, `pousser`/`relacher`, écrit directement dans les touches `KeyW/A/S/D`.

**Écart** — **Aucun.** La bêta est équivalente, avec en plus le clavier. RAS.

**Priorité : —.** **Effort : 0.**

## 10. Visite guidée

**v95** — **Absente.** Aucune trace de « visite guidée » dans `Visite3D.html`.

**bêta** — `hud.ts:186`, bouton `visiteBtnAutoPlay`, parcours automatique salle par salle.

**Écart** — **Ajout de la bêta, pas une régression.** Rien à porter.

**Priorité : —.** **Effort : 0.**

## 11. Audio / guide vocal

**v95** — **Absent.** Aucun `AudioContext`, aucune synthèse vocale.

**bêta** — `hud.ts:247`, `speechSynthesis` avec annulation et reprise, bouton `visiteBtnGuideVocal`.

**Écart** — **Ajout de la bêta.** Rien à porter. Réserve : dépend de la voix du système, donc rendu variable selon l'appareil.

**Priorité : —.** **Effort : 0.**

## 12. Minimap

**v95** — `rendreMinimap` (l. 3713), `majMinimapCam` (l. 3794), `calculerParcoursMinimap` (l. 3573), `prochaineSalleParcours` (l. 3605). SVG, plan des salles, position caméra, tracé du parcours, salle suivante.

**bêta** — `hud.ts:103` `paintMinimap`. SVG, plan des salles, salle courante, compteur de salles.

**Écart** — La bêta n'affiche **pas le tracé du parcours** ni la **position caméra** sur le plan. Le reste est équivalent.

**Priorité : P2.** **Effort : 45 min.**

## 13. Plan / « Plan & Salle »

**v95** — Bouton `visitePlanBtn` qui ouvre le panneau du plan.

**bêta** — `hud.ts:219`, bouton `visiteBtnPlanSalle`, bascule `is-open` sur la minimap, `aria-pressed`.

**Écart** — **Aucun.** Équivalent.

**Priorité : —.** **Effort : 0.**

## 14. Cartels

**v95** — `creerTableauCss` (l. 1294), `focuserTableau` (l. 1362), `allerOeuvre` (l. 1394), `quitterFocus` (l. 1420). Panneau `visiteCartelInfo` avec titre, sous-titre, bouton « Reculer » et « Ouvrir la fiche ». Approche de l'œuvre par glissement, retour arrière.

**bêta** — `main.ts:230` `inspectPainting` + `visiteCartel` (titre, type, lien fiche, fermeture). Approche à 1,55 m du tableau, orientation du regard.

**Écart** — Équivalent sur le fond. Deux manques : pas de **retour arrière animé** (la v95 a `quitterFocus`), et le lien de fiche est résolu en asynchrone après affichage (léger clignotement).

**Priorité : P2.** **Effort : 30 min.**

## 15. Favoris

**v95** — **Absent** de `Visite3D.html`. Les favoris vivent dans le site (page `fr/favoris`), pas dans la visite.

**bêta** — Page `fr/favoris` + entrée de menu.

**Écart** — **Aucun.** Ce n'est pas une fonction de la visite 3D dans les deux cas.

**Priorité : —.** **Effort : 0.**

## 16. Synthèse — ordre de correction

| # | Objet | Écart | Priorité | Effort |
|---|---|---|---|---|
| 1 | Traces au sol | Contournement des banquettes au lieu du passage droit | **P0** | 1 h |
| 4 | Volumes 3D | **817 objets non placés** | **P0** | 3 h |
| 3 | Cadres | Débord 22 mm au lieu de 26, largeur 0,11 au lieu de 0,14 | P1 | 30 min |
| 4 | Plinthes | Face de bout coplanaire avec le mur | P1 | 30 min |
| 5 | Images | 12 m au lieu de 30, placeholder brun « Œuvre » | P1 | 45 min |
| 6 | Rebond sol→mur | Bande de 0,55 m à travers les baies | P1 | 45 min |
| 7 | Double-clic | Tapis ignoré, pas de marqueur, pas de marche fluide | P1 | 1 h 30 |
| 8 | Éclairage | Rail + spots perdus, pas de tone mapping | P1 | 2 h |
| 7 | Occlusion | Aucune occlusion par portails | P2 | 2 h |
| 12 | Minimap | Pas de tracé de parcours ni de position caméra | P2 | 45 min |
| 14 | Cartels | Pas de retour arrière animé | P2 | 30 min |
| 2 | Banquettes | Position hall, ton unique | P2 | 15 min |
| 9 | Joystick | Aucun | — | 0 |
| 10 | Visite guidée | Ajout bêta | — | 0 |
| 11 | Audio | Ajout bêta | — | 0 |
| 13 | Plan | Aucun | — | 0 |
| 15 | Favoris | Aucun | — | 0 |

**Cinq fonctions sur dix-sept ne sont pas des régressions** : visite guidée, audio, plan, favoris et joystick sont soit des ajouts de la bêta, soit déjà équivalents. Il ne faut donc pas les « restaurer ».

**Deux P0** : les traces au sol et les 817 volumes. Ce sont les deux seuls écarts qui changent la lecture du musée.

**Ce que je ne toucherai pas** : la géométrie des salles, les 42 salles, les 61 volumes de murs, les portes, les accrochages existants, les couleurs d'enduit, la structure des circuits (itinéraires), le nombre de pages. Aucune donnée n'est supprimée.

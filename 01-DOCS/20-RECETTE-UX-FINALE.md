# Recette UX finale — lots A, B et C

> **État antérieur** à la révision `332b658` ; le rapport final consolidé est [`23-RAPPORT-FINAL.md`](23-RAPPORT-FINAL.md).

**Date :** 2026-12-02 16:50 Europe/Paris.
**Révision bêta :** `95aea35`.
**URL :** https://beta.galeriememoires.fr/fr/visite/
**Périmètre :** expérience utilisateur front office et back office. Aucune écriture dans le classeur.
**Méthode :** navigateur automatisé (Chrome headless, CDP), données réelles de la bêta pour le visiteur, données fictives isolées pour l’administration, inspection visuelle des captures.

---

## 1. Résultat général

Les trois lots sont implémentés, testés et déployés en bêta.

| Lot | Contenu | État |
| --- | --- | --- |
| A | Aide des trois gestes, recherche des salles, états d’enregistrement, annulation, messages humains, aides de champs | Livré, testé, validé |
| B | HUD à trois niveaux, salles, caméra douce, cartel enrichi, chargement, mobile, réduction des animations | Livré, testé, validé |
| C | Accrochage, sauvegarde vérifiée, écarts enregistré/visible, confirmations, erreurs près des champs, clavier, tablette/mobile | Livré, testé sur fixture, validé |

La rédaction de production reste suspendue pour des raisons de sécurité hors périmètre (Cloudflare Access, concurrence), conformément au mandat. Aucun test n’a écrit dans Google Sheets.

---

## 2. Matrice visiteur — desktop 1280 × 800

| Parcours | Geste exécuté | Résultat observé | État |
| --- | --- | --- | --- |
| Première arrivée | Ouverture de `/fr/visite/` avec stockage local vide | Aide « Trois gestes pour commencer » affichée ; fond de musée visible ; aucun panneau parasite | PASS |
| Fermeture de l’aide | Bouton « Commencer la visite » | Aide masquée, mémorisée, focus rendu au bouton « ? » | PASS |
| Recherche d’une salle | Bouton Salles, saisie « Dogon » | 1 résultat « Dogon & Djenné (Mali) », salle courante marquée, aucun débordement horizontal | PASS |
| Navigation entre salles | Flèches précédente/suivante et liste | Salle changée, nom courant mis à jour, statut temporaire affiché | PASS |
| Plan | Clic sur une salle du plan | Entrée dans la salle, plan repeint, salle active en doré | PASS |
| Réglages | Ouverture du menu | Bâtiment, parcours, jour clair, vue 35 mm et explication « champ étroit, rendu photographique » | PASS |
| Cartel | Lien direct `?oeuvre=…` | Cartel ouvert, titre, artiste, type, dimensions, visuel, lien de fiche, bouton Retour | PASS |
| Retour du cartel | Bouton « Revenir où j’étais » | Caméra revenue à la pose précédente, cartel fermé | PASS |
| Clavier | Échap sur le panneau Salles | Panneau fermé, focus rendu au bouton Salles | PASS |
| Réduction des animations | `prefers-reduced-motion: reduce` | Média query prise en compte ; durée de transition ramenée à 1 µs | PASS |
| Chargement | Ouverture initiale | Indicateur « Ouverture du musée… », puis « Derniers préparatifs… » avant disparition | PASS |
| Repli WebGL | Test unitaire `visite-webgl-fallback` | Message de repli, meta « visite indisponible », catalogue accessible | PASS |
| Débordement | Mesure `scrollWidth` | 1 265 px utiles pour 1 280 px de fenêtre (barre de défilement), aucun débordement horizontal | PASS |

Captures : `ux-final-desktop-onboarding.png`, `ux-final-desktop-main.png`, `ux-final-desktop-salles.png`, `ux-final-desktop-reglages.png`, `ux-final-desktop-cartel.png`.

---

## 3. Matrice visiteur — mobile 390 × 844

| Parcours | Geste exécuté | Résultat observé | État |
| --- | --- | --- | --- |
| Première arrivée | Stockage local vide | Aide lisible, bouton à 44 px, aucune coupure | PASS |
| Scène | Fermeture de l’aide | Musée visible, HUD compact sur deux rangées, molette tactile, barre de salle | PASS |
| Débordement | Mesure `scrollWidth` | 390 px pour 390 px, aucun débordement | PASS |
| Salles | Ouverture du panneau | 42 salles, recherche, « Vous êtes ici », pas de barre horizontale | PASS |
| Réglages | Ouverture du menu | Panneau en feuille basse, champs à 44 px, explication 35 mm visible | PASS |
| Cartel | Ouverture par lien direct | Cartel en feuille basse, visuel entier, boutons dans le panneau, molette masquée | PASS |
| Chevauchement | Ouverture successives des panneaux | Le cartel ferme les panneaux ; les panneaux ferment le cartel ; la molette disparaît | PASS |
| Cibles tactiles | Mesure des boutons | 44 px minimum sur les commandes principales | PASS |

Captures : `ux-final-mobile-onboarding.png`, `ux-final-mobile-main.png`, `ux-final-mobile-salles.png`, `ux-final-mobile-reglages.png`, `ux-final-mobile-cartel.png`.

---

## 4. Matrice back-office — fixture isolée, 1280 × 800 et 390 × 844

L’administration réelle est derrière Cloudflare Access. Les tests ont utilisé un serveur local de fixture reproduisant `/api/admin/salles` et `/api/visite/BAT-001`. Aucun appel réel au classeur.

| Parcours | Geste exécuté | Résultat observé | État |
| --- | --- | --- | --- |
| Ouverture | Chargement de l’écran | Titre « Accrochage & murs », sous-titre, sélecteurs bâtiment → pièce → mur, état « Chargé » | PASS |
| Libellés | Contrôle des champs | Tous les `input` et `select` ont un label accessible | PASS |
| Clavier | Focus sur un tableau, flèche droite | X passe de 100 à 101 cm, état « Modifications non enregistrées » | PASS |
| Annulation locale | Bouton « Annuler mes changements » | X revient à 100, bandeau orangé disparaît | PASS |
| Sauvegarde position | X = 150, « Enregistrer la position » | État « Visible dans la visite à 14 h 58 », statut explicite | PASS |
| Sauvegarde mur | Largeur = 700, « Enregistrer le mur » | État « Visible dans la visite », mur rechargé à 700 cm | PASS |
| Validation | Largeur = 100, enregistrement | Erreur « La largeur du mur doit être comprise entre 200 et 3000 cm. », champ marqué invalide, aucune écriture | PASS |
| Retour historique | Bouton « Position historique » | Dialogue de confirmation, puis X revient à 100 et état visible | PASS |
| Garde de sélection | Modification non enregistrée puis changement de mur | Dialogue « Modifications non enregistrées » ; annulation restaure le mur et la valeur | PASS |
| Mobile | 390 × 844 | Une colonne, champs à 44 px, élévation à l’échelle sans défilement horizontal, `scrollWidth = 390` | PASS |

Captures : `ux-final-admin-visible.png`, `ux-final-admin-confirm.png`, `ux-final-admin-mobile.png`.

---

## 5. Anomalies trouvées et corrigées pendant la recette

| # | Anomalie | Effet visible | Correction | PR |
| --- | --- | --- | --- | --- |
| 1 | Règle `.is-hidden` absente après recomposition du HUD | Cartel vide, repli WebGL et guide vocal visibles en permanence | Règle rétablie, test visuel | #127 |
| 2 | Message de chargement appelé avant sa définition | Erreur « Cannot access 'B' before initialization », repli WebGL affiché à tort | Fonction déplacée avant usage | #129 |
| 3 | Feuilles admin limitées à la portée Astro | Champs X/Y côte à côte, débordements, panneau mal aligné | Feuilles admin rendues globales à leur page | #132 |
| 4 | Boutons du cartel plus larges que le panneau | Bouton « Revenir » coupé à droite | `box-sizing: border-box` | #133 |
| 5 | Liste des salles avec identifiant trop large | Barre horizontale, identifiant coupé | Nom seul, identifiant en infobulle et libellé accessible | #135 |
| 6 | Molette tactile au-dessus du cartel | Boutons du cartel masqués | Molette masquée dès qu’un panneau est ouvert | #131 |
| 7 | Aide d’accueil par-dessus un lien direct d’œuvre | Cartel caché par la modale | Aide désactivée quand `?oeuvre` est présent | #131 |
| 8 | Texture de l’œuvre ciblée non chargée | Cadre vide derrière le cartel | Chargement prioritaire de l’œuvre ouverte | #136 |
| 9 | Rafale de textures au premier rendu | Gel temporaire du fil principal | Budget de 6 textures par mise à jour, vignettes immédiates | #128 |
| 10 | Indicateur de chargement masqué trop tôt | Page figée sans message | « Derniers préparatifs… » maintenu 1,4 s | #127 |

---

## 6. Tests automatisés et intégration continue

| Vérification | Résultat |
| --- | --- |
| `npm test` | 47 tests Bun + 5 tests Node, 0 échec |
| `bun run build` | 1 543 pages |
| Cache d’œuvres | 7 tests, dont budget et priorité |
| Cartel et lien direct | 3 tests, dont titre, artiste, type, dimensions, visuel et fiche |
| Repli WebGL | 3 tests |
| CI privée, PR #126 à #136 | « Tests, construction et propreté » et « Parité décor » verts à chaque fusion |
| Déploiement bêta | Révision `95aea35`, purge Cloudflare réussie |

---

## 7. Limites honnêtes

- **Administration réelle non testée sur les données du propriétaire.** Elle est derrière Cloudflare Access et le mandat interdit toute écriture Sheet. La fixture reproduit les contrats d’API, pas les particularités de chaque onglet.
- **Pas de téléphone physique.** Les formats 390 × 844 et 1280 × 800 sont émulés ; le confort tactile réel, la chaleur et l’autonomie ne sont pas mesurés.
- **Pas de test avec des visiteurs humains.** Les critères « moins de 30 secondes » et « moins de 15 secondes » sont vérifiés par la structure et les parcours automatisés, pas par une mesure humaine.
- **Rendu headless Software.** Les mesures de fluidité ne sont pas représentatives d’un appareil réel ; le budget de textures réduit les rafales mais ne garantit pas un temps de démarrage fixe.
- **Sécurité, Cloudflare Access, JWT, concurrence** restent hors périmètre de ce cycle, comme demandé. L’édition de production reste suspendue.

---

## 8. Conclusion

Les lots A, B et C sont terminés du point de vue de l’implémentation et de la recette automatisée. Les captures finales correspondent à la révision `95aea35`. Les défauts visibles découverts pendant la recette ont été corrigés et redéployés. Les limites restantes sont documentées et n’empêchent pas l’usage de la bêta en lecture ; elles empêchent seulement d’élargir l’édition de production sans la validation de sécurité séparée.

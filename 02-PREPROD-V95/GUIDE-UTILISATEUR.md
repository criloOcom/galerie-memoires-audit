---
uid: "projets-16-interface-catalogue-guide-utilisateur"
title: "Guide d'utilisation — Catalogue Galerie Mémoires"
description: "Guide simple pour consulter, filtrer, modifier et imprimer une sélection du catalogue Galerie Mémoires."
type: "guide"
date: "2026/11/19"
---

# Guide d'utilisation — Catalogue Galerie Mémoires

Ce guide décrit chaque fonction de l'interface, dans l'ordre où l'on s'en sert.

## 1. Accueil

En tête d'accueil, le bandeau **Entrez dans la galerie virtuelle** offre trois entrées directes : **Entrer dans la visite 3D →**, **Explorer les œuvres** et **Bibliothèque**.

En dessous figurent uniquement les indicateurs du catalogue : **dix indicateurs** synthétiques (dont les sept premiers sont cliquables) ainsi que **six classements interactifs** :

| Bloc | Action au clic |
| --- | --- |
| Œuvres | toutes les œuvres |
| Disponibles | les œuvres non vendues |
| Vendues | les œuvres marquées vendues |
| Artistes | la liste des artistes |
| Cultures | la liste des cultures |
| Collections | la liste des collections |
| Pays | la liste des pays d'origine |
| Types / Avec photo / Recadrées | compteurs de synthèse en direct |

La page **Artistes & Cultures** sépare deux blocs clairement titrés. Le bouton
**Tous** affiche les deux ; les boutons **Artistes** et **Cultures** n'affichent
que le bloc correspondant. Les entrées sans œuvre restent visibles avec « — ».

Les six classements — artistes, cultures, types, collections, pays et continents —
sont cliquables : chaque barre ouvre les œuvres correspondantes, déjà filtrées.
La carte du monde de la page **Pays** permet aussi de sélectionner un pays. Une
œuvre liée à plusieurs pays apparaît dans le total de chacun d'eux ; les totaux
par pays peuvent donc se chevaucher.

## 2. Rechercher

La barre de recherche filtre en direct sur le titre, l'artiste, la collection,
le type, l'année et le pays. Elle bascule automatiquement sur la vue Œuvres.

## 3. Les deux vues de la page Œuvres

- **Cartes** : vignettes avec photo, titre du classeur, artiste et pastille « Vendue ».
- **Tableau** : colonnes choisies par l'utilisateur, tri par clic sur un en-tête et cases de sélection.

Les boutons de vue et les filtres restent visibles en haut de la liste pendant
le défilement. Les cartes et le tableau affichent **100 œuvres par page**. Les
boutons « Précédente » et « Suivante » donnent accès à tout le catalogue, sans
masquer les œuvres restantes.

Le **planisphère** se trouve sur la page **Pays** : la carte est en haut, la
liste des pays en dessous. Un clic sur un pays ouvre les œuvres correspondantes.

Le bouton **Colonnes…** (visible en vue Tableau) ouvre la liste des colonnes
disponibles. Le choix est mémorisé sur l'appareil.

## 4. Les filtres

Quatre filtres se combinent : état (toutes / disponibles / vendues),
collection, type, continent. Le compteur au-dessus de la grille donne
immédiatement le nombre de résultats.

## 5. La fiche d'une œuvre

Un clic sur une œuvre ou une ligne ouvre la fiche, à droite :

- la photo affichée selon le recadrage manuel enregistré, et la galerie des autres photos lues dans la feuille Image ;
- un clic sur la grande photo ouvre une visionneuse avec navigation et zoom ;
- l'origine (pays, continent, drapeau) ;
- une notice de catalogue générée à partir des champs connus ;
- un encart **À propos de l'artiste** (dates et présentation issues de l'onglet Qui) ;
- les œuvres similaires (même artiste, même collection, même type), avec accès direct à leur fiche ou au placement en 3D ;
- tous les champs du classeur (hors champs techniques internes `-XXX-`).

### Recadrer une photo

Sous la grande photo, le bouton **« Recadrer cette photo »** ouvre l'atelier :

1. Quatre poignées délimitent le cadre : haut-gauche, haut-droite, bas-droite, bas-gauche.
2. On les déplace au doigt, ou on saisit les valeurs entre 0 et 1 dans les champs.
3. L'aperçu à droite montre le résultat redressé.
4. **Enregistrer** range les quatre repères dans les colonnes de recadrage dédiées de la feuille **Image**, repérées par leurs clés sur la ligne de la photo. **Effacer** retire le recadrage et rétablit la photo entière.

La photo d'origine n'est jamais modifiée et aucun fichier n'est détouré : le
redressement est calculé à l'affichage. Les quatre repères sont écrits sans toucher
aux colonnes existantes.

Les champs sur fond blanc sont **modifiables**. Ceux qui portent la mention
« calculé » ou l'identifiant principal ne le sont pas : ils sont produits par
le classeur lui-même. Les identifiants artiste, type et collection se modifient
uniquement avec les listes correspondantes, qui affichent des noms lisibles au
lieu des codes.

Trois champs se choisissent dans une liste — Type, Artiste, Collection — ce qui
évite les variantes de nom. L'écran montre le nom; l'identifiant de liaison
reste caché. Si une ancienne valeur n'existe plus dans sa liste, elle est
préservée et signalée au lieu d'être effacée au prochain enregistrement.

Les champs internes **Type Emoji**, **Date** et les colonnes marquées `-XXX-`
ne sont pas affichés dans la fiche ; ils restent préservés dans le classeur.

**Hauteur**, **Largeur** et **Diamètre** sont des champs numériques : on saisit
`75`, sans écrire « cm » dans le champ. Le classeur affiche ensuite « 75 cm »
grâce à son propre format.

### Ajouter une collection

Dans le bloc **Collection**, le bouton **« ＋ Nouvelle collection »** ouvre un
petit formulaire. Après validation, la collection est ajoutée en bas de la
feuille Collection avec un identifiant unique, puis immédiatement affectée à
l'œuvre ouverte. Un nom vide, trop long, déjà existant ou assimilé à une formule
(`=`, `+`, `-`, `@`) est refusé.

## 6. La Bibliothèque

Le menu **Bibliothèque** présente le catalogue sous forme de livres. Six étagères
sont calculées à partir du classeur :

- **Artistes** et **Cultures** : un livre par personne ou par peuple ;
- **Pays** : un livre par pays d’origine ;
- **Continents** : un livre par continent ;
- **Types** : un livre par technique ou catégorie (Statue, Masque, Huile…) ;
- **Collections** : un livre par collection.

Chaque livre s’ouvre en plein écran :

1. **Couverture** : titre, nombre d’œuvres, mosaïque d’images.
2. **Sommaire** : les chapitres du livre, avec leur page.
3. **Double page** : à gauche la description de l’artiste ou la notice du pays,
   du continent, du type ou de la collection ; à droite les œuvres en patchwork.
4. **Navigation** : flèches à l’écran, flèches du clavier, balayage du doigt,
   **Sommaire** pour revenir au sommaire, **✕** pour fermer.

La grille de droite s’adapte au nombre d’œuvres (de 1 à 9 œuvres par page) :
une seule remplit la page, deux la partagent, quatre forment une grille 2 × 2,
cinq un assemblage 3 + 2, six une grille 3 × 2, sept à neuf une grille 3 × 3.
Au-delà, le livre tourne les pages.

Un clic sur une œuvre ouvre sa **fiche habituelle** par-dessus le livre ; on
revient au livre en fermant la fiche. La page de gauche est en lecture seule.

## 7. Vendu / disponible

La case **Vendue**, en haut à droite de la fiche et dans la colonne du tableau
(en Mode Conservateur), indique l'état réellement enregistré. Elle s'écrit
immédiatement, sans passer par Enregistrer. Si quelqu'un a modifié le statut
entre-temps, l'interface demande de recharger au lieu d'écraser ce changement.

## 8. Enregistrer

En Mode Conservateur, le bouton **Enregistrer** envoie ensemble les champs
modifiés de la fiche. Le message en bas indique le nombre de champs enregistrés.
Tout texte interprétable comme formule (`=`, `@`, ou formules en `+` / `-`) est
bloqué ou neutralisé pour garantir l'intégrité du classeur.

## 9. Ce que l'interface ne fait pas

- Créer une nouvelle œuvre.
- Supprimer une œuvre.
- Envoyer un fichier photo : on remplace pour l'instant le lien de l'image.

## 10. Garanties

- Le classeur Google reste la seule source de vérité : l'interface ne conserve
  aucune copie du catalogue. Le dernier enregistrement réversible est gardé
  temporairement afin de permettre le bouton « Annuler ».
- Une colonne qui porte une formule n'est jamais écrite. Le serveur relit le
  marqueur de la ligne 4 et vérifie aussi si la cellule contient une formule.
- L'identifiant primaire d'une œuvre n'est jamais modifié. Les identifiants
  artiste/type/collection ne sont accessibles que par les listes correspondantes.
- Une nouvelle collection est ajoutée en bas de la feuille Collection avec un
  identifiant unique. Aucune ligne existante n'est modifiée.
- Le recadrage est rangé dans les colonnes dédiées repérées par leurs clés
  sur la feuille **Image** ; les autres colonnes ne sont jamais modifiées par
  cette fonction.
- Une hauteur ou une largeur est toujours écrite comme un nombre ; les lettres
  et le mot « cm » sont refusés dans le champ.
- Si le classeur est réorganisé (colonnes déplacées), l'interface suit : elle
  retrouve les colonnes par leur clé, jamais par leur position.
- « Annuler » ne restaure la dernière transaction que si les cellules n'ont pas
  changé depuis et si elle provient de cet onglet de navigateur. Il refuse
  d'écraser une formule ou une modification plus récente.

## 11. En cas de doute

Fermer la fiche sans enregistrer ne perd rien. Le classeur conserve son
historique normal; l'interface garde en plus uniquement la dernière transaction
pour permettre le bouton « Annuler ».

## 12. Impression d'une sélection

En vue Tableau, cochez jusqu'à 60 œuvres puis choisissez **Exporter la
sélection…**. Une planche imprimable s'ouvre, avec un numéro de catalogue, une
image redressée selon le recadrage enregistré (ou entière s'il n'y en a pas),
les métadonnées et une notice par œuvre ; cliquez sur
**Imprimer / Enregistrer en PDF** dans cette page et choisissez l'option PDF du
 navigateur.
L'application ne dépose pas automatiquement le fichier dans Drive. La sélection
reste affichée tant que vous ne la videz pas avec **Vider la sélection**.

## 13. Affichage sur téléphone

La recherche s'affiche sous le titre pour rester assez large sur un écran
étroit. Les cartes sont la vue la plus adaptée au téléphone ; le tableau peut
nécessiter un défilement horizontal.

## 14. Réduire le menu latéral

Sur ordinateur, le bouton **Réduire le menu**, placé sous le nom de la galerie,
transforme le menu en une bande d'icônes et agrandit la zone de travail. Le
même bouton devient **Afficher le menu** pour le rouvrir. Le choix est conservé
sur l'appareil. Sur téléphone, le bouton **☰** continue d'ouvrir et de fermer le
menu.

## 15. Mode visiteur et Mode Conservateur

Par défaut, un visiteur consulte librement le catalogue, la bibliothèque et la
visite 3D en lecture seule. Au bas du menu latéral, le bouton **Mode visiteur /
Mode Conservateur** demande votre code d'accès personnel pour déverrouiller les
modifications (fiches, statut vendue, recadrage, création de salles, de murs ou
de portes) puis permet de reverrouiller d'un clic.

## 16. Studio d'exposition : plan du bâtiment, salles, enduits et portes

La rubrique **Murs** affiche le plan architectural complet de la galerie (extensible à **24 salles** et **28 jonctions** en boucle sans impasse) et classe les salles par technique artistique (Peintures à l'huile, Acryliques,
Gouaches & Aquarelles, Œuvres sur papier, Tirages photos & Lithographies,
Techniques mixtes, Maîtres Contemporains). Chaque mur peut recevoir jusqu'à
**32 emplacements** (sans chevauchement de cadres et avec regroupement automatique des petits formats en triptyques/diptyques) et l'un des **8 enduits muséaux** (dont *Vert Empire* et *Bordeaux Musée*). Les objets en volume (statues, masques, tabourets) restent au
catalogue mais ne sont plus proposés pour l'accrochage sur les murs plats.

- **+ Nouvelle salle** : crée en une action la pièce dans le plan et ses 4 murs
  (Nord, Est, Sud, Ouest).
- **+ Porte / Arche** : ouvre un passage entre deux murs en vis-à-vis sans
  accrochage dans l'ouverture ni jonction concurrente.
- **Archiver ce mur** : retire un mur inutilisé des salles actives sans
  supprimer son historique dans le classeur. En atelier plein écran, les enduits
  photographiques s’affichent en haute définition (`s1200`), tandis que les
  vignettes conservent un chargement allégé (`s320`). Les murs restés sur
  l’enduit blanc par défaut affichent visuellement la teinte scénographique de
  leur salle. En Mode Découverte (`v81` / `@81`), les 7 salles d’aperçu virtuel
  (`SAL-018..024` avant migration) sont déjà garnies de `12` à `16` œuvres
  thématiques (`0` chevauchement, `0` salle vide ni tableau dans une porte) et affichent un
  avertissement tant que le peuplement initial du classeur n’a pas été lancé, tout en acceptant l’auto-ancrage transparent côté serveur lors d’un enregistrement direct et les filtres dynamiques des 24 salles.

## 17. Visite 3D continue de la galerie MÉMOIRES

Vous entrez dans le **Hall d'entrée MÉMOIRES** et marchez d'une salle à l'autre à travers les arches et portes ouvertes (flèches ou ZQSD au clavier, molette pour avancer doucement, glisser pour orienter le regard, joystick tactile indépendant sur mobile).

- **Panneaux d'orientation & Lignes de guidage au sol (`v81` / `@81`)** : dans le Hall d’entrée, **3 panneaux directionnels** haute définition (`1024 × 320`, avec esquive complète des cadres y compris en hauteur de repli) annoncent les trois circuits thématiques (**Circuit Or · Aile Ouest**, **Circuit Émeraude · Grand Axe Nord**, **Circuit Carmin · Aile Est**). Sur le parquet, **3 lignes colorées fléchées** guident vos pas depuis le médaillon central (visible dès l'arrivée dans le Hall) à travers chaque porte — en passant naturellement droit sous les banquettes centrées — jusqu’aux 24 salles (toutes reliées en boucle sans cul-de-sac et garnies sans aucun chevauchement de tableaux).
- **Signalétique, Éclairage muséal & Scénographie (`v81` / `@81`)** : chaque passage affiche au-dessus du linteau un **fronton directionnel haute lisibilité** (`1024 × 256`, sans troncature des noms des 24 salles et ajusté aux plafonds bas) indiquant le numéro et le nom de la salle suivante ainsi que son nombre d'œuvres, complété par des plaques murales placées à hauteur d'œil (`1,80 m`) sur les murs Nord et Sud en évitant tout tableau. Les salles disposent d'un **éclairage de galerie** (rails noirs périmétriques avec mini-projecteurs orientés vers les œuvres, croisillons de verrière bronze dans le Hall et les grandes salles, halos de lumière doux sur les murs et ombre portée derrière les cadres), de **plinthes boisées texturées**, d'enduit isotrope sans aucune rayure ni couture, fog d'enfilade lointain (`30..82 m`) et préchargement fluide des salles voisines.
- **Mobilier & Profondeur d'enfilade** : les grandes salles disposent de **banquettes capitonnées** au centre posées sur une ombre portée nette au sol (avec contournement solide y compris pendant le glissement automatique vers un tableau).
- **Parcours conseillé & Progression** : le plan miniature numérote les salles (`1..N`), trace par-dessus le plan l'itinéraire réel de porte en porte en pointillés dorés, distingue la salle active, les salles déjà visitées et celles à découvrir, et propose le bouton **Salle N →** en haut à droite (proposant en priorité une salle adjacente reliée non encore visitée). Sur téléphone, l'en-tête reste compact et le bouton **Plan** affiche la mini-carte sous l'en-tête sans chevaucher le cartel de l'œuvre sélectionnée.

Les murs restent volontairement **épurés, sans aucune étiquette blanche** sous les tableaux :
- un clic sur un **tableau** vous approche automatiquement face à l'œuvre et affiche son cartel détaillé en bas de l'écran ;
- un clic sur le bouton **« Ouvrir la fiche »** du bandeau du bas ouvre directement la **fiche complète par-dessus la visite 3D** (avec la présentation de l'artiste et les œuvres similaires) : lorsque vous refermez la fiche, vous restez au même endroit dans la salle.

## 18. Navigation fluide entre accueil, fiches et salles 3D

- Sur l'**Accueil**, le bandeau d'ouverture et les indicateurs permettent d'entrer aussitôt en visite 3D, dans le catalogue ou dans la bibliothèque.
- Sur toute **fiche d'œuvre** déjà exposée, le bouton **Voir en 3D** (ou un bouton dédié **Voir en 3D · <salle>** par salle distincte lorsque l’œuvre est exposée dans plusieurs salles) vous transporte devant l'œuvre dans la salle choisie.
- Depuis l'**Atelier d'un mur**, le bouton **Visiter cette salle en 3D** ouvre immédiatement la vue 3D sur la pièce en cours.

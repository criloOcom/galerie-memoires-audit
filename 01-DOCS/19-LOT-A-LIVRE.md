# Lot A UX livré — onboarding, recherche des salles, état d’enregistrement

> **État antérieur** à la révision `332b658` ; le rapport final consolidé est [`23-RAPPORT-FINAL.md`](23-RAPPORT-FINAL.md).

**Date :** 2026-12-02 13:40 Europe/Paris.
**Mise à jour :** 2026-12-02 16:50 — voir la section 5 pour l’état final testé sur la bêta `95aea35`.
**Périmètre :** expérience utilisateur uniquement. Aucune écriture dans le classeur.

## 1. Front office

### Aide des trois gestes

Une fenêtre d’accueil affiche une seule fois :

1. **Regardez** : glissez la souris ou le doigt.
2. **Avancez** : double-cliquez au sol, flèches ou bouton Avancer.
3. **Découvrez** : cliquez ou touchez une œuvre.

Elle ne s’affiche qu’une fois (`gm-visite-onboarding-v1`) et se ferme par le bouton, un clic extérieur ou Échap.

Capture historique : `04-CAPTURES/archive-lot-a/ux-onboarding.png`. Capture finale : `04-CAPTURES/ux-final-desktop-onboarding.png`.

### Recherche des salles

Un bouton **Salles** ouvre un panneau avec :

- un champ de recherche ;
- la liste des salles filtrée par nom ou identifiant ;
- la salle courante mise en évidence ;
- un clic qui entre directement dans la salle.

La barre horizontale des 42 salles reste disponible, mais la recherche donne un accès direct.

Capture historique : `04-CAPTURES/archive-lot-a/ux-salles.png`. Captures finales : `ux-final-desktop-salles.png`, `ux-final-mobile-salles.png`.

## 2. Back office — Positions et murs

### État des modifications

- Bandeau permanent : **Chargé**, **Modifications non enregistrées**, **Enregistré — vérifiez la visite**.
- Le bandeau orange apparaît dès qu’une position, un champ ou un glisser-déposer change.
- `beforeunload` prévient si le propriétaire quitte la page avec des modifications non enregistrées.

### Annulation distincte du retour historique

- **Annuler les modifications** : restaure à l’écran les valeurs chargées, sans appel serveur.
- **Revenir à la position d’origine** : efface les colonnes bêta et revient à la position historique du classeur.

Les deux intentions sont maintenant séparées.

### Messages humains

Les erreurs techniques sont traduites :

- conflit : « Cet élément a changé depuis son ouverture. Rechargez la page avant de recommencer. »
- restauration incertaine : « L’enregistrement a échoué et l’état n’a pas pu être confirmé. Rechargez la page avant de continuer. »
- restauration réussie : « L’enregistrement a échoué. L’ancienne valeur a été restaurée. »

Aucun `409`, `rollback`, `expectedX` ou `unverified` n’est affiché au propriétaire.

### Aides de champs

- Largeur du mur, hauteur du mur.
- Hauteur du rail d’accrochage (cimaise).
- Ouverture d’arche.
- Couleur et finition du mur.
- Note : mesures depuis le sol et le bord gauche ; arche = 0 s’il n’y a pas de porte.

## 3. Preuves

- Build : 1 543 pages.
- Bêta : révision `94785e1`.
- Captures : `ux-onboarding.png`, `ux-salles.png`.
- Aucune écriture dans le classeur.
- L’écran d’administration est derrière Cloudflare Access : pas de capture publique.

## 4. Limites

- Le HUD n’est pas encore réorganisé en trois niveaux : Lot B.
- La barre des 42 salles reste visible ; la recherche est un accès supplémentaire.
- Le focus caméra n’est pas encore adouci : Lot B.
- Le cartel n’est pas encore enrichi : Lot B.
- Le mobile n’a pas encore son HUD compact dédié : Lot B.
- « Enregistré — vérifiez la visite » ne signifie pas « visible dans la visite » : l’indicateur de publication réel reste à faire (Lot C).
- L’administration n’a pas été testée sur tablette réelle.

---

## 5. Mise à jour — état final testé et validé

La recette complète est dans [`20-RECETTE-UX-FINALE.md`](20-RECETTE-UX-FINALE.md). Elle couvre les lots A, B et C sur la révision bêta `95aea35`.

| Élément du Lot A | Livré | Testé | Validé |
| --- | --- | --- | --- |
| Aide des trois gestes, affichée une fois | oui | desktop et mobile | oui |
| Recherche et index des salles | oui | desktop et mobile, recherche « Dogon » | oui |
| États Chargé / Modifications non enregistrées / Enregistré | oui | desktop, fixture admin | oui |
| Annulation locale distincte du retour historique | oui | clavier, souris, fixture admin | oui |
| Messages d’erreur humains | oui | conflit, rollback, validation | oui |
| Aides de champs du mur | oui | fixture admin | oui |
| Alerte avant de quitter | oui | contrôle statique et fixture | oui |

Le point « Enregistré — vérifiez la visite » est dépassé par le Lot C : après chaque sauvegarde, l’écran interroge la visite publique et affiche **Visible dans la visite**, **Enregistré — visite non actualisée** ou **Enregistré — visite non confirmée**. Aucune promesse de publication n’est affichée sans vérification.

### Limites du Lot A, désormais traitées

- HUD en trois niveaux : Lot B, fait.
- Barre des 42 salles : remplacée par la salle courante, les voisines et l’index recherchable.
- Focus caméra doux : Lot B, fait.
- Cartel enrichi : Lot B, fait.
- HUD mobile compact : Lot B, fait.
- « Enregistré » ≠ « visible » : Lot C, fait.
- Administration sur tablette/mobile : testée en format 390 × 844 sur fixture ; pas de téléphone physique.

### Captures finales

- Desktop : `ux-final-desktop-onboarding.png`, `ux-final-desktop-main.png`, `ux-final-desktop-salles.png`, `ux-final-desktop-reglages.png`, `ux-final-desktop-cartel.png`.
- Mobile : `ux-final-mobile-onboarding.png`, `ux-final-mobile-main.png`, `ux-final-mobile-salles.png`, `ux-final-mobile-reglages.png`, `ux-final-mobile-cartel.png`.
- Administration (fixture) : `ux-final-admin-visible.png`, `ux-final-admin-confirm.png`, `ux-final-admin-mobile.png`.

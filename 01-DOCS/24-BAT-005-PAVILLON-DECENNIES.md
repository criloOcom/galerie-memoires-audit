# BAT-005 — Le Pavillon des Décennies

**Date :** 2026-12-03 00 h 30 Europe/Paris.
**Révision bêta :** `c09ce66` (« Application du 03/12/2026 10:24 »).
**PR :** #145 (bâtiment) + #146/#147 (snapshot figé hors classeur) + #148 (grille propre) + #149 (couverture totale + registre juridique).
**Données :** snapshot JSON figé `public/visite-data/murs/BAT-005.json`, généré par `scripts/gen-bat005.mjs`. **Aucune écriture Google Sheets.**

## 1. Ce qui est livré

- **BAT-005 sélectionnable** dans le sélecteur de bâtiment (« Le Pavillon des Décennies (V5) »), dispatch générique, purges cache Worker, `x-visite-snapshot: fige` explicite (hors périmètre classeur, servi tel quel).
- **20 salles** : hall SAL-100 + **15 galeries par décennie** (1870s à 2020s, toutes les décennies couvertes, même à 1 œuvre) + **4 salles « Sans date »** (SAL-196 à SAL-199) présentant **les 191 œuvres non datées au complet**.
- **565 accrochages = 100 % des 565 œuvres accrochables du catalogue** (374 datées + 191 non datées), **0 manquante, 0 chevauchement, 0 hors mur** (vérifié sur le snapshot + test automatisé), grille à 2 rangées max par mur, cimaise 158 cm.
- **Classement par année de création de l'œuvre**, pas par naissance de l'artiste — vérifié œuvre par œuvre dans le test.
- **Aucune salle vide, aucune œuvre fictive** : seules les décennies avec ≥ 3 œuvres datées ont une galerie.
- **Zéro régression BAT-001…004** : test de non-régression sur les 4 constructeurs + retour live BAT-005 → BAT-001 OK (SAL-001, 61 salles, 532 tableaux).
- **Cartels** : titre, artiste, type, dimensions, fiche complète — données existantes uniquement.

## 2. Registre juridique (PR #149)

`public/visite-data/murs/BAT-005-droits.json` (généré par `scripts/gen-bat005-droits.mjs`), servi en bêta (`/visite-data/murs/BAT-005-droits.json`, HTTP 200) :

- **565 œuvres présentées, 0 image externe** : 100 % des visuels viennent du catalogue propriétaire (`/media/…`), déjà publiés par lui.
- **0 domaine public revendiqué** : le statut juridique de chaque œuvre du catalogue relève du propriétaire ; aucune œuvre n'est présentée comme « juridiquement validée ».
- Règle pour toute image externe future : Wikimedia Commons / Met / Rijksmuseum / MoMA open access uniquement, domaine public vérifié image par image (décès ≤ 1955 + prorogations), crédit + source dans le cartel.

## 3. Preuves

- Tests sur le **vrai constructeur** (`buildBatWorld('BAT-005')` headless) : 15 salles, 14 portes, 431 tableaux rendus ; classement par décennie vérifié œuvre par œuvre ; 0 chevauchement ; non-régression BAT-001…004. **67 tests Bun + 5 Node, 0 échec**, build 1 543 pages, CI verte (#145–#148).
- Captures live étiquetées : `ux-bat005-live-hall.png`, `ux-bat005-live-galerie1970.png` (72 œuvres), `ux-bat005-live-galerie1950.png` (30 œuvres), `ux-bat005-live-cartel.png`.
- API live : `/api/visite/BAT-005` → 15 pièces, 60 murs, 431 accrochages, `fige` explicite. BAT-001…004 restent en `classeur`.

## 4. Limites honnêtes

- Le statut juridique des œuvres du catalogue n'est pas vérifié individuellement ici (hors capacité, et c'est la responsabilité du propriétaire) ; le registre le documente explicitement au lieu de revendiquer le domaine public.
- BAT-005 n'a pas de circuit de visite tracé au sol (les bâtiments génériques n'en ont pas) ; le plan cliquable et la recherche des 15 salles fonctionnent.
- Branchement futur au classeur : GO écrit explicite + sauvegarde complète préalable, jamais d'append sur A1 (règle actée).
- Édition de production toujours suspendue au cycle sécurité séparé.

# Audit UX — front office et back office

**Destinataire :** ChatGPT, auditeur indépendant.
**Date :** 2026-12-02.
**Dépôt public :** `criloOcom/galerie-memoires-audit`.
**Périmètre :** expérience utilisateur du visiteur (front office) et du propriétaire-administrateur (back office).

## 1. Mission

Auditer l’expérience utilisateur, pas l’infrastructure. Le propriétaire ne lit pas le code : il juge ce qu’il voit, ce qu’il comprend et ce qu’il réussit à faire.

Pour chaque constat, dire :

- ce que l’utilisateur voit ;
- ce qu’il comprend ou ne comprend pas ;
- ce qu’il doit faire ensuite ;
- le coût de la friction ;
- la correction concrète.

## 2. Hors périmètre — à ne pas auditer maintenant

Les sujets suivants sont suivis séparément et ne doivent pas être traités dans ce cycle :

- Cloudflare Access, JWT, signature, origine Worker, déploiement ;
- concurrence atomique entre administrateurs, verrous serveur ;
- sécurité des secrets, infrastructure, quotas Cloudflare ;
- validation cryptographique, audit de code de sécurité.

Si un message d’erreur est incompréhensible, critiquez le **message** et l’expérience, pas le mécanisme de sécurité. Ne proposez pas de changement d’architecture de sécurité.

## 3. Contexte actuel

- 4 bâtiments, 72 salles, 1 101 œuvres.
- Bêta : visite 3D, plan, salles, cartels, mode conservateur, planche, favoris.
- Administration : dashboard, salles, positions/murs, médias, référentiels, visite.
- Corrections récentes : recadrage 4 coins, cadres réels, hauteur de pose, Neutral Tone Mapping, PMREM, vignettes LQIP, cache textures.
- Édition de production encore suspendue ; le pilote UX doit aider à décider quand la rouvrir.

## 4. Fichiers à lire

- `00-LIRE-EN-PREMIER.md` — contexte général.
- `01-DOCS/10-PUBLICATION-LIVE.md` — ce que voit le visiteur, fraîcheur.
- `01-DOCS/11-ECRITURE-POSITIONS.md` — écran d’administration des positions.
- `01-DOCS/12-COLONNES-BRANCHES.md` — recadrage, cadres, volumes.
- `01-DOCS/13-RENDU-MEMOIRE.md` — rendu et chargement.
- `01-DOCS/17-CORRECTIONS-P0-4.md` — état récent.
- `03-CODE-BETA/site/src/scripts/musee/hud.ts` — barre, plan, salles, visite guidée.
- `03-CODE-BETA/site/src/scripts/musee/main.ts` — caméra, focus, double-clic, chargement.
- `03-CODE-BETA/site/src/pages/admin/positions/index.astro` — écran positions/murs.
- `03-CODE-BETA/site/src/pages/admin/salles/index.astro` — plan de salle, déplacement, archivage.
- `04-CAPTURES/` — six vues avant, deux après.
- `02-PREPROD-V95/Visite3D.html` — référence d’expérience.

## 5. Questions d’audit UX

### A. Front office — premiers pas

1. Dans les 30 premières secondes, le visiteur comprend-il qu’il est dans un hall, qu’il peut marcher et où aller ?
2. La barre du haut est-elle trop chargée ? Quels boutons garder, regrouper ou cacher ?
3. Les libellés « Jour clair », « Regard 35 mm », « Parcours Complet », « Conservateur », « Planche » sont-ils clairs pour un non-technicien ?
4. Le plan cliquable est-il découvrable ? Le visiteur sait-il qu’il peut entrer dans une salle en cliquant ?
5. Les tracés au sol se lisent-ils comme un parcours de musée, ou comme un plan de métro ?
6. La barre des 42 salles est-elle utilisable ? Comment trouver une salle précise sans faire défiler 42 pastilles ?

### B. Front office — œuvres et salle

7. Le clic ou double-clic sur une œuvre est-il naturel ? Le retour visuel est-il suffisant ?
8. Les cartels sont-ils lisibles à 1,50 m ? L’ordre des informations est-il bon ?
9. Le passage d’une œuvre à l’autre est-il fluide, ou la caméra sursaute-t-elle ?
10. Les cadres et le recadrage donnent-ils une impression de qualité muséale ?
11. Les vitrines, socles et masques sont-ils compréhensibles : où regarder, quoi toucher ?
12. Le mode conservateur est-il utile au propriétaire, ou trop technique ?

### C. Front office — chargement, erreurs, mobile

13. Pendant le chargement, le visiteur voit-il un état clair (progression, vignette, message) ou un écran vide ?
14. Les vignettes LQIP évitent-elles les panneaux vides ? Voyez-vous encore des placeholders ?
15. Si WebGL échoue, le message et le chemin de secours sont-ils rassurants ?
16. Sur mobile, les gestes sont-ils naturels : regarder, avancer, taper une œuvre ?
17. Les boutons et zones tactiles sont-ils assez grands ? Le HUD masque-t-il la scène ?
18. En portrait, le FOV et la hauteur de caméra donnent-ils une vision correcte, ou un effet jumelles ?
19. Le mal des transports est-il évité : accélération, damping, head-bob, transitions ?
20. Le mode `prefers-reduced-motion` et un réglage utilisateur sont-ils prévus ?

### D. Back office — le propriétaire

21. À la première connexion, le propriétaire sait-il par où commencer : dashboard, salles, positions, visite ?
22. La navigation « Salles » et « Positions » est-elle redondante ? Quel nom donner à chaque écran ?
23. Dans « Positions », choisir bâtiment → pièce → mur est-il évident ? Le mur sélectionné est-il assez visible ?
24. Glisser un tableau est-il découvrable ? Le bouton « Enregistrer la position » arrive-t-il au bon moment ?
25. Les champs « largeur, hauteur, cimaise, arche, enduit » sont-ils compris ? Les unités et les bornes sont-elles expliquées ?
26. Les messages 409, rollback, « état à vérifier » sont-ils actionnables pour un non-technicien ?
27. Après « Enregistrer », le propriétaire sait-il que c’est enregistré, publié, ou en attente ?
28. Peut-il annuler une modification ? Le bouton « Revenir à la position d’origine » est-il suffisant ?
29. L’écran est-il utilisable sur tablette ou téléphone, sur place, devant une œuvre ?
30. Le journal des modifications et l’état « vivant / figé » sont-ils visibles et compréhensibles ?

## 6. Format attendu

Un rapport UX en français, 10 pages maximum :

1. Verdict global d’expérience.
2. Top 10 des frictions, classées par gravité et fréquence.
3. Parcours visiteur : entrée, orientation, œuvre, sortie.
4. Parcours administrateur : trouver, modifier, vérifier, publier.
5. Mobile et accessibilité.
6. Quick wins (≤ 1 jour) et corrections structurelles.
7. Cinq questions à poser au propriétaire.
8. Synthèse d’une page, sans jargon.

Pour chaque friction : `Étape | Ce que voit l’utilisateur | Problème | Correction | Effort | Impact`.

Ne proposez pas de modification de sécurité, de Cloudflare ou de base de données. Ne modifiez aucun fichier. Si une information manque, dites-le.

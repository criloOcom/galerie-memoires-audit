# Audit indépendant — studio des murs, repositionnement, bibliothèque

**Destinataire :** Vibe (Mistral) — relecture indépendante, bienveillante et exigeante.
**Demandeur :** Sébastien Grazide, propriétaire de la Galerie Mémoires.
**Rédacteur :** OpenCode, hôte `penguin`, DeepSeek V4.1 Flash (opencode-go), 2026-12-02 00:45 Europe/Paris.
**Cible :** bêta `https://beta.galeriememoires.fr`, `main` @ `14b4da6`, version « Application du 02/12/2026 00:28 ».
**Référence qualité :** pré-production Google Apps Script v95 (`preprod/Code.gs`, `preprod/Visite3D.html`).

## 1. Ce que nous vous demandons

Vous êtes l'auditeur indépendant. Le propriétaire ne lit pas le code : il juge le résultat. Votre rôle n'est pas de réécrire le projet, mais de dire si le plan tient debout, ce qui manque, ce qui est faux, et comment vous le feriez mieux.

Pour chaque fonction :

1. **Verdict** : GO, GO avec conditions, ou NO-GO. Une phrase de justification.
2. **Contradictions** : tout ce qui, dans nos documents, est faux, incohérent ou non prouvé. Citez le fichier et la phrase.
3. **Risques** : les cinq principaux, classés par gravité, avec la parade.
4. **Plan corrigé** : phases, tâches, dépendances, critères de sortie.
5. **Tests et indicateurs** : ce qui doit être mesuré, seuil, méthode de mesure.
6. **Conseils de pro** : comment vous conduiriez ce chantier, ce que vous refuseriez de faire.
7. **Questions au propriétaire** : uniquement les décisions qui lui appartiennent, en français courant.

Terminez par une **synthèse d'une page en français**, sans jargon, destinée au propriétaire.

## 2. Contraintes non négociables

- **0 €** : aucune dépense, aucun service payant, aucun DNS.
- **Aucune production publique** : la bêta reste `noindex` ; le site public reste sur Blogger.
- **Aucune suppression** : on archive, on désactive, on ne détruit jamais.
- **Aucun secret** dans les documents, les issues ou les captures.
- **Le classeur Google est maître** ; le site en est le reflet daté.
- **Aucune écriture dans le classeur sans autorisation écrite du propriétaire.** Le périmètre actuel n'autorise que deux colonnes : le mur d'un accrochage et l'état actif d'un mur.
- **Le propriétaire ne lit pas le code.** Toute explication doit être utilisable par un non-technicien.
- **Langue** : français. Ton sobre, factuel, sans flagornerie.

## 3. Documents à lire, dans cet ordre

1. `docs/audit-vibe/01-ETAT-DES-LIEUX.md` — architecture, flux de données, périmètre d'écriture, failles constatées.
2. `docs/audit-vibe/02-REPOSITIONNEMENT.md` — déplacer un tableau le long d'un mur.
3. `docs/audit-vibe/03-STUDIO-MURS.md` — créer et modifier un mur.
4. `docs/audit-vibe/04-BIBLIOTHEQUE-MURS.md` — modèles de murs réutilisables.
5. `docs/audit-vibe/05-PHASES-TACHES-TESTS.md` — phases, tâches, tests, indicateurs.
6. `docs/audit-vibe/06-QUESTIONS-DECISIONS.md` — ce qui attend une décision.

Sources de vérité à consulter si nécessaire :

- `GALERIE-AUDIT/GAP-V95-BETA.md` — inventaire des écarts v95 → bêta.
- `GALERIE-AUDIT/PASSATION-FINALE.md` — état et historique.
- `preprod/Code.gs` — `api_enregistrer_mur`, `api_archiver_mur`, `lireMurs_`, contrats d'onglets.
- `preprod/Visite3D.html` — construction des murs, enduits, portes, accrochages.
- `site/src/salles-store.mjs` — store du plan, écritures autorisées, concurrence.
- `site/src/api-worker.ts` — routes d'administration.
- `site/src/pages/admin/salles/index.astro` — interface actuelle.
- `site/src/scripts/musee/architecture.ts` — lecture du snapshot 3D.
- `site/public/visite-data/` — snapshot figé (bootstrap, BAT-001…004, plan-export).

## 4. Ce que l'audit ne couvre pas

- La visite 3D elle-même (éclairage, tapis, performance) : traitée séparément.
- Le catalogue public, les fiches œuvres, les favoris.
- La migration des images, les quotas, la facturation.
- Les 16 tests préexistants en échec (`galerie-memoires#84`), sauf s'ils bloquent ce chantier.

## 5. Format attendu

Un rapport Markdown, en français, d'au plus 12 pages, structuré par fonction, avec :

- une table `Sévérité | Constat | Preuve | Correction proposée` ;
- une table `Phase | Tâche | Test | Indicateur | Seuil` ;
- une liste de décisions propriétaire, chacune avec une recommandation.

Ne proposez pas de réécrire la bêta. Ne proposez pas de migration de framework, de base de données externe ou de service payant. Travaillez avec l'existant : Astro, Three.js, Cloudflare Worker, Google Sheets, GitHub.

## 6. Ton

Vous parlez à un chef de projet, pas à un étudiant. Dites « ceci est faux », « ceci n'est pas prouvé », « voici ce que je ferais ». Si un choix est bon, dites-le une fois, sans flatterie. Si un choix est mauvais, expliquez le coût concret pour le propriétaire.

# Galerie Mémoires — Exposition Virtuelle 3D & Espace de Gestion

> **Dépôt Unique & Souverain de Convergence**  
> Ce dépôt rassemble l'ensemble de la recherche et développement, les enseignements des itérations antérieures (Blogger, Google AI Studio, Three.js) et la solution finale de production en ligne.

- **Pilote du nouveau site** : [https://galerie-memoires-pilot.crilo-com.workers.dev](https://galerie-memoires-pilot.crilo-com.workers.dev) — 30 œuvres, D1, API, administration, visite 3D, en `noindex`.
- **Site historique** : [https://www.galeriememoires.fr](https://www.galeriememoires.fr) — Blogger/Google, à migrer plus tard, sans changement DNS pour l'instant.
- **Ancien prototype statique** : [https://galerie-memoires.pages.dev](https://galerie-memoires.pages.dev)
- **Feuille Google Sheets historique** : `1oey5Ga-7ge0VUYm060RKvbRsXz4c35MXZDGl7vZctxQ`
- **Régime Budgétaire** : 0,00 € (Cloudflare, Three.js sans lumière dynamique, 0 shadowMap)

---

## 🏛️ Les Piliers du Projet

1. **Immersion Muséale 3D (Three.js)** :
   - Parquet en chêne miel satiné, murs en plâtre ivoire avec halos de spots chauds cuits, rail d'éclairage suspendu, banc central avec ombre de contact portée.
   - Accrochage des tableaux à hauteur d'yeux (1,55 m) respectant fidèlement les dimensions réelles en centimètres.
   - Mini-carte 2D interactive indiquant l'orientation de la caméra en temps réel.
   - Navigation fluide à 360° souris/tactile et déplacement clavier (flèches / ZQSD).

2. **Atelier de Recadrage Libre à 4 Coins (Homographie 2D)** :
   - Redressement optique des toiles photographiées de biais ou avec du mur visible.
   - Matrice projective 3x3 et interpolation bilinéaire exécutées 100% dans le navigateur.
   - Sauvegarde non destructive : vos photographies d'origine sur Blogger restent strictement intactes, seules les 4 coordonnées normalisées sont stockées.

3. **Espace de Gestion & Vues Thématiques** :
   - Répertoire des Maîtres et Éthnies d'Afrique (Baoulé, Dan, Kota...).
   - Classification par typologie et taxonomie (Statues, Masques, Peintures...).
   - Répartition par pays d'origine avec indicateurs de disponibilité.
   - Plan de salle 2D scénographique permettant d'assigner les œuvres par mur et par rangée.

4. **Liaison Souveraine Google Sheets** :
   - Détection dynamique des colonnes par identifiants uniques dans les 3 premières lignes.
   - Passerelle d'écriture sécurisée par jeton local Google Apps Script (`Code.gs`).
   - Exportation statique en un clic (`catalogue.json`).

---

## 📖 La Référence Absolue du Produit (La Bible)

👉 **[Consulter la Bible Fonctionnelle & la Gouvernance Autonome (`00-PRODUIT/`)](./00-PRODUIT/README.md)**  
*Ce dossier définit précisément **ce que doit être le produit fini**, les écrans, les parcours et les règles métier, indépendamment de toute technologie.*

---

## 📁 Portes d'Entrée & Navigation du Dépôt

- 📂 [`00-PRODUIT/`](./00-PRODUIT/README.md) — **La Bible Produit** (vision produit, spécification fonctionnelle complète, gouvernance autonome, plan P0 et modèle de mission).
- 📂 [`src/`](./src/README.md) — **Code source actif** de l'application existante (Vite, React, TypeScript, Three.js).
- 📂 [`site/`](./site/README.md) — **Site public du pilote** (Astro statique, 30 fiches SEO, D1, API, administration ; **catalogue natif de 1 101 œuvres et 3D native reconstruite**).
- 📂 [`docs/architecture/PLATEFORME-INTERNATIONALE/`](./docs/architecture/PLATEFORME-INTERNATIONALE/README.md) — **Dossier d'exécution** : décisions, architecture Cloudflare, données, médias, SEO, back-office, migration et plan du pilote.
- 📂 [`docs/`](./docs/README.md) — **Documentation & ingénierie** (directives techniques moteur 3D, architecture, bilans R&D, chronologies).
- 📂 [`archives/`](./archives/README.md) — **Mémoire patrimoniale** et prototypes décompressés (Blogger, R&D 3D, Google AI Studio).
- 📂 [`scripts/`](./scripts/README.md) — **Scripts d'audit** et de contrôle de conformité.
- 📂 [`.github/`](./.github/README.md) — **Directives pour agents** et modèles d'issues exécutables.

---

## 📚 Archives Historiques & R&D

Toute la mémoire technique, les prototypes antérieurs, les maquettes scénographiques et les sauvegardes de production sont rassemblés, décompressés en clair et classés par **nomenclature chronologique stricte `AAAAMMJJ_nom`** :

👉 **[Consulter l'Inventaire Détaillé des Archives (`archives/`)](./archives/README.md)**

- **19/10/2026** : 📂 [`archives/20261019_google-ai-studio/`](./archives/20261019_google-ai-studio/README.md) — Tout premier prototype sous Vite/React.
- **21/10/2026** : 📂 [`archives/20261021_workspace-blogger/`](./archives/20261021_workspace-blogger/README.md) — Sauvegardes XML de production et catalogue Blogger.
- **11/11/2026** : 📂 [`archives/20261111_rd-salle-3d/`](./archives/20261111_rd-salle-3d/README.md) — Maquettes scénographiques Lots 2 & 3 et textures cuites Three.js.
- **12/11/2026** : 📂 [`archives/20261112_google-ai-studio/`](./archives/20261112_google-ai-studio/README.md) — Prototype enrichi Google AI Studio avec atelier d'homographie.
- **12/11/2026** : 📂 [`archives/20261112_visuels-drive/`](./archives/20261112_visuels-drive/README.md) — Planches contact des 72 visuels haute fidélité (captures, maquettes, textures).

---

## 📖 Documentation & Gouvernance
- 📘 [`AGENTS.md`](./AGENTS.md) — Charte universelle de gouvernance pour tout agent IA.
- 📘 [`CLAUDE.md`](./CLAUDE.md) — Directives pour Claude Code.
- 📘 [`GEMINI.md`](./GEMINI.md) — Directives pour Gemini CLI / Antigravity.
- 📘 [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) — Flux de données, architecture Three.js cuit 0 € et homographie 2D.
- 📘 [`docs/PROJECT-STATUS.md`](./docs/PROJECT-STATUS.md) — Vérité matérielle et état de chaque composant (opérationnel vs à connecter).
- 📘 [`docs/chronologie-historique-logs/`](./docs/chronologie-historique-logs/README.md) — 24 chronologies et walkthroughs opérationnels depuis le 9 octobre 2026.
- 📘 [`docs/retours-experience-rd/`](./docs/retours-experience-rd/README.md) — 5 synthèses d'enseignements & 26 fiches de débats d'ingénierie passés.

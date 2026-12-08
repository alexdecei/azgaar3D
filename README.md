# Atlas — Azgaar Diorama Studio

POC local **Azgaar JSON Full → diorama 3D → retouches artistiques → SceneBundle autonome**. React, Vite, TypeScript strict, Three.js/R3F. Aucun backend. Aucun changement dans Multitude.

## Lancer

Node **22.12+** (22.14 utilisé), npm.

```powershell
npm install
npm run dev
```

Ouvrir **http://127.0.0.1:5173**. Le `predev` copie automatiquement l'export JSON fourni dans `reference/` vers une ressource de démonstration locale. Cette copie dérivée est ignorée par Git. Mundokaï3 est une vraie carte Azgaar 1.158.0, pas une fixture synthétique.

Le casting actuel comprend **33 modèles CC0** :28 Quaternius Ultimate Nature (dont2 canopées optimisées),2 arbres MegaKit réservés aux zones pourpres et3 bâtiments KayKit Medieval rouges. GLB autonomes et notices sont dans `public/assets/quaternius/`, `public/assets/medieval/` et `public/licenses/`. Les anciens fichiers KayKit nature sont conservés pour les projets historiques. Voir [casting/licences](docs/ASSET_BIOMES.md). Pour les télécharger à nouveau depuis la source officielle et reconstruire le registre mesuré :

```powershell
node scripts/fetch-biome-assets.mjs --fetch --convert
```

## Utiliser le studio

**Ouvrir** accepte un export **Azgaar → Export → JSON → Full**, un projet `.azd` ou une scène `.zip`. Le `.map` reste votre sauvegarde Azgaar : son parsing n'est pas inclus. Ouvrir une nouvelle carte démarre un projet distinct sans réappliquer les traits précédents.

En **Explorer**, glisser pour déplacer, molette pour zoomer, clic droit pour orbiter. Cliquez une région ou une capitale pour son ID source. L'aide permet de retrouver les autres lieux. Survolez un État pour son nom et une surbrillance discrète ; cliquez pour le sélectionner et afficher clairement son nom/biome. Les nouveaux projets affichent au maximum3 capitales/châteaux,8 villes/stands de tir à l’arc et12 villages/petites maisons, en rouge. Tous les lieux et IDs restent conservés. Les boutons en bas à droite donnent vue globale, vue rapprochée, galerie et réglages. La caméra reste en place lorsqu'on passe en Éditer.

En **Éditer**, choisir Végétation, Sol ou Relief, puis glisser sur la carte. Un trait forme une seule transaction. **Espace + glisser** déplace la caméra ; molette zoome ; **Échap** annule le trait actif et quitte l'éditeur ; **Ctrl/Cmd Z** annule ; **Ctrl/Cmd Maj Z** rétablit. Taille, dureté et intensité contrôlent un pinceau circulaire dans le repère source. Maintenir **Avant / Après** montre le terrain original. Restaurer l'original au pinceau efface les retouches locales ; Réinitialiser la couche demande confirmation et reste annulable.

Végétation remplace une zone par quelques symboles ; densité zéro supprime sa végétation visuelle. Pas de faux cerisier : **Ajouter** importe un GLB autonome avec nom/auteur/licence, le normalise et ouvre une galerie de prévisualisation. Les GLB avec ressources externes ou décodeurs de compression non embarqués sont refusés.

Les États reçoivent des identités naturelles distinctes : glaces, taïga, forêt tempérée, jungle, savane, désert, canyon, marais, forêt pourpre et terres dévastées. Les modèles sont endémiques à ces profils ; les biomes Azgaar source restent intacts. Le pinceau choisit une **famille**, les variantes sont déterministes et l'échelle reste constante par famille. Les roches sont indépendantes des traits végétation. La galerie donne les noms réels des fichiers. FREE seul est utilisé ; les plateaux et terrains modulaires EXTRA ne sont pas fournis et ne remplacent jamais le terrain Azgaar.

Relief : rehausser, abaisser, lisser, aplanir. Eau et côtes protégées. Les fleuves sont reposés sur le terrain ; aucune hydrologie n'est recalculée. Les régions, frontières, POI et leur hiérarchie canonique restent immuables.

**Matériaux et lumière** ouvre l’atelier en direct. Le preset **Atlas émeraude** applique la passe M2 (littoral polygonal, canopées compactes, lumière chaude et eau satinée) ; **Illustré** conserve la recette M1. Textures, shading, reflets, exposition et matité des assets sont enregistrés dans le projet et le SceneBundle. Les anciens projets gardent leur apparence jusqu’au choix d’un preset. Les valeurs auteur M3 sont conservées, avec les zones régionales et le nouveau casting continental M4. Voir [avant/après et biomes](art-comparisons/M4/comparison.html).

Les réglages du monde restent en brouillon jusqu'à **Appliquer l'interprétation**. Le rendu est alors régénéré avec les mêmes traits.

**Focus continent ouest M5** : les nouveaux projets s'ouvrent sur le continent ouest, où sont sélectionnés les23 lieux rouges réels. Le bouton **Continent ouest** recentre la vue ; **Vue globale** conserve l'accès à la carte entière. À Yultoch,80% de la surface admissible hors montagnes devient forêt amazonienne dense ; l'est d'Ulagon devient boréal sans glace. Réglages de rendu auteur inchangés, anciens projets M4 reproductibles. Voir [comparaison M5](art-comparisons/M5/comparison.html).

## Deux fichiers différents

**Sauvegarder → `.azd`** : projet éditable JSON, source originale exacte + SHA-256, paramètres, seeds, modèles/licences, traits et curseur Undo/Redo. Ouvrir ce fichier permet de reprendre les retouches et d'annuler un ancien trait.

**Exporter la scène → `.scene.zip`** : terrain/couleurs/placements baked, masque régional PNG24, polygones de sélection, lieux, GLB, notices et manifest. Aucun JSON source, trait ou éditeur nécessaire pour l'afficher. Un ZIP réouvert dans le studio est en lecture seule.

Pour générer des exemples reproductibles à partir de l'export fourni :

```powershell
npm run example:project
```

Écrit `examples/mundokai3.scene.zip` et `examples/mundokai3.azd` (source complète, fichier volumineux ignoré par Git), ainsi que les mesures CPU dans `docs/PERFORMANCE.json`. Le ZIP ne contient que les GLB effectivement référencés par les placements.

## Lecteur indépendant

```powershell
npm run dev:reader
```

Ouvrir **http://127.0.0.1:5174**, importer le ZIP exporté. Cette autre racine Vite importe seulement le viewer, le loader du bundle et leurs types. Les boutons de démontage/remontage servent à vérifier son cycle de vie. Voir [contrat](docs/SCENEBUNDLE_CONTRACT.md) et [intégration future](docs/MULTITUDE_INTEGRATION.md).

## Vérifier et construire

```powershell
npm run typecheck
npm test
npm run build
npm run build:reader
npx playwright install chromium
npm run test:e2e
```

Playwright démarre/réutilise les deux serveurs. Les captures sont dans `docs/captures/`, les rapports éphémères dans `playwright-report/`. `npm run build` produit `dist/`, `build:reader` produit `apps/reader/dist/`. Les fichiers doivent être servis par HTTP, pas ouverts en `file://`.

## Organisation

`src/azgaar/` valide et normalise ; `generation/` calcule le rendu ; `assets/` définit les modèles/palettes ; `viewer/` affiche les données baked ; `editor/` applique les overrides ; `export/` valide et écrit les fichiers ; `demo/` relie l'interface. Le viewer ne dépend pas de l'éditeur, du générateur ou du parser.

Voir [roadmap](docs/ROADMAP.md), [décisions](docs/DECISIONS.md) et [validation](docs/VALIDATION.md) pour preuves, performances et limites. La fidélité à l'image de référence reste une appréciation humaine : les captures permettent la comparaison, les tests ne la valident pas.

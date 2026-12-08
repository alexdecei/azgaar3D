# AZGAAR → DIORAMA 3D — Étude R&D et contrat d'intégration Multitude

**Version : 1.0 — 13 novembre 2026**  
**Statut : spécification de POC, pas preuve d'implémentation**  
**Décision : POC autonome construit avec Codex, React/Vite/TypeScript et Three.js/R3F ; intégration Multitude ultérieure via un viewer et un format versionné.**

## 1. Intention et limites

Transformer **un export complet d'Azgaar Fantasy Map Generator** en une carte fantasy **volumétrique** low-poly stylisée, proche de la référence photographique de l'utilisateur : vraie profondeur, collines lissées, montagnes à faces rocheuses, bosquets de grands arbres représentatifs, cours d'eau, mer, ombrage doux. Ce n'est ni une simulation écologique à l'échelle 1:1, ni un jeu en monde ouvert, ni un éditeur de cartes 3D complet.

La référence d'image fournie par l'utilisateur est la **source prioritaire d'art direction**. Le POC doit prendre des captures comparables, pas simplement déclarer « low poly » dans le code. Palette sobre : verts prairie sauge/tilleul, conifères foncés, feuillus verts/ocres, fleuves bleus et massifs gris pierre/neige. Les modèles doivent être **arrondis, légèrement facettés et mats**, pas des prismes cubiques ou des triangles criards. La scène doit évoquer une maquette physique. Lumière douce, perspective en plongée. Flou de profondeur très subtil uniquement si le rendu est stable ; pas requis en V1.

**Le rendu doit être lisible avant tout.** Une forêt n'est pas simulée arbre par arbre : **5 à 25 arbres relativement imposants peuvent symboliser un bosquet** de taille conséquente ; les grands massifs peuvent en compter davantage. Pas de relation rigide « un arbre par cellule Azgaar » ou « un arbre par km² ». La densité dépend de l'échelle cartographique et de la composition à l'écran. Les proportions doivent être étalonnées sur la référence : grandes silhouettes reconnaissables, pas d'amas chaotiques. Rotation légère possible ; échelle essentiellement stable par famille d'arbre, sans variations arbitraires prononcées.

**Non-objectifs V1 :** combat, déplacement à pied, météo, saisonnalité, streaming infini, simulation hydraulique, constructions détaillées, arbres animés, plateforme d'édition façon Blender, géographie canonique synchronisée bidirectionnellement, import direct des données Azgaar dans les fiches de lore de Multitude, IA et MCP.

## 2. Verdict : Codex ou Lovable ?

**Codex pour le POC.** Le travail critique sera la conversion géométrique, l'inspection du JSON, la distribution spatiale, l'écriture de shaders et matériaux, l'import/optimisation de GLB, les scripts d'export et les tests reproductibles. Un environnement de développement contrôlé, des commandes système, des tests, un Git dédié et la lecture du code Azgaar sont prioritaires. Lovable est très adapté à la mise en forme de l'interface React et sera utile **après**, pour brancher un visualiseur stable dans Multitude.

**Ne pas coder dans le repo Multitude au départ.** Une application stable ne doit pas absorber une R&D dont l'esthétique et les formats ne sont pas encore validés. Un second dépôt isole les dépendances et permet d'expérimenter librement. La réintégration sera **simple si l'architecture est pensée pour elle**, non automatique : prérequis d'un moteur de rendu découplé, d'un bundle d'assets versionné et d'une transformation de coordonnées documentée. Les identifiants des États/provinces Azgaar ne sont pas les identifiants des `Location` de Multitude. Il faudra une étape explicite de correspondance, même si elle est semi-automatique.

## 3. Sources et ressources sélectionnées

### Azgaar (source de géographie)

- Site : https://azgaar.github.io/Fantasy-Map-Generator/
- Dépôt : https://github.com/Azgaar/Fantasy-Map-Generator
- Documentation 3D : https://github.com/Azgaar/Fantasy-Map-Generator/blob/master/docs/domain/3d-view.md
- Sources à inspecter : `src/controllers/view-3d.ts`, `src/renderers/erosion-bake.ts`, les types `GridGraph`/`PackedGraph`, la logique d'export Full JSON.
- Licence du dépôt : MIT, avec conservation de la notice si copie de code.
- Export cible de V1 : **Export → JSON → Full**. Garder aussi le `.map` d'origine comme sauvegarde, mais ne pas imposer son parsing dans le premier build.
- Recommandation : obtenir une vraie carte exportée par l'utilisateur **et** un exemple public, anonymisé / redistribuable si disponible. Aucun JSON d'origine n'est fourni dans ce document ; ne pas simuler qu'il a été déjà validé.

### 3D et interface

- `three`, `@react-three/fiber`, `@react-three/drei` (versions compatibles avec le React choisi).
- Documentation : https://r3f.docs.pmnd.rs/ ; https://threejs.org/docs/pages/InstancedMesh.html ; https://threejs.org/docs/pages/Raycaster.html
- `vitest`, Playwright en contrôle visuel/navigation lorsque possible, `zod` pour les contrats.
- Formats : glTF/GLB pour terrain et assets ; JSON/PNG pour les données de régions et de distribution ; aucun moteur natif dans le navigateur.
- Option : glTF Transform https://gltf-transform.dev/ pour la compression et l'optimisation, si pertinente et mesurable.

### Assets 3D — décision provisoire soumise à une épreuve visuelle

**Candidats prioritaires à comparer : Quaternius, Stylized Nature MegaKit (2024) et Ultimate Stylized Nature Pack (2022)**  
https://quaternius.com/packs/stylizednaturemegakit.html  
https://quaternius.com/packs/ultimatestylizednature.html

- **MegaKit :** 116 modèles annoncés dans l'ensemble des éditions, dont 40 arbres, et possibilité de varier les feuillages. **La version gratuite ne contient que 60–70 % de l'ensemble** ; ne pas utiliser des modèles d'une édition payante sans y avoir accès. Les modèles sont diffusés sous CC0, formats incluant glTF.
- **Ultimate Stylized Nature (2022) :** 63 modèles annoncés, glTF/FBX/OBJ/Blend, CC0. À comparer sur les pins et les feuillus. Ces deux packs sont les candidats prioritaires pour un rendu doux, texturé et légèrement arrondi.
- **Ne pas importer le pack complet dans la scène** : sélectionner 2–3 modèles conifères, 2–3 feuillus, 1–2 rochers, 1 broussaille ; vérifier l'harmonie visuelle, les dimensions, les origines/pivots et les matériaux.
- Les modèles réels des deux packs doivent être comparés à la référence de l'utilisateur. Si aucun n'est convaincant, produire quelques variantes originales dans Blender et/ou retoucher des modèles CC0. La promesse est la fidélité de style, pas l'utilisation forcée de Quaternius.

**Alternative A : KayKit — Forest Nature Pack (free tier)**  
https://kaylousberg.itch.io/kaykit-forest

- CC0, variantes glTF/FBX/OBJ, environ cent modèles gratuits annoncés. Style plus géométrique/jeu vidéo, risque de couleurs trop vives. Tester seulement si Quaternius ne convient pas. Attention : le niveau EXTRA/SOURCE est payant ; ne pas présupposer les assets de ces versions acquis.

**Alternative B : Kenney — Nature Kit**  
https://kenney.nl/assets/nature-kit

- 330 assets CC0, plus rudimentaires / « blockout ». Bon pour valider le pipeline, moins intéressant pour obtenir directement la signature de l'image de référence. Ne pas mélanger aveuglément les trois bibliothèques.

**Option de référence de rendu, pas dépendance : ProceduralTerrains**  
https://github.com/ZyFou/ProceduralTerrains

- Studio React/Vite/Three.js, modes Tile/Mini, export GLB/heightmaps/biomes. Utile pour étudier le terrain, les masques et l'export. **Ne pas intégrer son studio complet** dans le POC. Vérifier la licence des fichiers ou modules précis avant réutilisation de code.

**Importeur de référence : blender-io-azgaar**  
https://github.com/mimmackk/blender-io-azgaar

- Licence MIT. Sert de référence pour comprendre la conversion JSON Azgaar/Blender. Ne constitue pas notre architecture principale.

**À écarter au départ :** textures photoréalistes, packs Synty commerciaux non acquis, mélanges de packs visuellement incompatibles, extraction d'assets à partir d'une simple image de référence, imports non vérifiés/licences inconnues.

## 4. Normalisation des données Azgaar

Données typiques à vérifier dans un **vrai export JSON Full** :

- `grid.cells.h` : hauteur physique ; `grid.cells.temp`, `grid.cells.prec` : climat ; `grid.points` et tailles de grille selon version.
- `pack.cells.biome`, `pack.cells.state`, `pack.cells.province`, `pack.cells.p` : couches géographiques et politiques ; `pack.rivers`, `pack.burgs` : tracés et marqueurs.
- **`grid` et `pack` n'ont pas nécessairement les mêmes cardinalités/IDs** : dans le modèle courant `pack.cells.g` fait le lien pack → grid. Ne jamais indexer `grid.cells.h[packCellId]` directement sans résolution.
- Les hauteurs Azgaar sont des unités abstraites ; les niveaux d'eau et l'exagération verticale demandent un mapping explicite et configurable.
- Le JSON Full n'est pas du GeoJSON ; pour l'overlay du Monde, travailler en coordonnées **XY cartographiques Azgaar**, pas en longitude/latitude sans transformation.
- Valider les champs/variantes de versions avec Zod et messages d'erreurs clairs ; garder les identifiants de source et la version dans le manifest.

Pipeline proposé :

```text
full-export.json
  → parse/version/validation
  → AzgaarNormalizedMap  (format interne, indépendant du renderer)
  → terrain heights/coastline/lakes/rivers/biome raster/regions/POI
  → terrain mesh + sparse vegetation placements + materials
  → SceneBundle v1 (assets, manifest, sources, mapping)
  → WorldDioramaViewer (standalone React component)
```

## 5. Génération géométrique et esthétique

### Terrain

- Reconstituer une surface continue à partir des hauteurs, préserver les côtes et la forme des massifs ; employer interpolation raisonnable et lissage des hauteurs avec contraintes de côte/mer, sans déplacer les régions.
- Au démarrage : un maillage de résolution modérée (p. ex. 256–512 sur le plus grand côté, paramétrable) ; ne pas forcer 2048×2048 ni de grandes simulations d'érosion.
- Normales lissées pour les collines ; roche et montagnes éventuellement plus facettées. Les triangulations fortement visibles sur toutes les plaines seraient hors référence.
- Coloration de sol par biome et pente, transitions sobres, priorité aux surfaces mattes/roughness élevée.
- Rochers et crêtes représentés par le relief, pas par une prolifération de props rocheux.
- Eau bleu clair/bleu moyen et opaque ou légèrement translucide, sans shader océan coûteux. Rivières en traits 3D suivant les coordonnées XY et l'altitude, avec correction locale lorsqu'elles traversent le terrain. Lacs cohérents avec le terrain.

### Biomes et végétation

- Biome→profil artistique explicite (textures/matériaux, espèces, densité visuelle, couleur, présence de roches, neige).
- Regrouper les cellules forestières en zones/bosquets plutôt que poser un arbre sur chaque cellule. Densité **symbolique et en unités visuelles**, non simulation réelle.
- Bosquet courant : initialement quelques grands arbres (typiquement 5–25), à calibrer sur la référence ; forêts plus étendues = bosquets supplémentaires ou un nombre supérieur limité.
- Au-delà du nombre, conserver une texture végétale légère au sol pour rendre les forêts lisibles à grande distance.
- Types : conifères foncés pour taïga/altitude, feuillus arrondis verts pour zones tempérées, feuillus ocre isolés pour automne, végétation rare en plaine sèche.
- Taille constante par famille, légère orientation aléatoire déterministe ; pas de chaos de couleurs/sizes.
- `InstancedMesh` lorsque plusieurs copies partagent géométrie/matériau ; limiter draw calls sans chercher à afficher 20 000 objets.
- Exclure l'eau, les lacs, les pentes extrêmes, les routes principales et les centres de POI.
- Seed stable, snapshots/reproductibilité du placement.

### Composition caméra et éclairage

- Perspective inclinée, sensation de maquette ; pan, zoom, orbite limitée, contrôle de bornes.
- Plusieurs cadrages enregistrables : vue générale et vue vallon/forêt/montagnes pour la comparaison à la référence.
- Ombres diffuses raisonnables, matériaux mats, tons sobres ; pas de bloom néon, postprocess volumineux, outlines permanents, UI fantaisiste.
- Texte, noms et frontières politiques : overlay interactif seulement, pas cuits dans les textures.

## 6. Interactivité, coordonnées, compatibilité Multitude

Il existe déjà dans Multitude une séparation `Location` (vérité géographique) / `Space` (représentation), un mode carte 2D Leaflet et des masques régionaux PNG. Le POC doit produire une interface capable de réutiliser ce modèle sans recopier ses entités :

```ts
type DioramaViewerProps = {
  scene: SceneBundleManifest;
  selectedRegionId?: string | null;
  onRegionHover?: (sourceRegionId: string | null) => void;
  onRegionSelect?: (sourceRegionId: string) => void;
  onPoiSelect?: (sourcePoiId: string) => void;
};
```

**Sélection** : raycast sur le terrain → point XY → lookup dans un raster d'IDs de régions sans anti-aliasing (`nearest`) ou un index géométrique → highlight léger. Les arbres ne sont pas les cibles interactives. POI via une couche séparée ; seuls les identifiants sont retournés au produit hôte.

**Mapping** : Azgaar `stateId`/`provinceId`/`burgId` ≠ Multitude `Location.id`. Exporter les IDs Azgaar et laisser Multitude importer ou définir les correspondances. Ne jamais muter `Location.parent` en cliquant/déplaçant un marker.

**Repère** : source `(x,y)` origin top-left, dimensions du générateur ; monde 3D `(X,Z)` centré. Définir un transform inversible et documenté ; attention au sens de l'axe Y, aux UV et au terrain importé depuis GLB.

**Intégration** : Multitude choisit éventuellement un mode de représentation `world_3d_diorama` pour le Space racine. Les Spaces régionaux et les vues 2D restent inchangés. Le viewer doit être lazy-loaded et disposer proprement géométries/textures/context WebGL à la fermeture. Il ne dépend d'aucun backend spécifique.

## 7. Contrat SceneBundle v1 — exigence de portabilité

Exporter un **dossier/ZIP autonome** chargeable sans Azgaar et sans le studio POC :

```text
scene-name/
  manifest.json
  terrain.glb
  biome-mask.png            (si utilisé par le viewer)
  region-id-mask.png        (IDs discrets, pas de lissage)
  props.json                (types, XY, altitude/offset, rotations)
  locations.json            (villes / marqueurs source, optionnel)
  assets/                   (modèles GLB optimisés et textures nécessaires)
  licenses/                 (notices MIT/CC0 et provenance des assets)
```

Champs essentiels de `manifest.json` (contrat à valider avec Zod) : `formatVersion`, `source` (Azgaar version/export hash/seed si disponible), `dimensions`, `coordinateTransform`, `assetPaths`, `regionCatalog`, `poiCatalog`, `cameraDefaults`, `stylePreset`, `generationSeed`.

Les chemins sont relatifs ; aucun appel à la plateforme Azgaar, à une API externe ou au stockage de Multitude pour afficher le bundle. Export complet et import complet doivent reproduire **la même scène**. Le bundle doit permettre de retrouver les IDs de régions et des points d'intérêt même si les assets sont rechargés indépendamment.

**Alternative de stockage** : un `GLB` contenant tout le terrain et toutes les instances n'est pas nécessairement la bonne forme pour l'instancing et le picking. Les placements peuvent rester dans un JSON compact. Choisir sur mesures réelles.

## 8. Harnais Codex / qualité

Créer le POC dans un dépôt distinct (`azgaar-diorama-poc` ou équivalent), sur Git avec tâches vérifiables. Pas d'accès en écriture à Multitude, pas de modification de ses migrations, pas d'auth, pas de base.

Structure simple :

```text
apps/demo/                   interface de test locale (import + viewers + réglages)
src/azgaar/                  parser/normalizer + validation
src/terrain/                  maillage, eau, biomes
src/vegetation/               profils, placement déterministe
src/viewer/                   scène R3F, caméra, picking, surbrillance
src/export/                   SceneBundle writer/reader
tests/                        parsing, géométrie, mapping, reproductibilité
fixtures/                     petits jeux de données non confidentiels
reference/                    référence esthétique si fournie au dépôt
AGENTS.md                     règles permanentes de l'agent
README.md
ROADMAP.md
```

`AGENTS.md` doit préciser : priorité art direction, interdiction de remplacer les assets réels par des primitives finales, interdiction d'inventer le schéma Azgaar ou le format Multitude, maintien du contrat d'export, exécution des tests avant chaque livraison, résumés de modifications et captures visuelles, interdiction de faire du scope creep.

Livraison par étapes :

1. **Audit/fixture** : version Azgaar, JSON Full valide, inventaire assets, captures de modèles candidats, architecture/contrats.
2. **Terrain POC** : formes exactes, côtes, relief et caméra. Capture.
3. **Art POC** : biomes, modèles d'arbres sélectionnés, bosquets, éclairage, palette. Comparaison visuelle explicite à la référence.
4. **Interactivité** : régions/picking/POI, performance.
5. **Bundle portable** : export/import, tests de reproductibilité, visualiseur découplé.
6. **Go/no-go d'intégration** : audit bundle taille/FPS/qualité, README d'intégration Multitude ; **ne pas intégrer réellement** sans validation.

## 9. Évaluations et objectifs

**Art direction (gate bloquante)** : côte et montagne cohérentes ; silhouettes de pins convaincantes, feuillus doux, bosquets espacés ; couleurs mates et naturelles ; faible bruit ; bon contraste à l'échelle Monde ; profondeur observable au zoom ; fidélité à l'image fournie. Demander un avis humain sur deux captures de distance différente, pas noter « validé » automatiquement.

**Fonctionnel** : import JSON Full réel, extraction hauteurs/biomes, pan/zoom sans artefact, clic région et POI, export/reload mêmes coordonnées et même disposition.

**Perf (objectifs de départ, à mesurer)** : démarrage sur desktop courant de quelques secondes, fluidité interactive d'environ 30–60 FPS sur une scène représentative, consommation mémoire raisonnable, pas de fuite GPU après montage/démontage. Mesurer FPS, draw calls, triangles, poids du bundle et temps de chargement. Réduire modèle/résolution si nécessaire.

**Tests techniques** : aucun arbre en mer ; pas de NaN/altitudes inversées ; côtes valides ; IDs région corrects ; `grid/pack` correctement liés ; seed identique = placements identiques ; exporter/importer = même composition ; données manquantes = erreur utile ; affichage sans modèles disponibles = fallback explicite ; changement de presets non destructif ; code typecheck/build/tests.

## 10. Risques et compromis

- **Risque principal : fidélité artistique.** Un moteur correct peut paraître trop « jeu mobile », trop anguleux ou trop lumineux. Remède : sélection précise de 6–10 assets et tests visuels à chaque étape.
- **Risque de données :** variations du format JSON Azgaar et coordonnées grid/pack, formes d'eau/river complexes. Remède : parser/validator + vraies fixtures exportées.
- **Risque géographique :** lissage déformant les côtes/rivières. Remède : contours contraints, test overlay.
- **Risque d'échelle :** les arbres symboliques peuvent paraître gigantesques ou microscopiques suivant le zoom. Remède : calibrage écran, scale par famille, caméra bornée, pas de simulation 1:1.
- **Risque d'intégration :** bundle non autonome, états React couplés aux vues de démonstration. Remède : API viewer pur, SceneBundle versionné, test d'import dans une *deuxième application Vite indépendante* avant Multitude.
- **Risque de licences :** packs mélangés ou copiés sans notices. Remède : inventaire de provenance ; Quaternius/KayKit/Kenney CC0, Azgaar MIT ; vérifier licence exacte de toute bibliothèque de code reprise.

La « faible résolution » Azgaar n'est **pas un risque bloquant** pour le look recherché. Le lissage et un style stylisé peuvent très bien la masquer. Elle le devient seulement si les contours/positions perdent leur cohérence, ou si l'utilisateur veut zoomer jusqu'à des structures non fournies par les données source. Pas d'upscaling ou de terrain millions de triangles imposés au POC.

## 11. Sources vérifiées (consultation novembre 2026)

- Azgaar 3D view : https://github.com/Azgaar/Fantasy-Map-Generator/blob/master/docs/domain/3d-view.md
- Azgaar exports : https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Knowledge-Base
- Azgaar grid/pack : https://github.com/Azgaar/Fantasy-Map-Generator/discussions/1088
- Azgaar license : https://github.com/Azgaar/Fantasy-Map-Generator/blob/master/LICENSE
- Quaternius Stylized Nature MegaKit : https://quaternius.com/packs/stylizednaturemegakit.html
- Quaternius Ultimate Stylized Nature : https://quaternius.com/packs/ultimatestylizednature.html
- KayKit Forest : https://kaylousberg.itch.io/kaykit-forest
- Kenney Nature Kit : https://kenney.nl/assets/nature-kit
- blender-io-azgaar : https://github.com/mimmackk/blender-io-azgaar
- Procedural Terrains : https://github.com/ZyFou/ProceduralTerrains
- R3F : https://r3f.docs.pmnd.rs/
- Three InstancedMesh : https://threejs.org/docs/pages/InstancedMesh.html
- Three Raycaster : https://threejs.org/docs/pages/Raycaster.html

**Décision finale : Codex → POC autonome → validation esthétique/perf/format → Lovable pour l'intégration.**

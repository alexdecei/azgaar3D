# Casting continental M4 / M5

33 modèles actifs M5 :28 du pack nature Quaternius (dont2 variantes optimisées de canopée),2 silhouettes MegaKit réservées à la forêt pourpre,3 bâtiments KayKit rouges. M4 en comptait31. Les anciens modèles nature KayKit restent archivés pour les anciens projets, mais sont remplacés dans les nouveaux projets et leur palette.

Sources officielles et notices CC0 embarquées :

- [Quaternius 150+ Nature / Ultimate Nature](https://quaternius.itch.io/150-lowpoly-nature-models) —26 .blend convertis et2 dérivés supplémentaires. `public/licenses/quaternius-nature.txt`.
- [Quaternius Stylized Nature MegaKit Standard](https://quaternius.itch.io/stylized-nature-megakit) —CommonTree_1 et TwistedTree_1 uniquement ; version Standard gratuite, pas Pro/Source. `public/licenses/quaternius-megakit.txt`.
- [KayKit Medieval Hexagon FREE](https://kaylousberg.itch.io/kaykit-medieval-hexagon) —building_castle_red, building_archeryrange_red, la plus petite home_A/B selon volume mesuré. `public/licenses/kaykit-medieval.txt`.

Conversion : Blender3.6 en tâche de fond. Nature normalisée pivot bas/hauteur1, transformations appliquées ; couleurs des matériaux source baked en couleurs de sommets, un matériau par modèle ; décimation à700 triangles pour arbres/cactus,250 pour petits éléments (si source plus simple, conservée). GLB natif auto-contenu, sans décodeur distant. Les variantes sable/grès dérivent de roches Quaternius CC0 avec une couleur alignée au sol.

MegaKit : alpha et normales des feuilles conservés, écorce simplifiée et textures ramenées à256px ; seule la couleur des feuilles reçoit le traitement pourpre du viewer. Le bois reste distinct. Les verts des autres modèles conservent leur palette native avec de petites variations de luminosité pilotées par le réglage feuillage, sans recoloration globale.

Bâtiments : glTF officiels et atlas embarqués en GLB, modèles rouges exacts. Maximum global3 capitales/8 villes/12 villages, rattachés à des IDs de burgs Azgaar ; les autres lieux restent dans les données. Les bâtiments ne font pas partie des coups de pinceau de végétation.

## Options non intégrées

[Volcano Craftpix](https://craftpix.net/product/volcano-3d-low-poly-models/) est Premium. [Free Desert Mountains](https://free-game-assets.itch.io/free-desert-mountains-3d-low-poly-pack) est gratuit, mais la [licence standard Craftpix §1.2.1/§2.2.1](https://craftpix.net/file-licenses/) interdit les apps exportant l'art sous une forme réutilisable par un autre utilisateur. Notre SceneBundle expose les GLB : ces packs ne sont donc pas embarqués sans autorisation spécifique. Aucun achat effectué. Le biome canyon utilise le grès dérivé Quaternius ; les terres dévastées utilisent sol gris, arbres morts et roches, sans modèle de volcan annoncé.

## Reproduire

`node scripts/fetch-biome-assets.mjs --fetch --convert` télécharge les archives FREE officielles, extrait dans `.tmp/biomes`, convertit puis écrit le catalogue et les notices. Blender3.6 est requis pour cette reconstruction, pas pour utiliser le studio/lecteur. Chemin configurable avec `AZGAAR_BLENDER`. Sans flags : repackaging et mesures des GLB déjà convertis. Aucun token/cookie/URL signée n'est écrit dans les sources. Les archives/cache ne sont pas distribuées. Registre mesuré : `src/assets/biome-catalog.json`.

| ID | Fichier source | Rôle | Biomes | Triangles |
|---|---|---|---|---|
| amazon-canopy | CommonTree_1.blend, variante dense M5 | nature | tropical | 420 |
| amazon-canopy-b | CommonTree_3.blend, variante dense M5 | nature | tropical | 418 |
| conifer | PineTree_1.blend | nature | taiga, temperate | 700 |
| conifer-b | PineTree_3.blend | nature | taiga, temperate | 700 |
| snow-pine | PineTree_Snow_1.blend | nature | ice, taiga | 700 |
| deciduous | CommonTree_1.blend | nature | temperate, savanna, tropical | 700 |
| deciduous-b | CommonTree_3.blend | nature | temperate, savanna, tropical | 700 |
| birch | BirchTree_1.blend | nature | temperate, taiga | 700 |
| snow-birch | BirchTree_Snow_1.blend | nature | ice, taiga | 700 |
| palm | PalmTree_1.blend | nature | tropical, wetland | 700 |
| palm-b | PalmTree_3.blend | nature | tropical, wetland | 700 |
| willow | Willow_1.blend | nature | wetland | 700 |
| cactus | Cactus_1.blend | nature | desert, canyon | 434 |
| cactus-b | Cactus_3.blend | nature | desert, canyon | 416 |
| dead-tree | CommonTree_Dead_1.blend | nature | wasteland, canyon | 700 |
| shrub | Bush_1.blend | nature | temperate, savanna, tropical, wetland | 250 |
| snow-shrub | Bush_Snow_1.blend | nature | ice, taiga | 250 |
| tropical-plant | Plant_1.blend | nature | tropical, wetland | 250 |
| tropical-plant-b | Plant_3.blend | nature | tropical, wetland | 250 |
| grass | Grass_Short.blend | nature | temperate, taiga, wetland | 192 |
| grass-b | Grass_2.blend | nature | temperate, taiga, wetland | 192 |
| dry-grass | Wheat.blend | nature | savanna, desert, canyon | 250 |
| rock | Rock_1.blend | nature | temperate, taiga, wasteland | 70 |
| rock-b | Rock_3.blend | nature | temperate, taiga, wasteland | 72 |
| moss-rock | Rock_Moss_2.blend | nature | wetland, tropical | 78 |
| snow-rock | Rock_Snow_2.blend | nature | ice, taiga | 118 |
| sand-rock | Rock_3.blend | nature | desert | 72 |
| canyon-rock | Rock_4.blend | nature | canyon | 128 |
| crimson-tree | CommonTree_1.gltf | nature | crimson | 2787 |
| crimson-tree-b | TwistedTree_1.gltf | nature | crimson | 3870 |
| medieval-capital | building_castle_red.gltf | capital |  | 5659 |
| medieval-city | building_archeryrange_red.gltf | city |  | 3819 |
| medieval-village | building_home_A_red.gltf | village |  | 1011 |

Finition MegaKit : les cartes de feuilles des deux arbres pourpres ne projettent pas leur ombre géométrique rectangulaire. Le masque de contact/sous-bois fournit leur assise douce ; les autres familles conservent leurs ombres usuelles.

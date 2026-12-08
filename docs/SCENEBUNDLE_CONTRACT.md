# Frontière d'export — SceneBundle et projet éditable

Ce document fixe **des invariants de format**, pas une implémentation unique. Codex doit produire les schémas Zod/TS exacts après inspection des formats réels et les enregistrer ici.

## Deux livrables distincts

### A. DioramaProject — éditable par le studio
Conserve : export original Azgaar ou archive source, son hash/metadata, presets, seed, profils d'assets, liste de strokes d'édition et éventuellement caches précalculés. Les overlays sont régénérables.

### B. SceneBundle — lisible dans Multitude sans studio

```text
scene/
  manifest.json
  terrain.glb                   # ou mesh équivalent documenté
  region-id-mask.png           # indices de régions sans filtrage
  props.json                   # instances et familles/transformations
  locations.json               # POI et IDs source si présents
  materials/                   # textures/masques baked si nécessaires
  assets/                      # GLB/ressources référencés
  licenses/                    # provenance/conditions de redistribution
```

Toute la scène se recharge **sans Azgaar**, sans serveur distant, sans code de génération et sans code de l'éditeur. Les assets ont des chemins relatifs. Le bundle peut être un dossier ou ZIP.

## Manifest minimal

```ts
interface SceneBundleManifestV1 {
  formatVersion: 1;
  generator: { name: string; version: string };
  source: { kind: 'azgaar'; sha256: string; originalVersion?: string };
  bounds: { width: number; height: number; verticalScale: number };
  coordinateTransform: {
    origin: 'top-left';
    axes: 'azgaar-xy-to-three-xz';
    invertY: boolean;
  };
  assets: {
    terrain: string;
    props: string;
    regionMask: string;
    locations?: string;
  };
  regionCatalog: Array<{ sourceId: string; label?: string; maskIndex: number }>;
  cameraDefaults: { /* vue globale et bornes */ };
}
```

Le contrat définitif doit préciser : convention exacte de l'axe Z, amplitude verticale, coordonnées UV et formule monde↔source ; encodage d'indices région (éviter 8 bits si trop de régions), absence d'antialiasing du masque et comportement hors-emprise. Aucun identifiant de Location Multitude n'est inventé. L'hôte fera un mapping `azgaarRegionId → multitudeLocationId` explicite.

## Viewer exportable

```ts
type WorldDioramaViewerProps = {
  scene: SceneBundle;
  selectedRegionId?: string | null;
  onRegionHover?: (sourceId: string | null) => void;
  onRegionSelect?: (sourceId: string) => void;
  onPoiSelect?: (sourceId: string) => void;
};
```

Le viewer ne doit importer **aucun** composant de l'éditeur. Il accepte une scène en mémoire ou des assets résolus par un loader autonome. Il libère proprement les ressources GPU.

## Check-up d'intégration obligatoire
- Exporter le bundle depuis l'app POC ; ouvrir celui-ci dans une **autre application Vite minimale** (pas la même route ni les mêmes hooks d'éditeur).
- Vérifier visuellement : mêmes arbres, relief et couleurs après reload ; mêmes IDs sur clic région/POI.
- Vérifier le montage/démontage de la vue sans fuite manifeste.
- Tester path relatifs et vérification Zod du manifest.
- Le renderer Multitude 2D reste inchangé ; seule la représentation du **Space racine du Monde** pourra utiliser ce viewer.

## Implémentation exacte v1 du POC

Source exécutable du contrat : **`src/model.ts` (Zod + types inférés)**.

### SceneBundle ZIP

Contient `manifest.json`, `terrain.json`, `props.json`, `regions.json`, `locations.json`, `lines.json`, `region-id-mask.png`, `assets/.../*.glb`, `licenses/assets.json` et `licenses/README.txt`. Les chemins sont déclarés dans `manifest.paths`, relatifs, sans URL ni traversée. Les GLB intègrent leurs buffers/images. Seuls les modèles référencés par `props[].assetId` sont inclus. Pas de source Azgaar, strokes ou code d'éditeur.

Manifest : `format:'azgaar-scene-bundle'`, `formatVersion:1`, générateur `atlas-diorama/0.1.0`, nom, provenance `{kind,sha256,originalVersion}`, bounds, transformation, couche et catalogue régionaux, assets, chemins, caméra et seed.

`style?={preset:'pastoral-v1'|'diorama-v2',treeScale,flatShading?}` conserve le contexte d'apparence de la génération. `flatShading` active les normales par face du terrain ; absent, il conserve le rendu lissé historique. Le lecteur ne génère aucun relief à partir du nom du preset. Les échelles finales sont déjà baked dans les placements ; le viewer ne les multiplie pas de nouveau. Cette métadonnée permet aussi au studio de garder l'échelle d'une famille lorsqu'il n'y a aucun arbre de base.

G2 ajoute `forestStyle?:'continuous'` et `treeSpacing?` (unités monde) au contexte de style. Le viewer affiche toujours les placements baked sans les recalculer. Le studio réutilise ce contexte pour les nouveaux traits. Dans les paramètres du projet, `forestStyle:'continuous'` active la génération B approuvée ; absent, l’algorithme historique est conservé, même pour les projets diorama-v2 créés avant G2. Les nouveaux projets démarrent à treeScale .32.

G3 ajoute `materialStyle?:'olive-climate'` aux paramètres et au contexte de style. La température facultative du grid source est associée par ID `pack.g → grid.i`, puis interpolée pendant la génération. Températures et source ne sont pas nécessaires au viewer : seule la couleur finale est exportée. Sans température, neige biome11/altitude ; sans ce paramètre, palette historique conservée.

Support G4 : `terrain.oceanColors?` contient `3*nx*nz` valeurs RGB linéaires bornées, même ordre que le heightfield. Le viewer les affiche sur une grille horizontale à Y=-.025, sans lecture de profondeur/source. Absence : plan historique. `style.water?={roughness,lakeColor,riverColor}` conserve les matériaux des eaux. `parameters.waterStyle?:'matte'|'satin'` commande leur génération, pas le viewer. Ce support n’active aucun nouveau défaut tant que G4 n’est pas choisi.

G4 a depuis été choisi explicitement : `waterStyle:'satin'` est le défaut des nouveaux projets. Les paramètres historiques sans cette propriété conservent le plan et les matériaux précédents. Les couleurs océaniques n’appartiennent pas à la couche de peinture du sol ; les retouches/Undo/Redo du sol les préservent.

Support G5 en préparation : `settlementStyle?:'cartographic'` dans paramètres/style active des glyphes de bâtiments procéduraux partagés, basés sur les lieux de type burg et leur indicateur capital source. Ils n’altèrent ni positions de lieux, ni hiérarchie, ni IDs ; clic renvoie le couple sourceKind/sourceId. Ce ne sont pas des modèles urbains détaillés ni des assets tiers. Absent : anciens repères de capitales conservés.

M1 ajoute `surface?` aux paramètres et à `manifest.style`. Recette strictement versionnée (`version:1`) : detail, scale, bump, smoothness, roughness, waterDetail, waterScale, waterRoughness, waterColor, exposure, sunlight, foliage. Les bornes sont dans surfaceSchema. Cette recette est affichage seul : textures RGBA procédurales déterministes, champs couleur/profondeur filtrés et environnement de réflexion recréés localement par le viewer, sans réseau ni génération géographique. Les tableaux terrain/IDs restent baked et inchangés. Sans recette, ancien rendu ; aucun upgrade silencieux des anciens fichiers.

L’atelier du studio modifie la recette en direct et la conserve dans le projet, le brouillon de génération et les deux scènes base/retouchée. Les strokes et leur historique restent intacts ; Undo/Redo des pinceaux ne remet pas à zéro les matériaux. Les presets et le bouton de réinitialisation permettent le retour des réglages de matériaux. Import PBR externe/édition de modèles ne sont pas inclus dans M1 ; les GLB KayKit et leurs notices restent inchangés.

**Terrain équivalent mesh :** heightfield régulier `nx,nz≤513`, largeur/profondeur monde, tableaux JSON row-major `i=z*nx+x` : `heights[n]`, `colors[3n]` (RGB linéaire), `land[n]` (0/1), `biomes[n]`, `regionMask[n]`, avec `n=nx*nz`. Le viewer reconstruit la triangulation fixe de ces valeurs baked sans génération artistique. `waterPatches?` conserve les cellules lacustres, ID feature et positions XYZ finales à élévation constante. Les lignes ont ID source, type rivière/route, largeur et points XYZ déjà lissés/baked. Le viewer les pose sur le terrain baked ; aucune simulation hydrologique.

**Régions :** polygones terrestres originaux pack en UV, `cellId`, `stateId`, `provinceId`, `sourceId` de la couche sélectionnée. Catalogue `sourceKind:'state'|'province'`. Les lieux distinguent `(sourceKind:'burg'|'marker',sourceId)`. Les IDs Azgaar sont convertis en chaînes, aucun ID Multitude inventé.

**Masque :** PNG RGBA8, sans antialiasing, `nx×nz`, `maskIndex=R+(G<<8)+(B<<16)`, alpha255. Zéro = hors région cataloguée. Un index et un ID source sont distincts. Import vérifie PNG/dimensions/égalité avec `terrain.regionMask`. Ce masque modéré n'est pas utilisé comme frontière exacte : picking par polygones pack indexés spatialement, dans le repère XY immuable.

**Assets :** ID stable, catégorie/famille/variante, chemin GLB, auteur/licence/notice, source/fichier réel, pack version/tier, hauteur et pivot. `normalization.scale=height/sourceHeight`, pivot bas centré et axe haut Y. Placements finals : `id,assetId,position,rotation,scale`. Les paramètres `foliage` (saturation/luminosité) ciblent seulement les verts dominants de l'atlas, à l'identique dans le lecteur indépendant. UV/atlas conservés, pas de teinte globale des troncs/roches ; le masque de couleur est une heuristique explicite.

`groundOffset?` est un décalage de pose artistique : les roches sont enfouies de 25% de leur hauteur cible pour éviter une impression de flottement sur les collines. Il est déjà appliqué aux positions baked ; le viewer ne l'ajoute pas une seconde fois. L'éditeur le conserve en reposant les objets après sculpture.

### Coordonnées

Source `W×H`, `L=max(W,H)`, largeur monde `Sx=100W/L`, profondeur `Sz=100H/L` :

```text
u=x/W ; v=y/H
X=(u−0.5)*Sx ; Z=(v−0.5)*Sz ; Y=hauteur baked
x=(X/Sx+0.5)*W ; y=(Z/Sz+0.5)*H
```

Nord = `−Z`, origine source en haut à gauche, `invertY:false`. v et Z augmentent vers le sud. Hors `[0,1]²`, pas de région. Rayon de pinceau relatif à la largeur : distance `sqrt(du²+(dv*H/W)²)`, donc circulaire dans le monde. Résolution affectée au côté le plus long et bornée sur les deux axes, y compris portrait.

Le relief interpole pack.h dans le masque canonique pack `h≥20`. g→grid est vérifié mais ses hauteurs différentes ne remplacent pas pack.h. Avant lissage terrestre contraint : altitude `.12+((max(0,h−19)/81)^1.65)*verticalScale`. Le bundle stocke les valeurs finales et n'applique plus cette formule. Les retouches ne déplacent aucune côte, emprise ou frontière canonique.

### Projet éditable .azd

JSON UTF-8 : `format:'azgaar-diorama-project'`, `version:1`, `source:{type,sha256,json,name}`, `parameters`, `assets` (GLB en `data` base64 et notices), `strokes`, `historyCursor`. Le texte source exact, lore et champs inconnus compris, est préservé et son SHA-256 vérifié. Preset algorithmique explicite `pastoral-v1` (historique conservé) ou `diorama-v2` (nouveaux projets, relief G1 approuvé). La génération du preset précède toujours le replay des strokes ; le lecteur reçoit seulement son résultat baked. Version générateur0.1.0 et verrou npm fixent l'implémentation du POC.

Les points UV sont les dabs interpolés effectivement appliqués, rejoués dans l'ordre stocké. Un trait = une transaction ; traits après curseur disponibles pour Redo. Reset de couche = trait d'effacement annulable. Le cache de végétation masquée par pente est reconstructible, jamais une vérité exportée. Nouvelle source = projet séparé sans réassociation silencieuse de traits.

### Validation / lecteur

ZIP : 100Mo compressés, 250Mo décompressés, 4096 entrées. Projet : 220Mo. Nombres finis, longueurs, chemins, IDs, références, GLB et PNG vérifiés. GLB avec URI externe, Draco, Meshopt ou KTX2 refusés avec erreur.

`WorldDioramaViewer` reçoit `scene`, `assetFiles`, sélection/callbacks région/POI. Événements génériques de surface et `children` permettent les outils de l'hôte, sans import `azgaar/`, `generation/` ou `editor/`. Matrices d'instances appliquées au montage/reconstruction ET changement de données ; ressources GPU libérées au démontage.

`apps/reader/` est une autre racine Vite. Le test navigateur y charge le ZIP téléchargé, vérifie ID sur clic, absence de requête source/parser/génération/éditeur et trois cycles démontage/remontage. Round-trips vérifient terrain, couleurs, placements, apparence et IDs. Le test de rendu inspecte aussi les matrices d'instances pour éviter une scène dont seuls les JSON seraient corrects.

### Profil de présentation M2

`style.surface.version:1` admet `artStyle?:'storybook-v1'`, `contact?:number` dans [0,1] et `assetRoughness?:number` dans [.25,1]. Le soleil accepte maintenant [.5,3.2]. Absence de `artStyle` : rendu M1/historique inchangé. Aucun nouveau fichier ni ressource distante n'est requis.

Sous `storybook-v1`, le viewer reconstruit un **mesh d'affichage polygonal**, au lieu de la grille régulière : éventail par cellule terrestre source, sommets partagés, hauteurs échantillonnées du champ baked, frontière côtière à .035 et berges lacustres au niveau baked +.025. Il ne régénère pas le monde et n'importe aucun code d'éditeur. Les normales et un masque RGBA local (contact sous props et distance au rivage) sont des ressources d'affichage reconstructibles. Les positions baked des props restent intactes : leur Y affiché suit le mesh en préservant l'écart au terrain ; idem pour les glyphes et rubans de route/rivière. Les segments de ruban hors polygones terrestres ne sont pas dessinés. Aucune hydrologie n'est déduite.

**Conséquence consommateur :** le champ baked reste la vérité éditable de hauteur ; pour reproduire exactement l'apparence M2 et les hauteurs de contact visibles, utiliser le viewer et son échantillonneur `coastalSampler`, pas seulement trianguler le heightfield. Les polygones, coordonnées XZ, IDs, source, lore et tableaux baked sont inchangés. Les projets et bundles conservent le profil ; le lecteur indépendant applique la même reconstruction, sans accéder à Azgaar source.

Sous le profil M2 seulement, la silhouette affichée des arbres est abaissée à82% et élargie à125% autour du pivot bas ; les transformations baked restent intactes. Le contact et une teinte de sous-bois relient les couronnes en masses plus lisibles.

### Contexte M3

`parameters.forestStyle` et `manifest.style.forestStyle` acceptent maintenant `compact` en plus de `continuous` ; le contexte conserve `treeScale:.25` et `treeSpacing:.25`. La borne minimale de treeScale passe à .2. Il s'agit de **placements baked** : le viewer ne peuple pas les forêts. Le profil historique `continuous` reste inchangé. Les accents suivent les mêmes coordonnées et IDs de props, avec un ID de maille stable même si plusieurs tombent sur le même texel à basse résolution.

`settlementStyle:'none'` masque glyphes et marqueurs 3D de lieux, sans retirer `locations.json`, son lore, sa hiérarchie ou ses IDs. `cartographic` conserve le rendu historique. Le casting de nouveaux projets contient12 modèles sans Tree_3 ; les anciens projets/bundles restent autonomes avec leur casting embarqué. Le viewer ne filtre pas arbitrairement les assets d'un ancien bundle.

### M4 — États, biomes d'affichage et vrais modèles de lieux

Les versions de projet/SceneBundle restent1, avec champs optionnels compatibles avec les anciennes données : `parameters.biomeStyle?:'state-zones-v1'`, `parameters.biomeOverrides?:Record<stateId,BiomeKey>`. Les anciens projets sans ce profil gardent leur interprétation précédente. Les nouvelles créations/export-exemples enregistrent les identités inférées comme overrides explicites pour conserver les choix territoriaux lors des replays.

`manifest.style.biomeStyle` et `biomeZones` décrivent l'interprétation finale : `[{stateId,label,biome,uv:{u,v}}]`. Le `stateId` vient des polygones canoniques, jamais d'un nom ni d'un nouvel ID Multitude. Les zones inconnues/dupliquées sont refusées à l'import/export. Les couleurs de sol et placements sont **baked** ; le viewer lit ces couleurs et métadonnées sans inférer un biome ni repeupler la carte. `terrain.biomes` garde les codes Azgaar d'origine, et `regionMask`/polygones/hauteurs/tracés/lieux source sont inchangés.

Le registre d'assets admet `role?:nature|capital|city|village`, `biomes?:BiomeKey[]`, et les props `locationId?:string`. Sous `settlementStyle:'medieval'`, les modèles remplacent les glyphes procéduraux. Les props de bâtiment doivent référencer un burg source existant, correspondre au statut de capitale, et respecter le plafond global3/8/12. Les lieux restants ne sont jamais retirés du bundle. Les bâtiments sont protégés des pinceaux de végétation ; leur Y suit les retouches de relief comme les autres props fixes.

Le traitement pourpre des feuilles MegaKit est une recette sélective du viewer, préservant alpha/normales et écorce. Les couleurs natives des autres modèles sont conservées avec variation légère de luminosité. Pour reproduire l'apparence M4, le consommateur doit utiliser ce viewer et comprendre le profil, comme pour les recettes de surface M1/M2. Les GLB restent autonomes, sans ressources externes ni décodeur de compression requis. Le SceneBundle n'inclut pas les archives originales ni du contenu Craftpix non autorisé pour cet export.

`manifest.distance?:{unit:string,unitsPerPixel:number}` conserve l'échelle horizontale source lorsqu'elle existe. Étendue de la carte = `bounds.sourceWidth × distance.unitsPerPixel` ; elle ne convertit pas la hauteur artistique ou la taille des props en altitude/taille physique.

Le viewer ajoute `hoveredRegionId?:string|null` à l'API contrôlée. Les callbacks existants alimentent cet état chez l'hôte. Les surbrillances sont des calques projetés sur les polygones exacts et n'altèrent aucun buffer baked ; les noms/biomes sont affichés par l'UI du studio ou lecteur. Sélection et survol sont transitoires, pas des retouches exportées. Le lecteur indépendant reçoit toujours uniquement le ZIP et les assets embarqués.

### M5 — Paysages locaux et cadrage ouest

Champs optionnels compatibles avec les fichiers version1 : `parameters.landscapeStyle:'western-continent-v1'` et `settlementFocus:'west'`. Absence : algorithme M4 conservé exactement. Ces valeurs sont conservées dans `manifest.style`, avec `landscapeReports` de type `{kind:'amazon'|'ice-retreat',stateId,eligibleSamples,affectedSamples,protectedSamples,coverage,cutoffU?,mountainHeight?,mountainSlope?}`. Les références d'État et les comptes sont validés ; les rapports documentent le masque raster artistique, pas une aire physique exacte. Les `biomeZones` admettent `summary?:string` pour décrire un État composite.

`terrain.visualBiomes?:number[]` et `denseForest?:number[]` ont exactement nx×nz éléments. Codes d'affichage0=mer/non assigné,1=ice,2=taiga,3=temperate,4=tropical,5=savanna,6=desert,7=canyon,8=wetland,9=crimson,10=wasteland ; masque dense0/1. `terrain.biomes` reste le tableau Azgaar original. Les couleurs et props sont déjà baked ; aucune interprétation du profil ni nouvelle génération n'est demandée au lecteur. Les masques renseignent le projet/éditeur et restent portables.

`manifest.cameraFocus?:{position:[x,y,z],target:[x,y,z],label:string}` est un cadrage facultatif initial. `cameraDefaults` conserve la vue globale historique. API viewer : `view:'west'` choisit le focus, `view:'world'` la vue globale ; sans view explicite, le focus est utilisé s'il existe. Les hôtes peuvent ignorer ce bookmark sans modifier le monde.

Le registre accepte `purpose?:'amazon-canopy'` pour les deux variantes de canopée CC0 simplifiées. Ce champ sélectionne un pool de génération/peinture ; il ne déclenche aucun chargement distant ni effet spécial du viewer. Les limites de lieux, bindings Azgaar et fichiers GLB autonomes M4 restent identiques.

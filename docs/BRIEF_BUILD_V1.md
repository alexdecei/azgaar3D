# PROMPT CODEX — AZGAAR → DIORAMA 3D (POC AUTONOME)

Tu es chargé de construire un **véritable proof of concept fonctionnel et visuellement convaincant**, dans un **nouveau dépôt séparé** de Multitude, pour transformer un export Full JSON d'**Azgaar Fantasy Map Generator** en carte de fantasy **3D low-poly stylisée** navigable dans le navigateur.

Lis intégralement le document de référence **`MULTITUDE_AZGAAR_3D_POC_ETUDE_RND.md`** fourni avec ce prompt, et consulte **l'image de référence du style** fournie en pièce jointe ou dans `reference/style_reference.png`. Le document définit les choix techniques, sources, contraintes, art direction, formats et tests. Si une décision mineure du document doit évoluer après inspection de données réelles, explique-la dans `ROADMAP.md` au lieu de la contourner silencieusement.

## A. La vision, à ne jamais perdre

Je veux une **maquette fantasy 3D vue en plongée** : collines douces, montagnes réellement volumétriques, rivières bleues, clairières et grands groupes de conifères/feuillus reconnaissables. La caméra se déplace et zoome ; on ressent une profondeur réelle. Le rendu doit être **le plus fidèle possible à l'image de référence**. Ce n'est pas du « low-poly mobile » ultra-facetté, ni une carte 2D surélevée.

La référence fait foi pour la palette, la silhouette des arbres, le rapport de taille arbres/montagnes, la densité, la lumière et les proportions. Pas de saturation excessive, pas de triangles géants colorés, pas de terrain tout plat, pas de brouillard épais, pas de gros post-processing ni d'UI surchargée.

**Très important sur la densité :** pas de simulation écologique. Un massif forestier est représenté par **quelques gros arbres stylisés disposés en bosquets**, pas par un arbre par cellule Azgaar ni des dizaines de milliers d'arbres. Un bosquet peut commencer avec 5–25 arbres et se régler ensuite à l'œil. Taille stable par famille d'arbre, variations de rotation légères. La cohérence de représentation et le style priment sur la densité réelle.

**Une basse résolution de heightmap est acceptable**. Ne perds pas le chantier en tessellation extrême ou érosion haute-fidélité. Lissage du relief, côtes cohérentes, normales de surface et matériaux adaptés suffisent pour commencer. L'esthétique est la contrainte majeure.

## B. Décision d'architecture

1. **POC autonome dans un dépôt Git distinct** (`azgaar-diorama-poc`). **Aucune modification à Multitude**. Pas de Supabase, backend, MCP, IA, auth ou service payant.
2. Stack : React + Vite + TypeScript strict, Three.js + React Three Fiber + Drei. Choisis les versions compatibles vérifiées. Vitest pour les fonctions pures, Playwright pour la navigation et les captures si possible, Zod pour les schémas.
3. **Sépare impérativement** parseur Azgaar, données normalisées, génération de scène, rendu Three.js, UI de démonstration et export. Le visualiseur doit pouvoir être remonté dans Multitude plus tard sans importer l'interface du POC.
4. Prépare dès le départ un contrat de sortie portable : **SceneBundle versionné**, dossier ou ZIP autonome, chemins d'assets relatifs, manifest JSON, terrain GLB (si approprié), modèles/placements, masques régions et POI. La scène doit être reloadable **sans Azgaar et sans l'éditeur POC**.
5. L'export conserve les coordonnées Azgaar et un transform explicite vers le repère Three.js. Les IDs Azgaar NE SONT PAS les IDs des `Location` Multitude ; ne suppose aucune correspondance automatique.
6. N'introduis pas de 3D partout dans Multitude : l'intégration future concernera seulement le **Space racine / carte du monde**, les cartes 2D régionales resteront inchangées.

## C. Première mission : audit ciblé et harnais (puis BUILD)

Ne te contente pas de rendre un plan théorique. Commence par les vérifications nécessaires, documente brièvement puis **construis**.

- Examine les sources d'Azgaar : https://github.com/Azgaar/Fantasy-Map-Generator ; particulièrement la vue 3D (`src/controllers/view-3d.ts`), les structures `grid`/`pack`, l'export JSON et la licence MIT. La documentation officielle : https://github.com/Azgaar/Fantasy-Map-Generator/blob/master/docs/domain/3d-view.md.
- Examine le précédent MIT d'import JSON vers Blender : https://github.com/mimmackk/blender-io-azgaar.
- Ne recopie pas tout Azgaar et ne lance pas son application dans le POC. Extrais seulement les informations et éventuellement algorithmes strictement utiles, avec notices.
- Vérifie un **vrai export Full JSON** et sa version. Si aucun n'est accessible, documente le manque, crée un jeu de test **explicitement synthétique** et implémente le support JSON sur la base de la doc, mais ne prétends pas avoir validé la compatibilité réelle tant qu'un vrai export n'a pas été testé. Prépare l'interface pour recevoir mon export.
- Crée `AGENTS.md` avec les règles permanentes, `ROADMAP.md` avec étapes, état et décisions, `docs/ARCHITECTURE.md`, `docs/SCENEBUNDLE_V1.md`, `docs/ASSET_SELECTION.md`.
- Initialise scripts `dev`, `build`, `typecheck`, `test` (plus `test:e2e` si Playwright installé). Git propre, commits par étapes si l'environnement le permet.

## D. Bibliothèque d'assets : du vrai travail artistique, pas des primitives finales

Choix à tester en priorité : **Quaternius Stylized Nature MegaKit (2024)** (CC0) : https://quaternius.com/packs/stylizednaturemegakit.html. Ce pack annonce 40 arbres mais **la version gratuite n'inclut que 60–70 % des modèles** : n'utilise pas de ressources de l'édition payante sans acquisition. Compare-le à **Quaternius Ultimate Stylized Nature Pack (2022)** (CC0) : https://quaternius.com/packs/ultimatestylizednature.html. Les deux proposent notamment des formats glTF.

Compare son rendu dans **notre scène éclairée**, pas seulement la miniature du catalogue. Sélectionne :
- 2 ou 3 conifères sombres, branches et silhouette coniques en volumes ;
- 2 ou 3 feuillus à canopée arrondie, vert/ocre ;
- quelques rochers, buissons si utiles.

Si le pack ne permet pas d'atteindre un rendu proche de la référence, teste **KayKit Forest Nature Pack FREE** (CC0) : https://kaylousberg.itch.io/kaykit-forest. Réserve **Kenney Nature Kit** (CC0, https://kenney.nl/assets/nature-kit) au prototypage ou aux modèles très éloignés. Ne mélange pas visuellement les packs sans harmoniser géométrie, matériaux, couleurs et dimensions. Si nécessaire, adapte quelques modèles CC0 dans Blender ou construis 2–3 modèles originaux adaptés. L'objectif n'est pas de cocher « assets chargés », mais **de rendre le diorama beau**.

Télécharge uniquement les fichiers dont la licence et le mode de distribution sont clairs. Conserve notices et provenance. Si les téléchargements externes ne sont pas disponibles dans ton environnement, crée l'interface d'asset registry + placeholders techniques identifiés comme tels, indique précisément les fichiers à ajouter et continue le reste. **Ne présente jamais un placeholder comme rendu final validé.**

Crée un écran d'inspection des assets (planche de modèles) montrant les arbres candidats sous un éclairage identique. Fixe les tailles et pivots. Versionne le choix dans `docs/ASSET_SELECTION.md`.

## E. Import Azgaar et données normalisées

V1 : import via fichier **Full JSON** (`Export > JSON > Full`). Ne commence pas par parser les formats `.map` et `.gz` ; conserve la possibilité future. Aucun scraping du site Azgaar.

Parcours les champs réels et normalise les données : hauteur, terre/eau, biome, températures/précipitations pertinentes, États/provinces, villes, rivières/lacs, routes si fiables.

**Attention :** `grid` et `pack` ont des cellules différentes, `pack.cells.g` sert de correspondance ; `grid.cells.h` n'est pas indexable avec un identifiant de cellule `pack` brut. Vérifie toutes les correspondances de façon typée et testée. Ne confonds pas XY cartographiques et GeoJSON lon/lat.

Valide formats, longueurs d'arrays, valeurs manquantes et dimensions. Affiche une erreur intelligible si l'import échoue. Ne modifie jamais le JSON original.

## F. Terrain et représentation

- Génère une surface 3D dont relief, littoral et masses terrestres suivent réellement la carte Azgaar.
- Lissage doux sur les plaines et collines, relief plus caractérisé sur les montagnes, **sans réinventer ni déformer la géographie**. Résolution initiale modérée et configurable.
- Vraies faces rocheuses et sommets neigeux où pertinent (altitude/pente/température), matériaux **mats**, palette sobre inspirée de la référence.
- Eau simple et lisible : niveau marin, lacs, rivières bleues dans les vallées, pas de physique d'eau. Vérifie qu'elles n'apparaissent pas de façon absurde au-dessus du relief.
- Aucun label politique ni frontière cuits dans les textures.
- Crée un `VisualStylePreset` explicite, réutilisable et éditable dans le POC (au minimum couleurs sol, conifères, feuillus, roche, neige, eau, densité des bosquets, relief, lumière).
- Forêts : **regroupement en bosquets** et placement spatial parcimonieux déterministe, selon le biome et sa couverture ; exclure eau, zones trop abruptes et POI principaux. La densité affichée est symbolique et contrôlée par une règle artistique, pas une échelle écologique.
- Utilise l'instancing lorsque réellement utile pour les arbres répétés. Pas de milliers de meshes créés sans raison.

## G. Visualiseur

- Composant `WorldDioramaViewer`, découplé de l'interface de démonstration.
- Caméra perspective inclinée, pan/zoom, orbit limité, bornes pour éviter de passer sous le terrain ; conserver la sensation de se rapprocher des arbres/montagnes, sans mode marche.
- Direction artistique calme : lumière naturelle douce, ombres contrôlées, pas de grosses surbrillances, pas d'UI game-like.
- Performance : charger/décharger proprement, disposer les ressources GPU, éviter les rendus permanents inutiles si une stratégie demand-driven est compatible avec les contrôles de caméra.
- Interactivité : **seules les régions et les POI sont sélectionnables**. Raycast contre le terrain puis résolution région via coordonnées XY/UV et masque d'IDs ou équivalent ; survol et highlight subtil ; sélection qui remonte l'ID source Azgaar. Arbres non interactifs. Aucune mutation géographique.

## H. Interface POC limitée

Un écran simple, non productisé :
- importer le JSON Full ;
- afficher la carte 3D ;
- choisir un preset visuel et modifier quelques paramètres (échelle verticale, densité, échelle des arbres, inclinaison, lumière) ;
- activer une grille/overlay de debug séparé facultatif pour tester les coordonnées ;
- afficher stats de scène et erreurs de parsing ;
- exporter un SceneBundle ZIP ;
- rouvrir un SceneBundle ZIP ;
- captures de comparaison cadrage général / zoom vallée / forêt / montagne.

L'utilisateur doit rapidement parvenir à la carte, sans passer par un éditeur 3D complexe.

## I. SceneBundle et intégration future Multitude

Le résultat **doit pouvoir être chargé dans une autre application React** sans lancer le convertisseur. Définis contractuellement le bundle : `manifest.json`, terrain, asset catalog, placements, masques d'identifiants des régions (sans antialiasing), points d'intérêt et transformation de coordonnées. Chemins relatifs, hash/version/source. Implémente validation à l'import.

Le viewer expose au minimum :

```ts
type WorldDioramaViewerProps = {
  scene: SceneBundleManifest;
  selectedRegionId?: string | null;
  onRegionHover?: (azgaarRegionId: string | null) => void;
  onRegionSelect?: (azgaarRegionId: string) => void;
  onPoiSelect?: (azgaarPoiId: string) => void;
};
```

Avant de parler d'intégration à Multitude, crée **un deuxième mini-consommateur Vite isolé** ou un test d'import indépendant qui charge le SceneBundle et utilise uniquement l'API du viewer. C'est le test de portabilité décisif.

Prépare une note `docs/MULTITUDE_INTEGRATION.md` : adapter un Space racine à `3D_DIORAMA`, mapping explicite IDs Azgaar ↔ Location IDs, sélection/hover → panneau fiche, chargement lazy, fallback 2D, aucune réécriture du modèle canonique des Locations. **N'implémente aucune de ces modifications dans Multitude.**

## J. Tests, captures et contrôle qualité

Implémente des tests vérifiables :
- parsing réel et erreurs claires ;
- grid/pack mapping ;
- hauteurs/mer/biomes ;
- arbre jamais placé en eau ni sur pente interdite ;
- même seed = mêmes positions et types ;
- import → export SceneBundle → reimport = même scène/coords/IDs ;
- sélection et highlight de régions corrects ;
- visualiseur montable/démontable sans fuite évidente ;
- `typecheck`, tests, build propres.

Mesure dans une scène représentative : temps de chargement, FPS si disponible, nombre de draw calls, triangles, arbres, taille du bundle. Optimise au besoin. L'absence d'une mesure doit être déclarée, pas inventée.

**Critère artistique bloquant** : compare par captures et commentaire explicite au fichier `reference/style_reference.png` : doux mais volumétrique, montagnes visuellement convaincantes, pins sombres, feuillus arrondis, peu de props mais lisibles, palette non criarde, miniature fantasy. Si les assets choisis ne conviennent pas, revois-les. Ne remplace pas cette revue par la validation des tests unitaires.

## K. Ordre d'exécution et livrables

Construis en séquences et mets à jour `ROADMAP.md` à chaque phase :

1. **Infrastructure + analyse réelle d'Azgaar et des assets**, contrats et tests de base.
2. **Importer + normaliser + rendre le relief**, avec premier screenshot.
3. **Art direction + terrains + arbres réels + biomes/eau**, avec comparaisons visuelles.
4. **Caméra + interactions région/POI**, avec tests.
5. **SceneBundle import/export + consommateur indépendant**, avec tests.
6. **Optimisation, documentation d'intégration et décision go/no-go**.

Si un asset ou un export utilisateur manque, ne bloque pas complètement : avance sur les modules indépendants, documente clairement le blocage et les commandes/chemins à compléter. Priorise une **démo navigable réelle** plutôt que 1000 lignes de documentation sans rendu.

À la fin de cette exécution, donne :
- la commande exacte pour lancer le POC ;
- les fichiers créés ;
- les assets utilisés et leurs licences ;
- l'état de chaque phase ;
- captures ou chemin vérifié des captures ;
- tests effectués/résultats ;
- mesures de performance si obtenues ;
- limites et écarts visuels par rapport à la référence ;
- procédure d'import de MA propre carte Azgaar ;
- procédure export/réimport du SceneBundle ;
- éléments nécessaires pour le futur prompt d'intégration Lovable.

**Ne touche pas à Multitude. Ne te contente pas d'un plan. Construis le POC, conserve les frontières de portabilité et traite la qualité du rendu comme le premier critère produit.**

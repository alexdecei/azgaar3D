# M4 — Continent, États et biomes

Demande : donner une richesse de continent au monde, en conservant la direction de rendu M3. Image d'inspiration globale copiée dans `reference/biome_inspiration.png`, sans la présenter comme une nouvelle référence de style.

17 États terrestres reçoivent10 identités naturelles. L'entrée neutre0 n'a pas de terrain sur cette source, donc pas de zone artificielle ajoutée. Les identités sont une interprétation artistique par statistiques Azgaar (température, aridité, altitude, couverture forestière/marécageuse), complétée par deux milieux fantasy pourpre/dévasté ; ce n'est pas une réécriture des codes source. La palette baked et les props autorisés donnent une lecture distincte à chaque milieu. Les États proches peuvent partager un biome, avec leurs propres frontières et noms. Une petite transition de sol évite une carte politique d'aplats purs.

## Fonctionnement livré

Survol : calque géométrique transparent, contour et nom discret près du pointeur. Clic : sélection persistante plus marquée, nom et biome dans une carte. Le changement de survol ne remplace pas la sélection. Les contours suivent les vrais polygones source et la surface/littoral affichés. Les overlays sont temporaires et ne modifient pas les buffers terrain ni l'export.

Casting :26 Quaternius Ultimate Nature,2 arbres MegaKit réservés au pourpre,3 bâtiments KayKit Medieval rouges.31 modèles actifs,30 utilisés sur cet exemple. Source et notices : `docs/ASSET_BIOMES.md`. La conversion prépare pivots, normales, couleurs natives, alpha et budgets avant GLB ; aucun décodeur distant ni dépendance runtime ajoutée. Les anciens projets gardent leurs assets embarqués et profils.

Les implantations sont limitées globalement à3 capitales/châteaux rouges,8 villes/stands de tir à l'arc rouges,12 villages/petites maisons rouges. Tous correspondent à de vrais burgs, sans fausse capitale ni nouvel ID.1244 lieux restent dans le bundle. Les bâtiments sont exclus des pinceaux de végétation et suivent le relief lorsqu'il est retouché.

Le JSON source expose une échelle4km par pixel sur2560px : carte de10240km de large. Cette étendue source est affichée, sans prétendre que la hauteur artistique ou les modèles représentent des dimensions physiques réelles. Les [règles de mesure Azgaar](https://gist.github.com/Azgaar/b845ce22ea68090d43a4ecfb914f51bd) multiplient la distance du dessin par le facteur d'échelle.

La recette M3 demandée est inchangée, y compris #19789f pour l'eau. Le shader conserve maintenant les couleurs baked des zones ; il ne les remplace plus par la prairie olive uniforme. Le réglage feuillage fait varier légèrement la lumière des verts natifs sans recolorer globalement le nouveau pack ; le pourpre est appliqué aux feuilles MegaKit seulement.

## Zones du nouvel exemple

| État canonique | Interprétation |
|---|---|
| Principality of Krapji | tropical |
| Ulus of Khalhia | canyon |
| Holy State of Zizin | temperate |
| Kingdom of Vin | temperate |
| Kingdom of Rosia | taiga |
| Paramount Chiefdom of Zhizuh | taiga |
| Kingdom of Khiz | desert |
| Kingdom of Rod | temperate |
| Grand Duchy of Arius | temperate |
| Tribe of Brukh | taiga |
| Tribe of Kha | tropical |
| Galan Horde | crimson |
| Khanate of Ulagon | ice |
| Kingdom of Hergek | tropical |
| Paramount Chiefdom of Yultoch | savanna |
| Chiefdom of Nanar | wasteland |
| Duchy of Gror | wetland |

Les nouvelles créations de projet enregistrent ces identités dans `parameters.biomeOverrides`. Les `.azd` et `.scene.zip` sont régénérés. Les biomes Azgaar, reliefs, côtes, masques/IDs politiques, tracés et positions des lieux sont comparés exactement à M3. Couleurs et props sont les couches artistiques volontairement modifiées.

## Reproduction et preuves

Studio5173, lecteur indépendant5175. `npm run example:project`, puis `npm run prepare:demo`.

- `npx tsx art-comparisons/M4/capture.ts` :5 cadrages avant/après identiques, détails de chaque biome disponible, vrai survol/clic dans le lecteur avec la recette auteur ; contrôle données canoniques et erreurs JS/GLSL. `before.scene.zip` est le M3 conservé avant modification.
- `npx tsx art-comparisons/M4/check-workshop.ts` :14 réglages exacts, contrôles live, projet sauvegardé/rechargé, trait sol et Undo/Redo des buffers, export, lecteur indépendant/navigation, survol + nom + sélection persistante, compte3/8/12, aucune requête source/parser/générateur/éditeur depuis le lecteur.
- `npm test -- --maxWorkers=2` :59 tests, dont conservation géographique, modèles endémiques, budget, plafonds et bindings Azgaar, rond-trip ZIP, overrides, protection bâtiments et reset relief, ainsi que composition/toggle des shaders pourpres.
- `npm run build` et `npm run build:reader` :typecheck et builds production.

Les captures `state-*`/`workshop-*` documentent le scénario de manipulation des curseurs ; `default-*`, `after-*` et `after-zone-*` montrent les réglages auteur. Le navigateur est Chromium/SwiftShader : pas de FPS matériel revendiqués. Comparer les appels/triangles/textures dans `checks.json`. La suite historique E2E complète n'est pas relancée, le scénario ciblé couvre les flux modifiés.

## Limites concrètes

Pas de volcan Craftpix ni de montagnes Craftpix embarqués : Premium pour les volcans et restriction de licence sur l'export d'art réutilisable pour les deux packs. Les canyons utilisent du grès Quaternius recoloré, les terres dévastées des roches et arbres morts. Un vrai volcan restera à intégrer avec un actif autorisé. Pas de simulation de climat/hydrologie ni de déplacement de frontières. Le nombre limité de symboles reste cartographique, et les biomes sont dominants par État plutôt qu'une écologie réelle au kilomètre. L'appréciation artistique finale reste humaine.

Finition MegaKit : les cartes de feuilles des deux arbres pourpres ne projettent pas leur ombre géométrique rectangulaire. Le masque de contact/sous-bois fournit leur assise douce ; les autres familles conservent leurs ombres usuelles.

Mesure finale :3 416 249 triangles /38 appels /18 textures, contre3 622 735 /18 appels /21 textures dans M3. Les triangles diminuent d’environ5,7%, les appels augmentent avec la variété ; aucun gain FPS matériel affirmé.4883 props finaux, dont23 bâtiments. Le profil et les exemples sont à jour.

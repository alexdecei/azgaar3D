# Validation du POC — 13 novembre 2026

L'implémentation technique est livrée. **La fidélité artistique finale reste à l'appréciation de l'auteur** : les captures sont des preuves du rendu réellement obtenu, pas une validation utilisateur.

## Ce qui fonctionne et preuves

- Import du vrai Full JSON Mundokaï3 Azgaar1.158.0 :2560×1185,50 008 cellules grid,27 646 pack,4 768 différences de hauteurs pack/grid[g]. L'original UTF-8 et son SHA sont conservés, lore compris.
- Terrain, eau,210 cellules de lacs à altitude source, fleuves et routes lissés, biomes, navigation, régions/POI. Picking par polygones pack, indépendant du relief.
- Sol, végétation par familles/variantes et relief raise/lower/smooth/flatten. Dabs continus, rayon circulaire, un trait=une transaction, Undo/Redo, reset de couche, comparaison avant/après, côte protégée. Espace+drag ne peint pas.
- Sauvegarde et réouverture du projet avec historique : scènes comparées exactement par SHA JSON. Import GLB personnalisé avec métadonnées, normalisation, galerie et peinture réellement testés.
- ZIP display-only téléchargé puis ouvert dans une autre application Vite. Clic même ID source, aucune requête vers parser/générateur/éditeur/source, trois cycles montage/démontage sans erreur JS. Même relief, palette, modèles et positions.
- 14 modèles KayKit FREE1.0 sélectionnés parmi105 glTF réellement inventoriés. Registre typé et mesuré, atlas/UV incorporés aux GLB, familles indépendantes des chemins. Export limité aux modèles utilisés.

## Vérifications exécutées

| Vérification | Résultat |
|---|---|
| `npm run typecheck` | Passe, TypeScript strict |
| `npm test` |35 tests /4 fichiers : parsing-génération, moteur, export et assets |
| `npm run test:e2e` |3 scénarios Chromium passent : rendu/casting, GLB custom+réglages brouillon+compact, puis3pinceaux/histoire/projet/lecteur |
| `npm run build` | Passe, studio `dist/` |
| `npm run build:reader` | Passe, autre racine Vite `apps/reader/dist/` |
| `npm audit` après mise à jour Vitest5 |0 vulnérabilité lors de l'installation finale |

La génération conserve également l'échelle des arbres peints lorsque la densité de départ est nulle (test unitaire et parcours navigateur avec régénération).

Les E2E contrôlent aussi les matrices des instances au montage, après édition et lors du passage monde→galerie (y compris quand le nombre d'objets reste identique). Cela détecte les arbres présents dans le JSON mais absents/mal placés à l'écran. Les captures compactes vérifient l'absence de débordement horizontal ; le produit reste conçu d'abord pour ordinateur.

Les builds signalent des commentaires d'annotation Zod ignorés et un gros chunk JS (>500Ko), sans échec. Studio environ1.50Mo JS/426Ko gzip ; lecteur environ1.35Mo/383Ko gzip. Une découpe de chargement plus fine sera utile avant production.

## Captures finales réelles

| Fichier | Contenu |
|---|---|
| `captures/qa-global.png` | Monde fourni, vue globale |
| `captures/qa-detail.png` | Bosquet/vallee, arbres effectivement rendus |
| `captures/qa-assets.png` |14 modèles, sol/caméra/lumière communs et noms réels |
| `captures/qa-rock.png` | Zone rocheuse du monde, cadrage photographique par caméra ; données inchangées |
| `captures/qa-edited.png` | Studio après trois outils et navigation |
| `captures/qa-independent-reader.png` | ZIP réel affiché dans le second viewer |
| `captures/qa-compact.png` | Contrôle de mise en page390×844 |

`render-fixed-detail.png`/`render-fixed-global.png` documentent la comparaison Kenney antérieure ; `assets-kaykit-candidates.png` montre les alternatives KayKit avant choix. Le casting final est `qa-assets.png`.

## Comparaison à reference/style_reference.png

Premiers défauts corrigés : amplitude24 trop aiguë→8 ; couleurs cyan Kenney→KayKit et correction sélective des verts ; cadrage derrière une montagne→bosquet cadré avec hauteur caméra protégée ; objets restés à l'origine→matrices appliquées aussi aux reconstructions/changements de données ; petits rochers→pose légèrement enfouie.

Trois écarts restants, concrets :

1. **Les conifères FREE sont plus simplifiés** et les troncs plus visibles que ceux de la référence. Les feuillus arrondis sont plus proches ; prochaine décision visuelle : retour auteur sur ce casting précis.
2. **Les côtes montrent la grille** à fort zoom, et les massifs sont moins détaillés/plus lissés que la référence. Le terrain conserve la géographie du vrai monde, avec une résolution modérée volontaire.
3. **La composition et les ombres restent plus sobres et parfois plus dures** que la miniature de référence. Les bosquets sont espacés/symboliques, sans tapis de props. La distribution peut se corriger au pinceau.

Aucun contenu EXTRA, plateau modulaire ou cerisier fictif n'est présenté comme disponible. Aucun mélange de packs dans le casting final. Pas de post-traitement photographique prétendu.

## Mesures et exemples

Le run CPU exact est archivé dans `PERFORMANCE.json` avec environnement, source SHA, temps et tailles. Le dernier exemple comporte321×149 sommets (47 829),94 720 triangles terrain,90 symboles (83 arbres et7 accents),18 entrées régionales et1 244 lieux.12 des14 modèles sont référencés par cette carte.

`examples/mundokai3.scene.zip` fait environ3.75Mo ; le projet autonome `examples/mundokai3.azd` environ40.6Mo. Régénération : `npm run example:project`. Le projet dérivé est ignoré par Git, mais existe localement. L'archive du bundle contient ses notices et ne demande pas la source.

Les temps CPU ne représentent pas le chargement navigateur complet. **Aucun FPS GPU matériel représentatif mesuré** : les tests utilisent Chromium SwiftShader logiciel et le viewer rend à la demande. Le compteur affiché indique appels de rendu/triangles, pas un FPS artificiel au repos.

## Revues, limites et prochain jalon

L'explorateur a vérifié schéma réel, sources/API et téléchargements/licences ; l'architecte a identifié puis fait corriger paramètres non appliqués persistés, buffers d'instances, reset de relief perdant des arbres, et résolution portrait. Le développeur a testé le moteur/exports ; le testeur a exécuté les premiers parcours navigateur ; le coordinateur a intégré les correctifs, le casting final et les vérifications de matrices/captures.

Les capitales ont un marqueur cliquable ; les autres lieux sont conservés et listés dans l'aide, sans afficher1 244 marqueurs sur la carte. Les tests de clic ID portent sur les régions ; la sélection de chaque POI n'est pas testée exhaustivement.

Pas de parsing `.map`, support vérifié sur le Full fourni plutôt que revendiqué universel. GLB autonome sans Draco/Meshopt/KTX2. L'hydrologie ne se recalcule pas après sculpture, seuls les tracés visuels suivent le terrain. Pas d'éditeur dans le bundle ni de modification du dépôt Multitude.

**Prochain jalon : avis artistique sur les captures et mesure sur le GPU cible**, puis intégration future via `MULTITUDE_INTEGRATION.md`. Les plateaux EXTRA ne sont pas nécessaires au fonctionnement FREE actuel. La production dans Multitude ne doit pas être déclarée validée sur ces seuls tests de POC.

## Actualisation M3

Les maisons/marqueurs 3D sont masqués par défaut (`settlementStyle:none`) ; les lieux sont conservés dans les données et dans l'aide. Le casting actif compte12 modèles, sans Tree_3. Les captures M3 globales/rapprochées, le gros plan des accents, les métriques et le scénario atelier/projet/UndoRedo/lecteur sont dans `art-comparisons/M3/`. Les métriques de cette passe sont des comptes de rendu, pas des FPS. La suite E2E historique complète n'a pas été relancée ; scénario ciblé et tests de replay/exports conservés.2 builds passent. Le profil compact garde les règles de pose/échelle dans les pinceaux et restaure ses placements après reset relief.

Résultat final M3 : **52 tests /13 fichiers passent** avec2 workers, typecheck et2 builds passent. `M3/workshop-checks.json` et `M3/checks.json` sans erreur. Le test de contexte compact ajoute reset relief et cohérence d’échelle arbres/buissons/herbes.

## Actualisation M4 — Continent

59 tests /15 fichiers passent (2 workers), dont validation des modèles CC0, types de zones, biomes endémiques, géographie immuable, limites3/8/12 et véritables IDs, round-trip SceneBundle, overrides, protection des bâtiments et reset relief, shaders natifs/pourpres et bascule des matériaux. Typecheck et builds du studio/lecteur passent.

`art-comparisons/M4/workshop-checks.json` :14 réglages auteur exacts, atelier live, projet save/reload, trait sol et Undo/Redo des buffers, export puis lecteur indépendant sans source/parser/générateur/éditeur, navigation, noms/surbrillances hover et sélection persistante, compte3/8/12. `M4/checks.json` : comparaison à source/seed/caméras égales, hauteurs/terre/biomes source/masques/eau/tracés/régions/lieux inchangés, seuls couleurs et placements artistiques modifiés ; vues par biome et interactions à la recette par défaut.

Limites : identité dominante par État, pas de simulation climatique/hydrologique ; symboles forestiers et lieux cartographiques, pas des arbres/bâtiments à une échelle physique réelle. SourceMundokaï3 a17 États terrestres (entrée neutre0 sans terrain) et1244 lieux ; seuls23 lieux symboliques sont affichés. Pas de packs Craftpix dans l'archive ni de faux volcan. Les sources/règles de licences sont documentées. La suite E2E historique complète n'est pas relancée ; le scénario ciblé vérifie les flux touchés. Les mesures SwiftShader sont des comptes de rendu et pas des FPS matériels.

## Actualisation M5 — Paysages du continent ouest

64 tests /16 fichiers passent (2 workers), typecheck et2 builds production passent. Cinq nouveaux scénarios couvrent le masque80% hors montagnes, absence de forêt sur crêtes/pentes de Yultoch, retrait de neige/modèles enneigés à l'est d'Ulagon, vrais lieux3/8/12 sur la principale feature ouest, calibration et géographie immuables, budget, export/import des masques/rapports/caméra, déterminisme et reset relief. La génération sans profil M5 est exactement comparée au M4 conservé.

`art-comparisons/M5/checks.json` :5 paires de captures avec mêmes source/seed/caméras/recette, couches canoniques identiques, aucun défaut JS/GLSL ;3 416 239 triangles/40 appels/18 textures (avant3 416 249/38/18). Le budget nature3,2M n'augmente pas.33 modèles actifs dont2 dérivés Quaternius CC0 de canopée à420/418 triangles,32 modèles effectivement exportés.

`M5/workshop-checks.json` :14 réglages auteur exacts, contrôles live, projet sauvegardé/rechargé identique, trait sol et Undo/Redo exacts, export avec masques/rapports/focus conservés, lecteur indépendant sans requête source/parser/générateur/éditeur, navigation, cadrages initial/ouest/monde, survol Ulagon et sélection persistante de Yultoch avec résumé « Amazonie dense », compte3/8/12. Aucun défaut navigateur/GLSL. Le premier passage a rencontré un timeout de5s sur l'initialisation froide de la caméra du lecteur sous SwiftShader ; contrôle isolé conforme et scénario complet passé avec attente bornée30s, sans modification de la caméra pour contourner le test.

936/1170 échantillons non montagneux de Yultoch deviennent jungle ;1095 protégés.1350/3309 échantillons d'Ulagon passent au paysage boréal oriental. Proportions raster artistiques, pas mesures d'aire géodésique. Les anciennes interprétations restent optionnelles/reproductibles. Suite E2E historique complète non relancée ; scénario ciblé couvre les flux modifiés. FPS matériel non mesurés. Les rivières symboliques, silhouettes et transitions ne sont pas déclarées fidèles à l'inspiration finale.

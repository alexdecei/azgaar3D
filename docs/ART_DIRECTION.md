# Direction artistique — référence contraignante

**Image cible principale :** `reference/style_target_review.png`, fournie par l’auteur dans le chat. `reference/style_reference.png` devient historique. Brief de refonte conservé dans `docs/ART_REBUILD_BRIEF.md`, sous gouvernance `ART_REVIEW_PROTOCOL.md`. Le beige du nord de l’image cible est une erreur explicitement signalée : le nord doit être enneigé.

## Décision KayKit du 13 novembre 2026

Les consignes `nouvelles_instructions/PROMPT_CODEX_KAYKIT_FOREST.md` rendent **KayKit Forest Nature Pack la bibliothèque principale**. L'édition FREE 1.0 a été réellement téléchargée et inspectée : 105 glTF. Sélection actuelle : 14 modèles, 3 conifères, 4 feuillus arrondis/étalés, 2 buissons, 2 herbes et 3 roches. Aucun contenu EXTRA/SOURCE, aucun terrain modulaire annoncé comme disponible. Inventaire, fichiers et pivots mesurés : `docs/ASSET_SOURCES.md` et `src/assets/kaykit-catalog.json`.

La galerie in-engine affiche les noms de fichiers réels sur un sol commun, avec la lumière du diorama. Les variantes cubiques de feuillus et la roche Rock_2_A sont écartées. Les GLB incorporent leur atlas original ; aucune teinte globale n'est appliquée aux troncs ou aux roches. Un réglage de saturation/luminosité cible uniquement les couleurs dominantes vertes du feuillage ; ce masque colorimétrique est une heuristique documentée, pas une classification botanique. Les modèles importés conservent leurs couleurs/textures, avec la finition mate commune au viewer.

La référence reste prioritaire pour la composition. Les silhouettes de conifères FREE sont simplifiées et les côtes dépendent de la résolution choisie ; les captures ne constituent pas une validation esthétique de l'auteur.

## Analyse du rendu recherché
- **Maquette à relief réel**, vue en plongée légèrement perspective. Le zoom doit révéler la profondeur des arbres et montagnes, jamais des cartes plates posées verticalement.
- **Sols :** collines tendres arrondies, multiples nuances proches de vert prairie/sauge, zones sableuses limitées, surface mate ; pas de mosaïque multicolore.
- **Montagnes :** massifs anguleux avec crêtes/facettes lisibles et vraie couverture neigeuse. Le nord est froid et enneigé, jamais interprété comme désertique. Morphologie finale à choisir lors de G1 ; pas de cônes génériques.
- **Forêts :** masses végétales compactes et contiguës ; arbres KayKit plus petits que le premier rendu, pouvant se toucher. Silhouettes cohérentes par famille ; pas de simulation réaliste exhaustive. La vieille prescription de gros arbres isolés est remplacée par ces derniers retours.
- **Eau :** bleu naturel avec légères variations, reflets subtils et contours travaillés ; rivières sinueuses. Traitement précis à comparer en G4, sans photoréalisme ni néons.
- **Lumière :** ambiance diurne naturelle, ombres douces discrètes, couleurs légèrement désaturées ; ni HDRI studio brillant ni contraste excessif.
- **Détails :** routes terre discrètes, quelques roches/clairières pour l'échelle ; aucun effet de particules obligatoire, aucun texte pseudo-aléatoire baked dans les textures.
- **Matériaux :** finition polie mais simple, avec volumes plutôt arrondis et facettes limitées. Low-poly n'implique pas « tous les objets faits de pyramides ».

## Checklist négative (anti-dérive)
Rejeter un rendu qui ressemble à :
- une carte plate déformée avec juste du displacement ;
- une scène Minecraft/voxel ;
- un jeu mobile sursaturé ;
- une forêt de milliers de sapins très fins ;
- un terrain de prismes aux facettes multicolores ;
- une maquette photoréaliste avec textures PBR brillantes ;
- une image iso figée sans vraie profondeur ni navigation.

## Bibliothèque d'assets : règles de sélection
Candidates à **inspecter visuellement avant usage**, pas choix validés :
1. Quaternius — Stylized Nature MegaKit : https://quaternius.com/packs/stylizednaturemegakit.html
2. Quaternius — Ultimate Stylized Nature : https://quaternius.com/packs/ultimatestylizednature.html
3. KayKit — Forest Nature Pack FREE : https://kaylousberg.itch.io/kaykit-forest
4. Kenney — Nature Kit : https://kenney.nl/assets/nature-kit

Créer une planche/galerie de prévisualisation en conditions réelles : même caméra, même éclairage, même sol, même échelle. Comparer conifères/feuillus/rochers et sélectionner le **plus petit assortiment cohérent**, pas tout le pack. Réduire les variantes à 2–3 silhouettes principales de conifères, 2–3 feuillus et quelques rochers.

Vérifier les licences et notices au téléchargement. Ne pas utiliser un modèle payant non obtenu. Ne pas laisser une seule mauvaise famille d'assets définir la direction du projet.

### Cerisiers et familles supplémentaires
Ce sont des exemples de corrections artistiques, pas des modèles garantis par les packs. Les packs proposés peuvent ne pas fournir un cerisier stylisé satisfaisant. L'éditeur doit supporter **import GLB** / ajout dans la palette avec aperçu, normalisation échelle/pivot et licence renseignée. Pas de faux « cerisier » fait en recolorant arbitrairement un sapin comme solution finale.

## Évaluation esthétique réellement exigée
À chaque jalon où le rendu change :
- capture **vue globale du monde** ;
- capture **vue rapprochée d'un bosquet, d'une vallée, d'une montagne** ;
- capture de comparaison de référence sur la même planche si possible ;
- noter trois différences concrètes et une correction prioritaire.

Ne pas annoncer que la fidélité est « validée » automatiquement. L'utilisateur tranche. En attendant, Codex peut continuer les tâches techniques indépendantes et réversibles.

## Gouvernance active — dernière demande auteur

Les consignes du protocole `ART_REVIEW_PROTOCOL.md` priment sur les passages historiques contradictoires. Codex propose des captures réelles A/B, l’auteur choisit ; aucun rendu antérieur n’a été validé comme direction finale. Suivi : `ART_DECISIONS.md`. Le build reprend le POC existant selon le brief de refonte fourni et archivé dans `ART_REBUILD_BRIEF.md`. Premier arbitrage G1 : morphologie des massifs, neige présente dans les deux variantes. G2 forêts, G3 palette/neige, G4 eau/lumière, G5 cohérence finale suivront sans anticiper leurs choix.

## G1 — Choix auteur enregistré

L’auteur retient les **crêtes fines (A)** et valide la version **nettement abaissée** après capture (« c’est ok »). Calibrage adopté : relief au-dessus du pied réduit de55%, pics environ44% plus bas ; voir `ART_DECISIONS.md` et `art-comparisons/G1/a-lowered/`. B n’est plus une option à arbitrer. Cela ne valide pas G2–G5.

## G2 — Forêts B retenues

L’auteur choisit **B — Masses continues** dans la question Codex intégrée. Conserver les petits arbres KayKit proches, échelle nominale .32, espacement .30 monde, masque forestier continu et clairières autour des lieux et tracés. Ce style s’applique aux nouvelles générations et aux traits de végétation ; les paramètres historiques des projets restent explicites et inchangés. La neige/palette sera traitée dans G3.

## G3 — Palette B et neige climatique retenues

L’auteur choisit **B — Olive et roche chaude**, avec la neige climatique commune aux captures. Palette intégrée sous `materialStyle:'olive-climate'` pour les nouveaux projets. Températures source par `pack.g → grid.i`, interpolation terre/eau séparée, neige froide et caps d’altitude découpés ; pas de bande nord rectiligne dans ce style. Sans climat disponible, fallback explicite vers neige du biome11 et altitude. Les projets sans ce paramètre conservent leur ancienne palette. G4 eau/lumière et G5 ensemble restent à valider.

## G4 — Eau B retenue

L’auteur choisit **B — Eau bleue légèrement satinée**, à lumière naturelle identique. `waterStyle:'satin'` devient le défaut des nouveaux projets : profondeur visuelle suggérée, variations douces et rugosité .38. Couleurs océaniques et matériaux lac/rivière sont exportés, sans animation ni hydrologie ajoutée. Les anciens projets sans ce paramètre gardent leur eau historique. G5 reste la revue finale de l’ensemble et des implantations symboliques.

## Après G5 — Accélération vers les matériaux

Retour prioritaire : « premier effort mais toujours très moche », « un tout petit pas » ; acceptation pour continuer à améliorer, **pas une validation esthétique du résultat**. L’auteur demande de vrais outils de textures/shading et la suppression des grilles sur l’eau et le sol. Les choix G1–G4 constituent une base réversible, pas une identité figée. Regrouper une passe visible de matériaux et outils, sans interrompre chaque réglage par un vote.

M1 : atelier de matériaux en direct, texture procédurale herbe/roche/neige et projection triplanaire sur les versants, grain/relief/matité/adoucissement réglables, eau ombrée en continu sur un plan simple, environnement de réflexion local, variations du feuillage préservant atlas/troncs. Réglages versionnés et sauvegardés dans projet/SceneBundle ; anciens fichiers sans recette inchangés. Cette première recette ne remplace pas un travail ultérieur d’assets et de littoral.

## Troisième passe — Atlas émeraude (M2)

Demande auteur : le POC fonctionne, mais manque de finition et d'identité ; tout paraît trop mat. Rechercher des références de game art puis agir, sans succession de micro-validations. Direction de travail réversible : **prairies olive lumineuses, canopées vert profond, calcaire clair, ombres ardoise, soleil chaud et mer pétrole satinée**. Les crêtes fines abaissées, le nord enneigé et les IDs canoniques restent acquis. Ce profil est une proposition implémentée, pas une esthétique déclarée validée.

M2 dépasse les curseurs de M1 : silhouette littorale reconstruite depuis les polygones source, plages fines et transition lagon/mer, facettes contrôlées, contact sous les bosquets, gradient de canopée et bois atténué, lumière chaude/fill froid, reflets sélectifs. Les placements décoratifs et rubans sont projetés sur cette surface affichée ; les bouts de rubans hors terre sont masqués. Le profil `storybook-v1` est sélectionnable via **Atlas émeraude** et devient le défaut des nouveaux projets. Les anciens projets gardent leur recette jusqu'au choix du preset.

Principes étudiés et transposés, sans emprunter de textures/modèles : [Valve, Illustrative Rendering in TF2](https://cdn.steamstatic.com/apps/valve/2007/NPAR07_IllustrativeRenderingInTeamFortress2.pdf) : palette maîtrisée, volumes lisibles, lumière chaude/ombre froide et reflets larges ; [Riot, Better Living Through Materials](https://www.riotgames.com/en/news/better-living-through-materials) : recettes cohérentes et masque de matière au service de la lecture ; [Kelvin van Hoorn, A Watery Respite](https://kelvinvanhoorn.wordpress.com/2021/08/26/a-watery-respite-breakdown/) : séparation couleur de l'eau, rivage et perturbation des normales. Recherche ciblée, pas formation vidéo complète suivie. Références et reproduction : `art-comparisons/M2/README.md`.

Écarts encore visibles avec la cible : les arbres KayKit gardent leurs troncs et couronnes séparées ; les crêtes issues du champ d'altitude restent plus régulières que les masses rocheuses de la référence ; les lieux sont des glyphes procéduraux. Prochain travail artistique prioritaire : travailler les silhouettes et les regroupements, plutôt qu'ajouter du bruit de texture.

Sous le profil M2 seulement, la silhouette affichée des arbres est abaissée à82% et élargie à125% autour du pivot bas ; les transformations baked restent intactes. Le contact et une teinte de sous-bois relient les couronnes en masses plus lisibles.

## M3 — Réglage auteur et petits bosquets

Dernier retour : « on se rapproche », direction plus agréable, mais la cible reste devant. Les réglages auteur sont repris **exactement** dans `STORYBOOK_SURFACE` : texture .73, échelle1.05, bump .11, smoothness .12, rugosité sol .71 ; eau #19789f (RGB25/120/159), vaguelettes .64, échelle1.55, rugosité .30 ; exposition1.04, soleil2.35, feuillage .38, contact .80, rugosité assets .72.

Le casting actuel exclut **les deux Tree_3**, sans choisir de nouveaux modèles. Les maisons/glyphes sont masqués (`settlementStyle:'none'`), les1244 lieux source restent conservés. Les fichiers et le catalogue historiques restent disponibles pour les anciens projets autonomes.

Nouveau profil de génération `forestStyle:'compact'` : échelle .25 contre .32, pas .25 contre .30, même emprise forestière et mêmes contraintes. Pondérer les variantes de conifères en faveur des modèles plus légers compense une partie du coût des arbres supplémentaires. Les anciens projets `continuous` gardent leur algorithme exact. Sur Mundokaï3 :6488 arbres contre4526,108 buissons,158 herbes et62 roches. Les petits accents étaient presque absents (7), à cause d'un échantillonnage rare et d'exclusions de .8 autour de nombreux lieux. Répartition et tailles corrigées, végétation basse exclue des surfaces climatiques enneigées.

Marge artistique au-delà de cette liste : **1)** composer davantage les versants, arêtes secondaires et pieds rocheux sans rehausser les crêtes approuvées ; **2)** rapprocher la lecture des forêts de rubans de canopée compacts, puis remplacer leurs silhouettes avec les assets de l'auteur ; **3)** affiner les transitions prairie/roche/neige/rivage et la lecture des rivières. M3 traite en premier le regroupement et l'échelle ; le vrai travail de composition des massifs reste à faire. Les réglages de matériaux fixés par l'auteur servent désormais de base, pas de cible à remplacer à chaque passe.

## M4 — Richesse continentale et zones naturelles

L'auteur demande moins de changement au shading/style et davantage de richesse géographique : chaque État est une zone endémique, avec sol et modèles distinctifs ; survol/nom léger et sélection/nom plus clairs. `reference/biome_inspiration.png` sert de référence de répartition/échelle seulement. Garder exactement la recette M3 (y compris eau RGB25/120/159), la géographie et les crêtes approuvées.

Nouveau profil `biomeStyle:'state-zones-v1'` : glace/toundra, taïga, forêt tempérée, jungle, savane, désert/oasis, canyon, marais, forêt pourpre et terres dévastées. Les statistiques de température, aridité, altitude, couverture forestière et marécageuse Azgaar servent à répartir des identités dominantes par État. Sur les continents d'au moins10 États, des zones repères garantissent une diversité lisible ; les milieux fantasy (pourpre/dévasté) sont des interprétations artistiques, pas des affirmations de climat source. Une étroite transition de couleur et la neige climatique/altitude locale évitent l'aplat politique pur. Les tableaux `terrain.biomes` source restent intacts.

Le peuplement utilise uniquement les modèles autorisés pour le biome de l'État et un budget global de3,2M triangles de nature. Les variantes natures ordinaires sont simplifiées et regroupées en instances ; le nombre d'arbres n'est pas simulé à l'échelle réelle. Le nouveau casting CC0 et les options non distribuables sont documentés dans `ASSET_BIOMES.md`.

Réintroduction limitée de lieux symboliques demandés :3 châteaux,8 stands de tir à l'arc,12 petites maisons, tous rouges et issus du vrai pack KayKit Medieval FREE. Sélection parmi les vrais burgs, capitales réelles uniquement pour les châteaux ; espacement cartographique et hiérarchie source conservée. Aucun faux lieu ni remplacement des1244 lieux source par23 lieux inventés.

Le survol dessine une couche transparente et un contour sur les polygones source exacts ; clic persistant plus marqué. Les noms s'affichent près du pointeur puis dans une carte de sélection avec le biome. Aucun coup de pinceau ni teinte de sélection n'est baked. L'échelle horizontale provient de la source quand disponible : Mundokaï3 a2560px ×4km/px, soit une carte de10240km de large. Les props et le relief restent des symboles artistiques, pas des mesures physiques de bâtiments ou d'altitude.

## M5 — Contrastes régionaux du continent ouest

Demande directe de l'auteur : poursuivre les paysages, jungle amazonienne dense sur80% de la savane de Yultoch hors montagnes, plus de glace sur le côté est d'Ulagon, lieux et attention sur le continent ouest. **Aucun changement à la recette de rendu M3**, au relief ou à la géographie source.

`landscapeStyle:western-continent-v1` ajoute des masques visuels locaux. À Yultoch, altitude artistique≥1.4 ou pente>.75 protège les massifs ; le reste est classé par bruit cohérent déterministe, puis80% de cette surface admissible devient jungle (936/1170 échantillons,1095 protégés). Le sol forestier et la maille .18 contre .25 relient les canopées en nappes. Deux variantes Quaternius simplifiées à420/418 triangles favorisent la densité sans dépasser3,2M triangles de nature. Les20% restants gardent des clairières/savanes. Cette proportion décrit le masque de surface, pas le nombre d'arbres ni80% des montagnes incluses.

À Ulagon, l'est devient boréal sans neige héritée ni modèles enneigés. Le seuil longitudinal est le quantile60% de la surface occidentale de l'État, pour éviter que ses possessions lointaines n'empêchent le retrait sur le continent principal. Sur la source actuelle,40,8% de la surface terrestre de cet État devient boréale, l'ouest reste glaciaire. La transition de couleur est adoucie ; les frontières politiques ne bougent pas.

`settlementFocus:west` sélectionne3 capitales,8 villes et12 villages sur la vraie principale masse terrestre occidentale, à leurs coordonnées source. Le cadrage initial et le bouton « Continent ouest » privilégient ce continent ; « Vue globale » reste disponible. Les autres lieux restent dans les données. Le focus redistribue le budget de nature vers la jungle et l'ouest, sans prétendre à une simulation forestière à l'échelle réelle.

Preuves et limites : `art-comparisons/M5/`. Les cours d'eau restent des rubans symboliques et les montagnes des volumes issus du champ existant ; leur intégration ainsi que les transitions entre États gardent une marge de progrès face à l'image d'inspiration.

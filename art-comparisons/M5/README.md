# M5 — Continent ouest, Amazonie de Yultoch et retrait glaciaire d'Ulagon

Demande auteur : enrichir les paysages à recette de rendu constante,80% de savane remplacée par une Amazonie dense hors montagnes, est d'Ulagon sans glace, lieux surtout à l'ouest. Aucun nouveau checkpoint artistique demandé : ce sont les orientations explicites de l'auteur.

## Résultat mesuré

- Yultoch :936/1170 échantillons non montagneux convertis, soit80% ;1095 autres échantillons protégés par altitude≥1.4 ou pente>.75. Sol plus forestier, canopées jointives et touches de palmiers/plantes.2157 arbres dans cet État, dont1874 canopées optimisées. Les20% restants gardent la savane ; aucune nouvelle altitude créée.
- Ulagon :1350/3309 échantillons passent de glace à paysage boréal à l'est (40,8%). Seuil u=.284375, calculé sur le corps occidental de l'État pour éviter le biais des possessions lointaines. Pas de neige climatique héritée ni d'assets `snow-*` à l'est ;1959 échantillons restent glaciaires à l'ouest.
- Lieux :3 châteaux,8 stands d'archerie,12 petites maisons rouges, tous attachés à de vrais burgs sur la principale masse terrestre occidentale. Les1244 lieux et leurs coordonnées/IDs sont conservés ; seule la sélection visible change.
- Cadrage ouest initial, bouton Continent ouest et retour à la vue globale dans le studio et le lecteur.
- Recette M3 exacte : aucune valeur de matériau, d'eau, de lumière ou de feuillage changée. Source, biomes Azgaar, relief, côtes, frontières, tracés et lieux identiques au M4.

5474 props,33 modèles enregistrés/32 utiles exportés, ZIP d'environ6Mo. Deux variantes de canopée dérivées des modèles Quaternius CC0 existants,420/418 triangles. Budget nature toujours3,2M triangles. Mesure lecteur SwiftShader :3 416 239 triangles/40 appels/18 textures contre3 416 249/38/18 avant. Ce sont des comptes de rendu, pas des FPS matériels.

## Reproduire

Studio http://127.0.0.1:5173, lecteur http://127.0.0.1:5175. `npm run example:project`, `npm run prepare:demo`.

- `npx tsx art-comparisons/M5/capture.ts` :5 vues avant/après au même cadrage, recette auteur intacte, géographie comparée exactement et erreurs JS/GLSL relevées. Avant = ZIP M4 conservé dans `before.scene.zip`.
- `npx tsx art-comparisons/M5/check-workshop.ts` :contrôles auteur exacts, atelier live, projet sauvegardé/rechargé, trait sol, Undo/Redo exacts, export et lecteur indépendant, focus ouest/monde, survol/sélection de Yultoch/Ulagon, noms et23 lieux.
- `npm test -- --maxWorkers=2` :64 tests, dont5 nouveaux scénarios de surface80%, exclusion montagnes, retrait glaciaire, vrais lieux occidentaux, déterminisme, compatibilité exacte M4, budget et round-trip des masques/rapports/caméra.
- `npm run build` et `npm run build:reader` :validation production studio et lecteur.

Les `after-*` montrent les réglages auteur. Les `workshop-*` servent au test des curseurs, donc montrent volontairement une matité/détail modifiés. Les fichiers `checks.json` et `workshop-checks.json` consignent les résultats techniques. Les règles M5 sont enregistrées dans le projet et le SceneBundle ; les anciens projets sans `western-continent-v1` restent reproductibles.

## Limites et prochain pas

Le masque couvre80% du domaine admissible au sol, pas80% des arbres ni80% des montagnes incluses. Les forêts sont des symboles cartographiques ; les arbres, bâtiments et hauteurs n'ont pas une échelle physique réelle. Les rivières restent des rubans et les reliefs ceux du champ existant. Les transitions régionales et l'intégration des cours d'eau sont les prochaines améliorations visuelles pertinentes pour rapprocher davantage le rendu de l'inspiration. Aucun volcan ni pack optionnel Craftpix ajouté. Suite E2E historique complète non relancée ; scénario navigateur ciblé exécuté à la place. Performance GPU cible non mesurée ; appréciation artistique ouverte.

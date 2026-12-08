# M1 — Atelier matériaux et shading

Passe autorisée après le retour G5 : base technique seulement, rendu jugé insuffisant, priorité textures/shading et outils. Aucune validation esthétique finale revendiquée.

Le bouton **Matériaux et lumière** ouvre l’atelier : trois presets, grain/échelle/relief du sol, adoucissement des normales, matité, teinte/vaguelettes/matité de l’eau, exposition/soleil et nuances du feuillage. Aperçu immédiat sans régénérer la géographie. Sur un ancien projet, activer la recette avec **Illustré** ; le toggle permet de revenir au rendu sans cette couche. Les réglages sont enregistrés dans .azd et SceneBundle.

Implémentation : textures RGBA procédurales périodiques et irrégulières, mélange herbe/roche/neige, projection triplanaire roche, variation de roughness et normal shading. Eau sur plan à4 sommets, profondeur visuelle filtrée, bruit de gradient et micro-normales continus ; lacs partagent le matériau, rivières reprennent la teinte. Environnement de réflexion PMREM créé localement, sans HDRI externe. Feuillage nuancé par instance/hauteur avec masque vert, atlas/troncs préservés.

Reproduction (studio5173, lecteur5175) :

- `npm run example:project` pour mettre à jour les exemples.
- `npx tsx art-comparisons/M1/capture.ts` : anciens/nouveaux matériaux aux mêmes source/seed/caméras, contrôles des données inchangées et erreurs GLSL.
- `npx tsx art-comparisons/M1/check-workshop.ts` : contrôle live, sauvegarde/reload, trait sol et Undo/Redo, export puis lecteur indépendant et navigation.

Preuves : `checks.json`, `workshop-checks.json`, captures `{before,after}-{global,detail,mountain,settlement}.png`, atelier et lecteur. Les données terrain/props/régions/lieux/tracés sont identiques avant/après ; seuls matériaux et éclairage changent. Pas de FPS matériel mesuré ; essais SwiftShader. La suite complète E2E de6min n’a pas été relancée : le scénario ciblé vérifie les flux réellement changés et les shaders, en complément des tests unitaires et des deux builds.

Limites : grain procédural et recettes de shader, import de textures PBR externes/éditeur de graphes non inclus ; géométrie du littoral et silhouettes GLB inchangées. Cette passe livre les outils et un traitement de surface, pas une fidélité finale à la référence.

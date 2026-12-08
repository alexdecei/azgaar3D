# M2 — Atlas émeraude

Troisième passe demandée : améliorer effectivement le rendu et lui donner une identité après M1, sans faire voter chaque réglage. Les captures sont de la vraie 3D navigable, pas des illustrations générées. Le choix artistique final reste à l'auteur.

**Direction :** prairies olive, bosquets vert profond, calcaire, ombres ardoise, soleil chaud et mer pétrole. Profil réversible **Matériaux et lumière → Atlas émeraude**. Anciens projets : choisir le preset pour adopter M2 ; les fichiers sans `artStyle` gardent leur ancien rendu.

## Changements et limites

- Contour terrestre exact issu des polygones Azgaar, bord de mer/lacs réconcilié ; hauteur intérieure toujours échantillonnée du terrain baked. Les petits objets suivent ce nouveau mesh, sans déplacer leurs positions canoniques.
- Masque local de distance au rivage et de contact sous les bosquets. Lagon, écume fine irrégulière, vagues de normales et reflets physiques sans grille. Aucune profondeur/hydrologie physique.
- Prairie à variations larges, roches plus froides, neige climatique conservée, facettes contrôlées. Gradients du feuillage et troncs atténués, roughness des assets réglable.
- Palette/lumière/environnement cohérents, shaders locaux. Pas de post-traitement GTAO, textures achetées ni nouvelle dépendance. GLB KayKit FREE et licences existantes inchangés.

Écarts avec `reference/style_target_review.png` : couronnes et troncs encore trop individuels ; massifs plus réguliers et moins composés que la référence ; villages encore procéduraux. Cette passe ne constitue pas une fidélité finale. Prochaine priorité : silhouette/agrégation des bosquets et volumes rocheux, pas davantage de grain.

## Recherche ciblée

Sources primaires consultées :

- [Valve — Illustrative Rendering in TF2](https://cdn.steamstatic.com/apps/valve/2007/NPAR07_IllustrativeRenderingInTeamFortress2.pdf) : masses lisibles, palette et éclairage chaud/froid, reflets contrôlés.
- [Riot — Better Living Through Materials](https://www.riotgames.com/en/news/better-living-through-materials) : recettes et masques de matière pour une lecture cohérente.
- [Kelvin van Hoorn — A Watery Respite](https://kelvinvanhoorn.wordpress.com/2021/08/26/a-watery-respite-breakdown/) : dissocier couleur, rivage et micro-normales de l'eau.
- [Three.js — MeshPhysicalMaterial](https://threejs.org/docs/pages/MeshPhysicalMaterial.html) : clearcoat/roughness/IOR et environnement de réflexion.

Recherche par un explorateur en lecture seule et revue des vrais rendus ; pas de cours complet regardé ni d'assets tiers repris depuis ces articles.

## Reproduction

Studio :5173, lecteur indépendant :5175. `npm run example:project`, puis `npm run prepare:demo`.

`npx tsx art-comparisons/M2/capture.ts` produit les 4 vues avant/après à source/seed/caméra identiques et compare exactement les tableaux terrain/props/regions/locations/lines. L'avant utilise M1 ; le mesh d'affichage, les matériaux et la lumière changent, pas les données sauvegardées. `checks.json` contrôle aussi les erreurs JS/GLSL.

`npx tsx art-comparisons/M2/check-workshop.ts` vérifie les réglages live, profil sauvegardé/rechargé, un trait sol, Undo/Redo exact, export SceneBundle puis navigation dans le lecteur indépendant sans import source/parser/génération/éditeur. Captures atelier/retouche/lecteur et `workshop-checks.json`.

QA sur Chromium/SwiftShader ; pas de mesure FPS matériel. La suite E2E historique complète n'est pas relancée à cette passe : scénario navigateur ciblé sur les flux modifiés et suite unitaire complète.

Sous le profil M2 seulement, la silhouette affichée des arbres est abaissée à82% et élargie à125% autour du pivot bas ; les transformations baked restent intactes. Le contact et une teinte de sous-bois relient les couronnes en masses plus lisibles.

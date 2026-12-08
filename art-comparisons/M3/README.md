# M3 — Réglages auteur et petits bosquets

Retour auteur : direction M2 plus agréable, régler précisément les matériaux, retirer Tree_3 et maisons, réduire les arbres/densifier les bosquets, vérifier herbes/buissons/rochers. La question de marge artistique porte aussi sur la distance restante à l'image cible ; les massifs, la canopée et les transitions restent les prochains axes. Aucun nouveau modèle externe choisi : attendre les assets auteur.

Recette exacte dans `src/model.ts` / `STORYBOOK_SURFACE`. RGB25/120/159 correspond à #19789f. Atlas émeraude utilise ces valeurs ; les nouveaux projets les prennent par défaut. Les anciens fichiers gardent leur recette et leur casting explicites.

Profil `compact` : arbres .25 (ancien .32), espacement .25 (ancien .30). Même masque forestier, côtes, relief, lieux et tracés. Variantes conifères pondérées pour limiter le coût : leurs meshes font404/522/982 triangles. Tree_3_A/B font978/988 triangles et quittent le casting actuel. Les fichiers historiques restent conservés pour les imports autonomes.

Mundokaï3 :6488 arbres (4500 conifères,1988 feuillus),108 buissons,158 herbes,62 roches. Avant :4526 arbres et seulement7 accents. La végétation basse suit la palette climatique : pas de touffes vertes sur les caps enneigés. Les maisons sont masquées,1244 lieux conservés.

## Reproduire

Studio5173, lecteur5175. `npm run example:project`, `npm run prepare:demo`.

- `npx tsx art-comparisons/M3/capture.ts` : 4 cadrages identiques avant/après, identité des tableaux terrain/régions/lieux/tracés, métriques et erreurs JS/GLSL. Les placements décoratifs changent volontairement. `before.scene.zip` est l'exemple M2 conservé avant les changements.
- `npx tsx art-comparisons/M3/check-workshop.ts` : absence maisons/Tree_3 et présence des groupes d'accents ; réglages live ; sauvegarde/reload projet ; trait sol, Undo/Redo ; export ZIP puis lecteur indépendant et navigation ; gros plan réel des accents.

Les deux vues doivent rester navigables et les données source inchangées. Mesures sous SwiftShader : pas de FPS matériel revendiqués. Comparer triangles/appels/textures dans `checks.json`, pas seulement le nombre d'arbres. Les nouveaux petits éléments emploient des instances groupées par modèle.

Limites : modèles KayKit encore temporaires, silhouette et composition des massifs pas refondues à cette passe. Le pinceau de sol est couvert par le scénario ciblé ; la suite E2E historique complète n'est pas relancée. Les presets historiques ont des tests explicites avec leur ancien casting, pour ne pas confondre évolution des défauts et régression de replay.

## Preuves et coût

`checks.json` final : 3 164 127 →3 622 735 triangles (~+14,5%),18 appels de dessin dans les deux cas,19→21 textures. Arbres4526→6488 (~+43%). Mesures du renderer logiciel, sans garantie FPS.5 vues sont maintenant capturées, dont un gros plan d'accents avec la vraie recette auteur ; les vues de l'atelier servent seulement à tester les curseurs modifiés.

Contrôles : deux builds et typecheck ; suite unitaire avec `npm test -- --maxWorkers=2` (limiter la concurrence sur ce portable lorsque les navigateurs de QA tournent). Une exécution simultanée builds/captures/tests a dépassé le délai d'un hook de parsing ; la suite est relancée seule avec deux workers. Le rechargement navigateur utilise un délai adapté à l'import complet de40Mo, sans relâcher la comparaison exacte des buffers.

Le contexte compact s'applique aussi aux pinceaux : arbres .25, buissons .35, herbes .9 ; garde les mêmes exclusions au relief/reset. Tests de génération reproductible, invariants canoniques, accents hors neige et reset/échelle des trois familles.

Résultat final :52 tests passent /13 fichiers, typecheck et2 builds passent ; captures et scénarios ciblés passent sans erreur JS/GLSL.

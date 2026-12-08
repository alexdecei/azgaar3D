# Préparation G3 — Matériaux et neige

L’auteur a choisi B — olive et roche chaude — dans la question Codex. G3 est intégré sous materialStyle:'olive-climate' ; ces fichiers restent les témoins de la comparaison. G4 est maintenant la décision interactive active.

`npx tsx art-comparisons/G3/prepare-climate.ts` extrait les températures réelles via les IDs `pack.g → grid.i`, sans modifier le JSON ni le terrain. Le SHA est vérifié contre le bundle G1 accepté. `climate-report.json` décrit les champs effectivement vérifiés ; `climate-grid.json` contient les échantillons et un masque de couverture candidat.

Source vérifiée : 50 008 températures entre -38 et 29 ; 17 623 échantillons terrestres du heightfield connus, zéro manquant. L’interpolation reste dans la partition terre/eau. Le seuil 2 à -6 est une proposition de neige, pas une constante approuvée par l’auteur. Les températures source contiennent déjà l’effet du relief d’Azgaar ; ne pas appliquer une seconde correction altitudinale à la température.

`materials.ts` prépare deux palettes (sauge froide / olive chaude), à neige et géométrie communes. La neige d’altitude complète la neige climatique ; les ruptures des caps et les versants rocheux sont proposés à la prochaine revue réelle. Le masque nord rectiligne actuel ne doit pas survivre à l’intégration de G3. Les presets restent isolés jusqu’à leurs captures et au choix explicite de l’auteur.

Captures réelles disponibles dans `comparison.html` et `{a,b}-{detail,global,mountain}.png`. Reproduction : lecteur sur 5175, puis `npx tsx art-comparisons/G3/capture.ts` (ou définir READER_URL pour un autre port). Géométrie, props et régions restent identiques ; le script vérifie invariants, RGB bornés et round-trip ZIP. `metrics.json` : mêmes 18 appels et 3 115 432 triangles dans les vues rapprochées. Recommandation B pour la palette plus chaleureuse ; question Codex envoyée. Eau et implantations sont provisoires.

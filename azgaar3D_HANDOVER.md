# Passation opérationnelle — Azgaar Diorama

Mise à jour : 8 décembre 2026. Destinée à un agent sans accès à la conversation. Lire aussi `AGENTS.md`, dont les règles s'appliquent au dépôt. Les demandes utilisateur les plus récentes priment sur les documents historiques.

## But et état de livraison

POC local React/Vite/TypeScript strict et Three.js/R3F : importer un export Azgaar **JSON Full**, produire un diorama fantasy 3D, permettre des retouches artistiques non destructives et exporter un SceneBundle autonome. À terme Multitude affichera le bundle via le viewer portable ; aucun changement n'a été fait à Multitude. Le studio, l'éditeur et le lecteur indépendant fonctionnent sur la carte réelle fournie ; ce n'est pas une validation universelle de tous les exports Azgaar. Le parsing `.map`, un backend et une intégration Multitude ne font pas partie du POC.

L'utilisateur jugeait le rendu initial laid et trop mat malgré son bon fonctionnement. Il demande d'avancer de façon autonome et rapide, sans questions toutes les dix secondes. Les contrôles techniques sont autonomes ; pour une décision artistique structurante nouvelle, voir le protocole de `AGENTS.md` et `docs/ART_REVIEW_PROTOCOL.md`. La base a été acceptée pour poursuivre, pas comme validation de qualité finale. L'image `reference/style_target_review.png` guide le style ; `reference/biome_inspiration.png` inspire la diversité et l'échelle du continent, pas le style.

## Reprise immédiate

1. Vérifier branche, état Git, modifications utilisateur et `docs/ROADMAP.md` avant toute intervention. Ne pas écraser de travail local.
2. Node 22.12+ : `npm install`, puis `npm run dev`. Studio sur http://127.0.0.1:5173. `predev` copie la source Full locale vers `public/sample-source.json` ignoré par Git. `npm run dev:reader` lance le lecteur indépendant ; lire le port réellement affiché par Vite.
3. Charger le studio et examiner `art-comparisons/M5/comparison.html`, les vues globales et rapprochées réelles, puis `docs/ART_DIRECTION.md` et `docs/VALIDATION.md`. Les captures ne remplacent pas une appréciation humaine.
4. Prochaines améliorations identifiées : transitions de biomes/sols, composition des reliefs et intégration des rivières, en privilégiant le continent ouest. Mesurer aussi sur un vrai GPU cible. Agir selon la prochaine demande utilisateur avant de lancer une refonte esthétique non sollicitée.

## Décisions artistiques et comportement courant

- Crêtes fines et montagnes nettement abaissées ; masses forestières continues ; palette olive et roche chaude ; eau bleue satinée. Les montagnes ne doivent pas être rehaussées pour corriger leur silhouette.
- Recette auteur exacte `STORYBOOK_SURFACE` dans `src/model.ts` : détail .73, échelle1.05, relief .11, adoucissement .12, rugosité sol .71 ; eau `#19789f` (25,120,159), détail .64, échelle1.55, rugosité .30 ; exposition1.04, soleil2.35, feuillage .38, contact .80, rugosité assets .72. Ne pas la modifier silencieusement.
- M4 : identités naturelles par État (glace, taïga, tempéré, tropical, savane, désert, canyon, marais, pourpre, dévasté), survol discret avec nom, sélection persistante avec nom et biome. Ce sont des interprétations visuelles ; les biomes source restent inchangés.
- M5 : `western-continent-v1` transforme 936 des 1170 échantillons non montagneux admissibles de Yultoch en Amazonie dense (80 %), et protège 1095 échantillons selon hauteur/pente. Ce n'est pas 80 % de l'État entier ni un calcul d'aire géodésique. L'est d'Ulagon devient boréal sans neige ni modèles enneigés ; son ouest reste glaciaire. Seuil calculé sur le corps occidental, évitant le biais des possessions distantes. Ces règles ciblent les noms des États de la carte fournie ; ne pas prétendre qu'elles s'appliquent automatiquement à toute carte.
- `settlementFocus:west` sélectionne sur la principale masse terrestre ouest des burgs réels : au plus 3 châteaux rouges, 8 stands d'archerie rouges et 12 petites maisons rouges. Coordonnées et tous les 1244 lieux de la source restent préservés. Caméra ouest initiale et bouton de retour à la vue mondiale.
- 33 modèles actifs CC0 : 28 Quaternius nature (dont deux variantes de canopée à 420/418 triangles), deux arbres rouges MegaKit et trois bâtiments KayKit. Tree_3 KayKit historique exclu du casting courant. Les anciennes archives/castings sont conservés pour les projets historiques. Les packs Craftpix optionnels n'ont pas été embarqués : premium pour volcan et restriction d'export réutilisable ; consulter `docs/ASSET_BIOMES.md` avant toute modification.

## Architecture et invariants

`src/azgaar/` normalise la source ; `src/generation/` calcule le terrain et les placements ; `src/viewer/` affiche les données préparées ; `src/editor/` gère les coups de pinceau et l'historique ; `src/export/` valide et sérialise ; `src/demo/` assemble le studio ; `apps/reader/` est un lecteur indépendant. `src/model.ts` contient les schémas et paramètres, `src/biomes.ts` les codes visuels.

La source Azgaar exacte, son SHA-256, ses coordonnées, frontières, IDs et lore sont immuables. La seed rend la génération reproductible ; les coups de pinceau et overrides restent non destructifs avec Undo/Redo. Un projet `.azd` contient source, paramètres, assets et historique ; un `.scene.zip` contient les données baked et assets utiles pour affichage, sans éditeur ni source complète. Le viewer n'importe ni parser, ni générateur, ni éditeur. Les anciennes recettes sans `landscapeStyle` ni `settlementFocus` gardent leur comportement. Le contrat précis et les champs optionnels M5 sont dans `docs/SCENEBUNDLE_CONTRACT.md`.

Les coordonnées source XY deviennent XZ Three.js, nord en −Z. `terrain.biomes` conserve les codes source ; `visualBiomes` et `denseForest` sont des masques d'affichage optionnels, pas des données canoniques. Les positions des bâtiments sont liées aux IDs de burgs d'origine. Le relief et les côtes ne sont pas modifiés par les profils de biome. Les rivières suivent le relief visuellement ; leur hydrologie n'est pas recalculée après sculpture.

Entrées clés : `generation/landscapes.ts` (masques Yultoch/Ulagon et masse ouest), `generation/zones.ts` (couleurs et végétation), `generation/settlements.ts` (vrais lieux et focus), `viewer/WorldDioramaViewer.tsx`, `viewer/coastalGeometry.ts`, `editor/engine.ts`, `export/bundle.ts`. Détails des arbitrages dans `docs/DECISIONS.md` et `docs/ART_DECISIONS.md`.

## Ressources et exemples

La source de référence est `reference/Mundokaï3 Full 2026-11-13-14-56.json` ; SHA-256 `49d86373f4e21882069bf39449a995e2f2a59942ff27fd7d26d443ee568a0e00`. `reference/Mundokaï.map` est la sauvegarde source, non parsée. L'échelle horizontale source vaut 4 km/pixel, soit 10 240 km de largeur ; cela ne fixe pas une taille physique réaliste aux props ou à l'altitude artistique.

`examples/mundokai3.scene.zip` est l'exemple exporté. `npm run example:project` régénère le ZIP et `examples/mundokai3.azd` ; ce dernier et les `.azd` de scénarios de comparaison sont ignorés car volumineux et recréables. `art-comparisons/M5/README.md`, `comparison.html`, captures, `checks.json` et `workshop-checks.json` documentent le résultat M5 ; les dossiers M1–M4/G1–G5 gardent les preuves précédentes. Les GLB et notices sont sous `public/assets/` et `public/licenses/`. `scripts/biome-selection.json`, `convert-biome-nature.py` et `fetch-biome-assets.mjs` décrivent le pipeline ; Blender 3.6 est nécessaire à la reconstruction, pas à l'exécution.

## Vérification et limites connues

Dernier résultat consigné à M5 : 64 tests dans 16 fichiers, typecheck et builds studio/lecteur réussis. Scénario navigateur ciblé : réglages, sauvegarde/rechargement, trait de sol, Undo/Redo, export, lecteur indépendant, cadrages, hover et sélection. `npm test -- --maxWorkers=2`, `npm run typecheck`, `npm run build`, `npm run build:reader`. Le navigateur SwiftShader est lent : éviter des builds/tests en parallèle avec les contrôles GPU. Exécuter `npx tsx art-comparisons/M5/check-workshop.ts` avec studio et lecteur démarrés sur 5173/5175 pour reproduire ce scénario ; `capture.ts` refait les comparatifs. Vérifier les sorties et ports avant de revendiquer leur succès.

Mesure de rendu antérieure sous SwiftShader : 3 416 239 triangles, 40 appels, 18 textures, 5474 props, budget nature 3,2 millions de triangles. Aucun FPS matériel mesuré. Les captures exposent encore des rivières en rubans, des transitions de terrain perfectibles et des paysages symboliques ; pas de simulation écologique/hydrologique ni d'échelle physique des arbres. Suite E2E historique complète non relancée pour M5 ; voir `docs/VALIDATION.md`. Le gros bundle JS produit des avertissements de taille Vite.

## Compétences et coordination

La compétence spécifique, fournie séparément dans `.codex/skills/azgaar-diorama/SKILL.md`, est portable avec le dépôt ; la lire directement si l'environnement ne la découvre pas automatiquement. Les rôles facultatifs locaux sont dans `.codex/agents/` : explorateur, architecte, développeur, testeur, directeur artistique ; ils ne sont pas des validations utilisateur. Les compétences externes système éventuellement disponibles ne sont pas des dépendances du projet. Les instructions projet ont priorité sur les vieux briefs lorsqu'elles reflètent les retours les plus récents.

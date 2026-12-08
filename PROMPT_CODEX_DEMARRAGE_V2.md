# PROMPT DE LANCEMENT — CODEX / AZGAAR DIORAMA V2

Je veux que tu **construises**, dans ce dépôt autonome, le POC Azgaar → carte fantasy 3D low-poly stylisée **avec un mini-éditeur artistique au pinceau**.

Ce dépôt contient déjà un **harnais de travail Codex**. Avant de coder :

1. Lis les instructions de `AGENTS.md` et vérifie qu'elles sont actives.
2. Lis `docs/ROADMAP.md`, `docs/EDITOR_SPEC.md`, `docs/ART_DIRECTION.md`, `docs/SCENEBUNDLE_CONTRACT.md`.
3. Lis l'étude et le brief historiques dans `docs/ETUDE_RND_V1.md` et `docs/BRIEF_BUILD_V1.md`. Si leurs anciennes limites contredisent le nouvel éditeur, **la V2 prévaut**.
4. Ouvre et analyse visuellement `reference/style_reference.png`. C'est **la référence esthétique prioritaire** et non un simple moodboard.
5. Inspecte le dossier courant. S'il contient déjà du code, **réutilise-le**, ne réinitialise pas le projet sans nécessité.

## Ce que je veux réellement

Un utilisateur importe un **JSON Full d'Azgaar**. L'application reconstruit un terrain tridimensionnel avec ses biomes, montagnes, eau et quelques grands bosquets d'arbres symboliques. Le rendu ressemble autant que possible à la référence : une **maquette vivante** agréable à zoomer, ni un jeu vidéo saturé ni une photo plate.

Puis, en cliquant sur **Éditer**, on peut :
- peindre une zone forestière avec une autre famille d'arbres (conifères, feuillus, cerisiers si asset disponible) et ajuster sa densité visuelle ;
- changer localement l'apparence/couleur du sol ;
- rehausser, abaisser ou lisser doucement une portion de terrain ;
- annuler/refaire, comparer Avant/Après et sauvegarder les corrections.

L'édition doit être simple et fluide, pas un Photoshop 3D. L'Azgaar d'origine n'est **jamais écrasé**. Les corrections restent des couches visuelles persistantes. Il faut deux sorties distinctes : **projet éditable** et **SceneBundle portable**. Le SceneBundle s'affiche sans l'éditeur et sera, plus tard, intégré dans Multitude pour le Space racine du Monde.

## Harnais et délégation : réellement utiliser les sous-agents, sans fanatisme

Le coordinateur principal est **responsable de l'intégration**. Les rôles sont définis dans `.codex/agents/` :
- `explorateur` pour vérifier le vrai schéma Azgaar, les composants de ProceduralTerrains, les APIs Three.js et les licences/meshes ;
- `architecte` pour revoir les contrats data, le mapping de coordonnées, le découplage viewer/editor/export ;
- `developpeur` pour implémenter des sous-systèmes indépendants, avec zones de fichiers attribuées ;
- `testeur` pour les scénarios réels, les échecs, la reproduction visuelle et les non-régressions.

**Utilise ces rôles sur les étapes significatives**, et résume leurs conclusions. N'en convoque pas systématiquement quatre pour une petite correction. Ne lance pas deux développeurs concurrents sur les mêmes fichiers ; pas plus de trois sous-agents en parallèle. Si le mécanisme de sous-agents n'est pas disponible, applique les mêmes responsabilités séquentiellement et indique-le — ne simule pas de faux comptes rendus d'agents.

### Première répartition recommandée
- Explorateur : confirmer format Full JSON Azgaar (`grid`, `pack`, conversion d'indices et coordonnées) + vérifier les mécanismes de peinture de ProceduralTerrains et `Sculptor` de Three.js.
- Architecte : vérifier et préciser `DioramaProject` vs `SceneBundle`, coordinate transforms et contrats viewer/editor.
- Coordinateur : initialiser architecture, roadmap, fixtures et contrats Zod ; ensuite confier des sous-tâches isolées au développeur.
- Testeur : intervenir aux jalons de chargement de JSON réel, des pinceaux, puis d'export/import ; il vérifie avec des preuves et pas des commentaires génériques.

## Périmètre fonctionnel et technique

Stack : React + Vite + TypeScript strict, Three.js, `@react-three/fiber`, `@react-three/drei`, Zod et tests Vitest ; Playwright pour interaction/captures si environnement compatible. Pas de backend, pas de Supabase, pas de MCP, pas de modèle IA dans le produit, pas de modification de Multitude.

Séparer a minima :
```text
src/azgaar/          parser / normalisation
src/generation/      relief / biomes / eau / bosquets
src/assets/          registry / loaders / sélection
src/viewer/          scène 3D et interactions, sans dépendance editor
src/editor/          outils pinceau / états / undo / overlays
src/export/          projet éditable + SceneBundle
apps/demo ou src/demo/ UI de démonstration
```
Adapte cette structure si le repo existant le justifie ; évite les abstractions cérémonielles.

**Contrainte clé :** un même export Azgaar + mêmes paramètres + même liste de strokes donne le même rendu. Les identifiants de régions restent ceux d'Azgaar et ne sont pas inventés pour Multitude. Le viewer 3D doit rester consommable par une autre app React sans import de l'éditeur.

## Ce que je veux pour les outils de peinture

- **État normal :** Explorer, avec caméra et régions sélectionnables.
- **Mode Éditer :** barre discrète `Végétation | Sol | Relief`, pinceau circulaire visible sur le terrain, rayon/dureté/intensité, et palettes pertinentes.
- **Végétation :** remplace ou efface un **bosquet symbolique** dans la zone. Très peu d'arbres, taille par famille globalement constante. Pas de « planter 20 000 arbres ». Aucune famille cerisier fictive : utiliser un vrai modèle compatible ou demander d'en importer un.
- **Sol :** pinceau de couleur ou preset de matériau, transitions raisonnables et pas de shader PBR complexe par défaut.
- **Relief :** raise / lower / smooth, flatten optionnel. Utiliser une **heightDelta** ou équivalent non destructif, pas une remesh dynamique incompatible avec une source de hauteurs régulière. Préserver littoral et masques de régions ; avertir pour hydrologie affectée.
- **Interaction :** gauche peint seulement en mode Éditer ; molette zoom ; `Espace+drag` pan ; Esc quitte ; Ctrl/Cmd+Z et Shift+Z undo/redo ; un trait = une transaction. Le drag rapide doit rester continu et ne pas faire bouger la caméra en même temps.
- **Persistence :** sauvegarder, recharger, annuler/refaire, export/import fidèles. Ne pas recalculer toute la scène à chaque `pointermove` si un update local suffit.

Consulte les références de `docs/EDITOR_SPEC.md` avant de choisir une bibliothèque. Three.js a un nouvel addon Sculptor, mais il peut ne pas convenir à notre architecture de heightfield ; une solution simple sur BufferAttributes est acceptable. Ne développe pas ton propre système sophistiqué de sculpt si un petit algorithme correctement testé suffit.

## Ce que je veux pour l'art direction

La **qualité visuelle est un critère produit**, pas un bonus. Compare les assets réels Quaternius, KayKit ou autres sources redistribuables et **choisis les silhouettes qui ressemblent à la photo**.

Produis à chaque évolution artistique deux captures navigateur : globale et rapprochée. Note trois écarts par rapport à l'image de référence et corrige en priorité le plus visible. Si tu ne peux pas accéder au navigateur, dis-le et n'annonce pas que l'image est validée.

N'utilise pas les primitives techniques définitives (cônes/sphères quelconques) en prétendant atteindre la référence. Un placeholder est acceptable en développement, s'il est affiché comme tel et remplacé avant validation esthétique.

## Sourcing et licence

Étudie notamment :
- Azgaar officiel : https://github.com/Azgaar/Fantasy-Map-Generator
- Export JSON Full et structures grid/pack ; ne présume pas d'un schéma sans l'observer.
- ProceduralTerrains : https://github.com/ZyFou/ProceduralTerrains
- Three.js Sculptor : https://threejs.org/docs/pages/Sculptor.html
- Three.js BufferAttribute : https://threejs.org/docs/pages/BufferAttribute.html
- Quaternius : https://quaternius.com/packs/ultimatestylizednature.html
- KayKit Forest : https://kaylousberg.itch.io/kaykit-forest

Ne copie pas un éditeur entier par facilité. Réutiliser uniquement des composants réellement utiles et sous licence compatible. Archiver provenance/licences des assets embarqués.

## Ordre recommandé (BUILD, pas uniquement plan)

1. **P0** : audit ciblé, données réelles disponibles, contrats Zod, tests de base, roadmap.
2. **P1** : import JSON Full + terrain/coasts + caméra et régions, capture.
3. **P2** : assets réels, biomes, bosquets, eau et lumière. Vérification visuelle contre la référence.
4. **P3** : isoler le viewer et établir un premier export/import testable.
5. **P4** : éditeur Végétation et Sol, strokes persistants, undo/redo, UX des pinceaux.
6. **P5** : éditeur Relief raise/lower/smooth et tests ; mode expérimental si vraiment nécessaire.
7. **P6** : SceneBundle final et projet éditable ; **recharger dans une autre mini-app Vite indépendante**.
8. **P7** : tests, performance réelle, revue architecte + testeur, documentation d'intégration future dans Multitude.

Tu peux réordonner deux étapes si un risque technique le justifie ; documente seulement les vrais changements. **Ne t'arrête pas à une démo de terrain sans pinceaux.** Si un problème est bloquant, livre la meilleure tranche fonctionnelle possible et explique honnêtement ce qui manque.

## Validation minimale

- TypeScript strict + build + tests passent.
- Parsing d'un vrai JSON Full lorsque fourni ; sans vrai JSON, fixture synthétique explicitement signalée.
- Pas de forêt dans la mer, pas de height NaN, pas de confusion `grid`/`pack`.
- Survol et clic régions exacts, indépendants des retouches de relief.
- Pinceau végétation local, pinceau sol local, undo/redo et sauvegarde/rechargement du projet fonctionnent.
- Pinceau de relief local et cohérent ou limite expérimentale documentée.
- Des captures montrent la fidélité réelle, sans déclaration artistique imaginaire.
- Export/import bundle stable et viewer autonome démontré.

## Livrable et suivi

Mets à jour `docs/ROADMAP.md` et `docs/DECISIONS.md` après chaque jalon significatif. Laisse des exemples de commandes reproductibles dans `README.md` et les tests/captures dans les dossiers prévus.

À chaque check-up, indique brièvement : **ce qui est réellement fait, quelles preuves, ce qui reste, la décision technique importante**. Ne me demande pas de valider chaque détail. En revanche, arrête-toi sur une vraie décision artistique irréversible ou une impossibilité de licence/asset.

Commence maintenant par vérifier les sources, la configuration du harnais et l'état du repo, puis avance vers la première tranche fonctionnelle, avec les sous-agents quand ils apportent une valeur réelle.

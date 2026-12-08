# Roadmap opérationnelle — Azgaar Diorama POC

**À maintenir durant les builds.** Cette feuille de route est une trame, pas une succession de barrières bureaucratiques. Utiliser `À faire / En cours / Terminé / Bloqué` ; noter la preuve de validation et la prochaine action.

| Jalon | Statut | Livrable mesurable | Check-up minimum | Preuve / notes |
|---|---|---|---|---|
| P0 — Harnais & source | Terminé | React/Vite strict ; vrai Mundokaï3 Full 1.158.0 | Typecheck + tests données réelles | grid50 008 / pack27 646 ; source SHA préservée ; prochaine étape : autres cartes/versions |
| P1 — Terrain & caméra | Terminé | Heightfield, lacs/fleuves, caméra, picking exact | Tests finite/grid-pack/portrait ; clic ID navigateur ; `captures/qa-global.png` | Polygones pack immuables ; prochaine amélioration : finesse littorale |
| P2 — Assets & style | En cours | Casting KayKit FREE1.0 livré :14 modèles,5 familles, galerie nommée | `qa-assets.png`, `qa-global.png`, `qa-detail.png`, `qa-rock.png` ; registre/GLB tests | Technique et casting intégrés selon nouvelles consignes ; appréciation finale de fidélité par auteur encore ouverte |
| P3 — Viewer portable (alpha) | Terminé | Viewer autonome sans parser/générateur/éditeur | Autre racine Vite5174 ; clic ID ;3 cycles montage ; `qa-independent-reader.png` | Prochaine étape : future intégration Multitude documentée, non effectuée |
| P4 — Éditeur végétation + sol | Terminé | Strokes UV, familles/variantes, Undo/Redo, compare, projet, GLB custom | Tests moteur/histoire ; E2E3 outils+Spacepan+reload+GLBcustom | Réglages brouillon appliqués atomiquement ; source immuable ; prochaine étape : retours utilisateur |
| P5 — Relief léger | Terminé | Raise/lower/smooth/flatten, côtes verrouillées, reset cohérent | Tests locaux+côtes+cache arbres+altitudes POI/fleuves ; E2E | Aucune hydrologie simulée ; prochaine étape : retours artistiques ciblés |
| P6 — Bundle final | Terminé | Projet .azd autonome et ZIP baked distinct ; exemples ouvrables | Round-trip exact terrain/props/IDs ; lecteur indépendant ; modèles utiles seuls | `examples/mundokai3.scene.zip` + `.azd` ; prochaine étape : consommateur hôte |
| P7 — Audit final | Terminé | Revue architecture/testeur, captures, mesures CPU et note intégration |35 tests unitaires,3 scénarios E2E, typecheck,2 builds ; audit npm0 vulnérabilité | FPS GPU matériel non mesurés ; décision production dépend encore du rendu humain et matériel cible |

## Règles de progression
- La validation artistique du rendu est humaine, pas une assertion de test automatisé. Produire les captures permettant cette validation.
- Pendant qu'une décision esthétique est ouverte, Codex peut avancer sur des contrats et tests indépendants ; il ne doit pas annoncer le rendu comme terminé.
- Développer les pinceaux **dans le POC seulement**. Multitude n'intègre que le viewer et le SceneBundle lors du futur chantier.
- Relief peut être explicitement marqué `Expérimental` si trop fragile, sans bloquer les pinceaux sol/végétation.

## Check-up de chaque tranche significative
- [ ] Le comportement fonctionnel démontré marche réellement.
- [ ] Les tests du module touché passent ; build/typecheck quand applicable.
- [ ] Les changements 3D ont une capture écran réellement produite.
- [ ] Pas de dépendance viewer→editor ni de mutation Azgaar.
- [ ] La seed, les données de source et les retouches restent persistantes.
- [ ] La roadmap et les décisions réellement modifiées sont mises à jour.

## Refonte artistique sous validation auteur

| Revue | Statut | Preuve / prochain pas |
|---|---|---|
| G1 — Relief / montagnes | Terminé | A abaissé intégré, nouveau preset diorama-v2 ; correspondance numérique au bundle accepté, 37 tests + 3 E2E + 2 builds ; docs/captures/qa-global.png et qa-detail.png ; exemples régénérés ; G2 ensuite |
| G2 — Forêts / échelles | Terminé | B approuvé et intégré, 4526 arbres ; petites échelles/maillage des pinceaux ; 40 tests + 3 E2E, captures docs/captures/qa-{global,detail,edited,independent-reader}.png ; exemples ZIP/.azd régénérés ; G3 ensuite |
| G3 — Matériaux / neige | Terminé | B olive intégré, exemples régénérés ; couleurs conformes au ZIP accepté, mapping climat et fallback ; 44 tests +2 builds ; E2E peinture/UndoRedo/projet/lecteur passé, captures qa-edited et qa-independent-reader ; G4 ensuite |
| G4 — Eau / lumière | Terminé | B intégré, défaut satin et exemples actualisés ; 44 tests ; G4/integration-check.json : buffers conformes, pinceau sol, UndoRedo exact, eau/altitudes préservées et navigation ; G5 ensuite |
| G5 — Ensemble / implantations | Base acceptée pour avancer ; qualité à retravailler | Auteur juge le rendu très insuffisant et demande textures/shading/outils ; aucun achèvement esthétique revendiqué ; priorité M1 |
| M1 — Atelier matériaux / shading | Terminé techniquement ; qualité à poursuivre | 46 tests +2 builds, scripts TS strict ; art-comparisons/M1 : avant/après et atelier réels ; réglages live, projet reload, pinceau/UndoRedo, export/lecteur/navigation vérifiés sans erreur GLSL ; pas de nouvelle validation demandée ; prochain jalon : littoral et casting/matières des assets |
| M2 — Atlas émeraude / troisième passe | Implémenté et vérifié ; appréciation artistique ouverte | 49 tests +2 builds ; art-comparisons/M2 : 4 vues avant/après, aucun défaut JS/GLSL, couches baked identiques ; atelier/reload/pinceau/UndoRedo/export/lecteur vérifiés ; prochaine priorité : silhouettes forestières et volumes rocheux |
| M3 — Réglages auteur / petits bosquets | Implémenté et vérifié | 52 tests (2 workers) +2 builds ; M3/comparison.html :5 vues avant/après,328 accents visibles, Tree_3 et maisons absents du nouveau profil ; atelier/reload/pinceau/UndoRedo/lecteur passés ;6488 arbres,+14,5% triangles,18 appels inchangés ; prochain jalon : composition des massifs et intégration des rivières |
| M4 — Continent / biomes par État / nouveau casting | Implémenté et vérifié ; appréciation visuelle ouverte | 59 tests +2 builds ; M4/comparison.html :5 vues A/B +10 biomes, vrai hover/clic et noms, recette M3 conservée ; 17 États terrestres/10 identités,31 GLB CC0,3/8/12 lieux rouges ; projet/pinceau/UndoRedo/export/lecteur passent ;3,42M triangles/38 appels, source et géographie immuables ; prochain pas : revue de répartition régionale, GPU cible et actif volcan autorisé |
| M5 — Amazonie / retrait glaciaire / continent ouest | Implémenté et vérifié | 64 tests /16 fichiers +typecheck +2 builds ; M5/comparison.html :5 vues avant/après aux réglages auteur,936/1170 cellules admissibles Yultoch=80%, montagnes protégées, est Ulagon boréal ;23 vrais lieux ouest,33 GLB CC0,3,42M triangles/40 appels ; atelier/projet/pinceau/UndoRedo/export/lecteur/focus/hover/clic passent sans erreur ; prochain pas : transitions des terrains et intégration des cours d'eau, GPU cible |

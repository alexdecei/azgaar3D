# KayKit Forest Nature Pack — décision d'intégration au POC Azgaar Diorama

Source créateur : https://kaylousberg.com/game-assets/forest-nature-pack
Page de téléchargement : https://kaylousberg.itch.io/kaykit-forest

État de vérification : 13 novembre 2026 (pages publiques du créateur ; **contenu interne des archives non inspecté**).

## Ce qui est confirmé

- FREE : plus de 100 modèles d'arbres, buissons, roches et herbes, téléchargement gratuit (archive annoncée à ~6,1 Mo).
- EXTRA : $9.99 minimum ; plus de 200 modèles uniques, variantes de couleur, **terrain modulaire** (archive annoncée à ~81 Mo).
- SOURCE : $14.99 minimum ; fichier Blender source + EXTRA (~94 Mo).
- Formats annoncés : FBX, glTF, OBJ.
- Palette : texture atlas dégradée commune 1024×1024, réductible potentiellement à 128×128.
- Licence : CC0 annoncée pour le pack ; attribution non obligatoire, usage commercial possible. Conserver la provenance ; ne pas revendre les fichiers bruts comme un pack autonome.

## Décisions pour notre POC

1. KayKit = source prioritaire pour les modèles naturels ; référence d'image = priorité esthétique.
2. Sélection étroite (~12–18 modèles au départ), pas de bibliothèque géante chargée en permanence.
3. Créer une planche de casting in-engine avant le placement généralisé.
4. Le terrain continu vient toujours de la géographie Azgaar (heightmap / mesh).
5. Les pièces modulaires EXTRA sont des ornements locaux, pas un remplacement du terrain.
6. Les différentes familles végétales utilisent un registre interne stable plutôt que les chemins réels des fichiers.
7. Exporter seulement les modèles et atlas effectivement utilisés dans le SceneBundle.
8. Éditions artistiques non destructives, seed déterministe, tests de réouverture et viewer indépendant.
9. Si FREE seul est disponible, faire fonctionner tout le pipeline ; demander EXTRA quand nécessaire, sans contourner le téléchargement payant.

## Points à valider lors du téléchargement

- Noms exacts des modèles et formats effectivement inclus.
- Structure de dossiers glTF, dépendances binaires et chemins de l'atlas.
- Pivots/orientations/échelles des meshes.
- Disponibilité réelle de certains plateaux précis dans EXTRA.
- Aspect des arbres dans les conditions d'éclairage de la référence.

# Provenance et casting des assets

Bibliothèque principale : [KayKit Forest Nature Pack](https://kaylousberg.itch.io/kaykit-forest), Kay Lousberg. **FREE 1.0**, création 29 avril 2025, téléchargé le 13 novembre 2026 depuis le téléchargement public officiel. Aucun compte ni paiement, aucun contenu EXTRA/SOURCE. Licence de l’archive : CC0 1.0 ; notice originale dans `public/licenses/kaykit-forest.txt`. Attribution appréciée, pas obligatoire ; ne pas revendre les fichiers inchangés comme pack autonome ni revendiquer leur création.

Archive FREE effectivement inspectée : 105 modèles glTF, fichier `.bin` homonyme et `forest_texture.png` commun (1024×1024). Inventaire complet : `docs/assets/kaykit-free-inventory.json`. SHA-256 de l’archive originale : `2ee83e63bb7695f2d884ec27ddf6fce020789a452e7d5c5b0bbdfc4f6ea1fc8c`.

Sélection de **14 modèles**, en GLB autonomes sous `public/assets/kaykit/`. Les données glTF, UV et atlas sont conservés ; conversion par `@gltf-transform/core` (MIT, développement seulement). Le registre `src/assets/kaykit-catalog.json`, validé par Zod, conserve catégorie, famille, variante, fichier d’origine, tier/version, auteur/licence, hauteur cible, pivot source, facteur de normalisation et nombre de triangles. Le viewer recentre X/Z, pose minY=0 et ramène à la hauteur cible.

| ID stable | Fichier source réel | Catégorie / famille | Hauteur cible | Triangles |
|---|---|---|---|---|
| `conifer` | `Tree_4_A_Color1.gltf` | conifer / conifer | 1.50 | 404 |
| `conifer-b` | `Tree_4_B_Color1.gltf` | conifer / conifer | 1.50 | 522 |
| `conifer-c` | `Tree_4_C_Color1.gltf` | conifer / conifer | 1.50 | 982 |
| `deciduous` | `Tree_1_A_Color1.gltf` | broadleaf / deciduous | 1.30 | 530 |
| `deciduous-b` | `Tree_1_B_Color1.gltf` | broadleaf / deciduous | 1.30 | 636 |
| `broadleaf-wide` | `Tree_3_A_Color1.gltf` | broadleaf / broadleaf-wide | 1.20 | 978 |
| `broadleaf-wide-b` | `Tree_3_B_Color1.gltf` | broadleaf / broadleaf-wide | 1.20 | 988 |
| `shrub` | `Bush_1_A_Color1.gltf` | bush / shrub | 0.42 | 72 |
| `shrub-b` | `Bush_3_A_Color1.gltf` | bush / shrub | 0.42 | 208 |
| `grass` | `Grass_1_A_Color1.gltf` | grass / grass | 0.20 | 44 |
| `grass-b` | `Grass_2_A_Color1.gltf` | grass / grass | 0.20 | 44 |
| `rock` | `Rock_1_A_Color1.gltf` | rock / rock | 0.42 | 48 |
| `rock-b` | `Rock_1_D_Color1.gltf` | rock / rock | 0.50 | 84 |
| `rock-c` | `Rock_3_A_Color1.gltf` | rock / rock | 0.60 | 84 |

Les familles sont utilisées par les biomes et les pinceaux ; aucune règle de peinture ne dépend d’un chemin physique. Variantes et rotations choisies avec seed stable ; échelle constante par famille. Buissons/herbes/roches sont des accents rares. Les modèles sans placement ne sont pas chargés dans la scène courante ; la galerie les charge volontairement pour comparaison. Le ZIP SceneBundle ne contient que les modèles utilisés et leurs notices, le projet éditable conserve le registre complet.

## Revue artistique réelle

Les arbres Kenney ont été essayés dans `docs/captures/render-fixed-detail.png` et comparés au casting KayKit (`assets-kaykit-candidates.png`). Les feuillus KayKit ont un houppier plus rond et sont retenus. `Tree_2_*` (cubiques) et `Rock_2_A` (cube) sont écartés. La roche secondaire retenue est `Rock_1_D`. Le fichier de capture finale `qa-assets.png` montre le casting retenu, même sol/caméra/lumière, avec noms de fichiers.

Les matériaux gardent l’atlas original. La correction de feuillage réduit sélectivement saturation et luminosité sur les verts dominants, sans teinte globale des troncs/roches. C’est une heuristique colorimétrique, enregistrée dans le manifest. Les GLB personnalisés gardent leurs couleurs/textures, avec la finition mate commune au viewer. Aucun cerisier déclaré disponible.

## Contenu absent / limites

Aucune archive EXTRA/SOURCE fournie. Les plateaux modulaires sont annoncés dans EXTRA et ne sont pas considérés présents. Le pipeline FREE est complet ; aucun achat n’est requis pour le POC. Un futur EXTRA ne servirait qu’à des ornements locaux du terrain Azgaar continu. Les pins FREE restent simplifiés et le style n’est pas déclaré parfaitement fidèle à la référence sans avis de l’auteur.

Kenney Nature Kit 2.1 CC0 a servi à la comparaison initiale, pas au casting final. Notice historique conservée, aucun modèle Kenney nécessaire au diorama livré.

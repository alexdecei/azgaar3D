# Sources et arbitrages R&D — vérifiés le 13 novembre 2026

## Le harnais Codex

### Instructions persistantes AGENTS.md
- Documentation : https://learn.chatgpt.com/docs/agent-configuration/agents-md
- Bonnes pratiques : https://learn.chatgpt.com/docs/learn/best-practices

**Constat :** Codex charge `AGENTS.md` selon l'arborescence ; les instructions doivent surtout décrire objectifs, frontières, tests et critères de « terminé ». Ne pas remplir le harnais de micro-règles irréalistes.

### Sous-agents spécialisés
- Documentation : https://learn.chatgpt.com/docs/agent-configuration/subagents
- Configuration projet : https://learn.chatgpt.com/docs/config-file/config-advanced
- Configuration de base : https://learn.chatgpt.com/docs/config-file/config-basic

**Constat :** on peut créer de véritables agents spécialisés dans `.codex/agents/*.toml`, avec `name`, `description`, `developer_instructions`. Les configurations projet `.codex/config.toml` fonctionnent seulement pour les projets approuvés/trusted. Le code de l'agent principal peut déléguer à ces sous-agents et attendre les retours. Les sous-agents partagent les permissions/sandbox de la session principale ; une consigne « lecture seule » seule n'isole pas techniquement le système de fichiers. Les travaux dépendants et les écritures concurrentes dans les mêmes fichiers sont à éviter.

**Arbitrage :** quatre profils spécialisés, mais seulement si un chantier le justifie ; trois simultanés au maximum. Le modèle n'est pas fixé par rôle pour laisser l'utilisateur gérer vitesse/coût/effort.

## Existant Azgaar

- Azgaar : https://azgaar.github.io/Fantasy-Map-Generator/
- Dépôt : https://github.com/Azgaar/Fantasy-Map-Generator
- Éditeur de hauteurs Azgaar : https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Heightmap-customization
- Import/export : https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Knowledge-Base

**Constat :** Azgaar dispose déjà d'un éditeur de hauteurs à pinceaux et de fonctions d'annulation dans les éditeurs qui les supportent. Cela ne remplace PAS notre éditeur : notre outil peint des overrides artistiques sur le rendu 3D sans modifier la source géographique Azgaar.

## Editeurs de terrain Web existants

- ProceduralTerrains : https://github.com/ZyFou/ProceduralTerrains
- Fork documentant le mode de peinture hauteur/biomes/props : https://github.com/rofergon/ProceduralTerrains-.trheejs

**Constat :** les pinceaux de terrain/biomes/props sont une technique utilisée dans une app React/Vite/Three.js. Pour notre cas, importer le studio complet entraînerait trop de fonctionnalités hors-scope (mondes infinis, modes planète, etc.). On étudie les concepts et le code pertinent avant de créer une petite implémentation locale.

## APIs Three.js et édition géométrique

- `BufferAttribute`: https://threejs.org/docs/pages/BufferAttribute.html
- Guide mise à jour géométrie : https://threejs.org/manual/pages/how-to-update-things.html
- `Sculptor` : https://threejs.org/docs/pages/Sculptor.html
- `three-mesh-bvh` : https://github.com/gkjohnson/three-mesh-bvh

**Constat :** les positions/normales d'un heightfield régulier peuvent être mises à jour via BufferAttributes ; `Sculptor` permet une sculpture plus générale par topologie adaptative, mais il faut tester sa compatibilité avec notre format hauteur et notre besoin de déterminisme. `three-mesh-bvh` n'est intéressant que si le raycast d'une surface agrandie devient réellement un problème.

## Informations tirées des fichiers précédents

`docs/ETUDE_RND_V1.md` et `docs/BRIEF_BUILD_V1.md` fixaient une architecture standalone, un export portable et une forte priorité artistique. La présente V2 **ajoute** le mini-éditeur de retouches (sol/végétation/relief) sans remettre en cause ces frontières. Le dépôt contient désormais le vrai Full JSON Mundokaï3 1.158.0 dans reference/ ; le parser et les tests le vérifient réellement.

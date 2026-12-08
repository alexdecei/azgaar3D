# Mini-éditeur artistique — spécification UX + technique V2

**Statut : décision de POC.** Ce document complète et, sur le périmètre de l'édition, prévaut sur `ETUDE_RND_V1.md` et `BRIEF_BUILD_V1.md`.

## 1. Pourquoi cet éditeur existe
Azgaar est la source des hauteurs, biomes, fleuves et frontières. Le générateur produit une première interprétation artistique du monde. L'utilisateur corrige ensuite les choix qui ne correspondent pas à son intention : une zone de cerisiers à la place de conifères, un pâturage plus ocre, une colline un peu plus haute.

**Ce n'est pas** un clone d'Azgaar, Blender, Unreal Landscape ni un éditeur de géographie canonique. C'est un **retoucheur de diorama**, simple et rapide. On peint sur la scène à la souris et on constate immédiatement le résultat. Il doit rester facultatif : une scène générée sans retouches est déjà utilisable.

## 2. Interface cible (desktop d'abord)

### Deux postures, sans encombrer le viewer
- **Explorer** par défaut : pan, zoom, survol régions, clic sur POI/régions ; aucun panneau d'édition.
- **Éditer** via un seul bouton discret : barre d'outils compacte « Sol | Végétation | Relief » et un petit panneau de paramètres. Revenir à Explorer restaure intégralement le comportement de navigation.
- Pas de dashboard de 20 options, pas d'écran d'éditeur plein de cards. Les contrôles secondaires se replient.

### Outils V1

| Mode | Actions utiles | UX |
|---|---|---|
| **Végétation** | Peindre un type de bosquet (conifères/feuillus/cerisiers si modèle fourni), ajuster densité **visuelle**, remplacer les arbres de la zone, effacer les overrides | Palette de 4–8 familles avec petites prévisualisations, rayon et densité ; pas de plantage d'arbres un par un comme passage obligé |
| **Sol** | Modifier localement couleur/palette ou matériau de biome (prairie, roche, sec, neige, etc.), effacer | Petite palette de couleurs naturelles, taille et dureté ; fondus propres, pas de « peinture fluo » |
| **Relief** | Rehausser, abaisser, lisser, aplanir une zone | Rayon, intensité, hauteur cible pour aplanir ; prévisualisation, limites de sécurité sur eau/côtes |

Actions globales : **Annuler**, **Rétablir**, **Réinitialiser la couche courante** (confirmation), **Avant/Après** (maintenu), **Sauvegarder projet**, **Exporter scène**. L'interface doit expliquer sobrement la distinction entre projet éditable et scène exportée.

### Pointeur / clavier
- En Explorer : clic gauche = sélection ; glisser = pan ; molette = zoom ; orbite limitée via commande dédiée si existante.
- En Éditer : clic gauche/glisser = peindre ; molette = zoom ; `Espace + glisser` = pan ; `Échap` = quitter le trait/outillage ; possibilité d'orbiter avec bouton droit si compatible.
- `Ctrl/Cmd + Z` / `Ctrl/Cmd + Shift + Z` = annuler/refaire **un trait complet**. Afficher raccourcis dans une petite aide.
- Halo circulaire discret projeté sur le relief : rayon réel du pinceau + zone affectée, pas un gros cercle néon.
- Un clic/glisser ne doit pas peindre à travers un menu ni déclencher simultanément la caméra. Capturer le pointeur et restituer les contrôles au `pointerup`/`pointercancel`.
- Interpolation entre positions du pointeur pour éviter les traits discontinus lorsque le curseur se déplace vite.

### Lecture des valeurs
- Pas de jargon technique devant l'utilisateur. « Taille », « Intensité », « Densité », « Adoucir » suffisent.
- Indiquer clairement le mode actif et l'effet au survol.
- La densité de forêt est **symbolique** : quelques arbres grands et cohérents pour une zone, pas des dizaines de milliers.
- Si un asset « cerisier » n'existe pas, le signaler et proposer l'import d'un GLB ou la sélection d'une famille disponible ; ne pas afficher un conifère rose comme si c'était un cerisier validé.

## 3. Modèle de données non destructif

La source Azgaar originale est **immutable**. Les corrections de rendu se trouvent dans un **projet de diorama** séparé et dans des couches d'overrides.

Conceptuellement :

```ts
interface DioramaProjectV1 {
  version: 1;
  source: { type: 'azgaar-full-json'; sha256: string; version?: string };
  generationSeed: number;
  stylePresetId: string;
  layers: {
    ground: PaintStrokeV1[];
    vegetation: PaintStrokeV1[];
    height: PaintStrokeV1[];
  };
  assetRegistry: AssetEntry[];
  cameraBookmark?: CameraBookmark;
}

interface PaintStrokeV1 {
  id: string;
  tool: 'ground' | 'vegetation' | 'height';
  action: string;                // ex. replaceForest | erase | raise | smooth
  points: Array<{ u: number; v: number }>;
  radiusUV: number;
  hardness: number;              // 0..1
  strength: number;              // 0..1
  value?: unknown;               // profil de végétation, terrain ou altitude cible
  seed?: number;
}
```

C'est un contrat **conceptuel** : Codex peut choisir un format plus efficient, Zod validé, si les invariants ci-dessous sont respectés.

- Chaque trait est une transaction undo/redo, non un nouvel événement par frame de souris.
- Les coordonnées sont normalisées dans l'emprise source (`u,v`), associées à un `source.sha256`, avec conversion documentée Azgaar→terrain→UV.
- Les strokes sont la **description éditable**. Les rasters/meshes compilés sont des caches **reconstructibles**, pas une seconde vérité concurrente.
- La graine du générateur et les seeds de placement sont stables : `same source + same preset + same strokes = same scene`.
- Le système peut stocker des masques « baked » pour accélérer l'aperçu, mais l'export/reimport du projet doit permettre de modifier/annuler une retouche existante.
- Si on importe une nouvelle source Azgaar au hash différent, ne jamais réappliquer silencieusement les strokes : proposer explicitement une réassociation / réévaluation ou conserver l'ancien projet.

### Ordre de composition

```text
Azgaar (immutable)
  → relief de base (heightBase)
  → corrections hauteur (heightDelta)
  → couleurs/biomes de base
  → overrides de sol
  → végétation symbolique générée par seed
  → overrides végétation (remplacer/effacer/ajouter)
  → scène visible
```

**Important :** modification du relief ≠ modification de la géographie canonique. Le trait ne déplace aucune frontière, Location, State Azgaar ou POI. Seules les altitudes visuelles changent ; le repère XY/UV ne change jamais.

## 4. Peinture de la végétation

### Interprétation artistique
- Une zone de forêt Azgaar est convertie en un petit nombre de **bosquets symboliques**.
- Peindre « Cerisiers » sur une portion ne remplace que **la famille végétale de cette portion**, pas les biomes Azgaar canoniques.
- Les arbres concernés sont régénérés de manière déterministe uniquement dans les zones modifiées.
- Une famille utilise une échelle quasiment constante, une variation de rotation discrète et quelques modèles compatibles. La taille doit rester cohérente à l'échelle globale.
- Le pinceau agit sur **une zone**, pas sur un arbre unique ; ajout/déplacement individuel d'arbres est explicitement reporté.

### Implémentation candidate
- Raster ou grille d'overrides à résolution modérée, dérivée des strokes, pour `vegetationFamily` et `densityOverride`.
- Regroupement par patches/bosquets, placement seedé ; types d'assets résolus via `AssetRegistry`.
- Réinstancier/repositionner seulement les patches affectés, éviter rerender du monde entier à chaque `pointermove`.
- Exclure eau, pentes trop fortes et zones interdites ; rendre ces exclusions compréhensibles au survol.

## 5. Peinture du sol

- Le sol peut afficher des **palettes** (prairie, sec, roche, neige, terre sombre) et éventuellement une couleur personnalisée maîtrisée.
- Préférer un **overlay d'override de matériau/couleur**, sur une carte de poids ou d'indices basse résolution, avec interpolation selon dureté du pinceau.
- Pour le POC, des vertex colors mises à jour localement ou une texture d'override simple peuvent suffire. Pas de système de 32 textures PBR.
- Les couleurs sont limitées par le style de référence, mais l'utilisateur garde la possibilité de personnaliser un profil.
- Éviter les couleurs spéciales arbitraires dans le moteur ; elles doivent résider dans les profils de style.

## 6. Sculpture du relief

La sculpture est **plus risquée** que les deux autres modes, mais reste abordable sur un heightfield régulier.

- Trois gestes indispensables : `raise`, `lower`, `smooth`, plus `flatten` si stable.
- Modifier un `heightDelta` sur une grille CPU ou équivalent reproductible, puis mettre à jour les `BufferAttributes` GPU concernés et leurs normales. Pas de recalcul de toute la topologie à chaque mouvement.
- Bornes min/max, falloff radial, intensité bornée, pas de nouveaux sommets à chaque stroke.
- Contraindre les côtes/les fonds marins par défaut ; déverrouillage explicite si nécessaire, avec avertissement que l'hydrographie ne se recalcule pas automatiquement.
- Les rivières doivent se reposer sur le terrain modifié si possible ; si une édition les rend incohérentes, afficher une alerte plutôt que simuler une hydrologie inexistante.
- Préserver le picking des régions grâce au repère XY indépendant de la hauteur.
- Ne pas confondre ce mode avec l'éditeur de hauteurs d'Azgaar : ici on retouche **l'aspect de la scène exportée**, pas la géographie source.

### Bibliothèques examinées
- Three.js documente `BufferAttribute.needsUpdate` et les `updateRanges` pour les mises à jour partielles : https://threejs.org/docs/pages/BufferAttribute.html
- Le module Three.js `Sculptor` fournit des pinceaux de sculpt et une topologie adaptative : https://threejs.org/docs/pages/Sculptor.html. **À expérimenter, pas à intégrer aveuglément** : son modèle de mesh mutable/adaptive peut être moins compatible avec un heightfield + export déterministe.
- `three-mesh-bvh` accélère le raycast de gros meshes : https://github.com/gkjohnson/three-mesh-bvh ; optionnel si le terrain modéré est déjà suffisamment rapide.
- ProceduralTerrains dispose d'un mode de peinture height/biome/props : https://github.com/ZyFou/ProceduralTerrains ; étudier concepts/UI sans importer une usine à gaz.

## 7. Portabilité : deux sorties différentes

### A. Projet éditable (`*.azd` / dossier projet / ZIP)
Doit contenir : source Azgaar d'origine ou référence identifiée, profils, asset registry/licences, strokes, seed, marqueurs de versions. Peut être rouvert dans le convertisseur avec les pinceaux et Undo/Redo. La sauvegarde n'écrase pas le JSON Azgaar.

### B. SceneBundle (`*.zip` ou dossier versionné)
Doit contenir **uniquement ce dont le visualiseur a besoin pour rendre** : terrain/masques/materials/placements/assets/manifest. Les overrides sont **baked** dans le terrain et les données visuelles exportées. Pas de code React Editor, pas de pinceaux, pas de besoin du source Azgaar, pas de base de données.

La V1 du SceneBundle peut éventuellement stocker un hash de provenance/paramètres, mais son viewer n'a pas besoin de disposer des strokes éditables.

## 8. Bornage de portée et ordre d'implémentation

**Ne pas construire tout en même temps.** Le viewer et le format SceneBundle doivent exister en premier, sinon l'éditeur risque de devenir inséparable du studio.

1. Terrain Azgaar + caméra + lecture des régions.
2. Matériaux + assets réels + bosquets, avec premières captures esthétiques.
3. Séparation du viewer/renderer et du modèle de scène (export préliminaire).
4. Éditeur V1 : pinceau végétation (famille/densité) + sol (palette/couleur), Undo/Redo, sauvegarde éditable.
5. Sculpture relief raise/lower/smooth ; flatten seulement si stable.
6. Export baked SceneBundle + rechargement lecteur autonome + tests de régression et navigation.

**Critère d'arrêt :** si la sculpture complique disproportionnellement le prototype ou crée des artefacts majeurs, continuer avec végétation + sol livrables, isoler relief en option expérimentale documentée. Ne pas sacrifier la portabilité ni la qualité du viewer pour atteindre une checklist.

## 9. Tests d'acceptation UX et techniques

- Je passe d'Explorer à Éditer sans perdre ma caméra.
- Je choisis « conifères », peins une zone, elle se transforme en un bosquet symbolique, pas en 500 arbres.
- Je choisis « cerisiers » (si modèle disponible), remplace localement le bosquet ; une zone voisine n'est pas affectée.
- Je peins une prairie plus ocre : l'effet n'affecte ni la mer ni les couleurs d'une région entière par erreur.
- Je rehausse légèrement une colline : l'effet est fluide, local, sans modifier le masque de régions.
- Chaque trait s'annule/rétablit en UNE opération. La navigation ne peint jamais accidentellement.
- Je sauvegarde le projet, recharge : les overrides sont identiques et encore éditables.
- J'exporte le SceneBundle, le recharge dans **un second viewer** : même relief, mêmes bosquets, même palette, mêmes IDs région et POI.
- Je régénère depuis la même source/seed/strokes : sortie visuellement identique.
- Une mauvaise hauteur, une palette absente, un modèle de cerisier introuvable ou un JSON incompatible produisent une erreur intelligible, pas une carte silencieusement corrompue.
- Rendu de nuit et rendu de jour de l'éditeur cohérents avec son application (sans ajouter d'effet de nuit au Monde lui-même).

## 10. Hors périmètre explicite
- Outils de sélection polygonale avancée, pinceaux basés sur des courbes vectorielles complexes, édition de frontières politiques, éditeur complet de routes/fleuves, arbres individuels draggable, simulation d'érosion temps réel, texture painting PBR, collab multiuser, historique infini cloud, génération IA d'assets.
- Importer l'éditeur dans Multitude V1 n'est **pas obligatoire**. L'intégration prévue porte d'abord sur le **viewer autonome** et le SceneBundle. Le studio artistique reste une application séparée.

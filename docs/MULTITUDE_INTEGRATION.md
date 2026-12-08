# Intégration future — aucune modification Multitude effectuée

Le studio reste une application locale séparée. Multitude pourra importer **uniquement `src/viewer/`**, `src/model.ts` et le loader `src/export/bundle.ts` avec ses helpers. React/ReactDOM, Three.js, R3F et Drei doivent être partagés et leurs versions compatibles avec l'hôte ; Zod, fast-png et fflate sont nécessaires au loader ZIP.

```tsx
import { WorldDioramaViewer } from './viewer/WorldDioramaViewer';
import { importSceneBundle } from './export/bundle';

const {scene, files} = importSceneBundle(zipBytes);
<WorldDioramaViewer
  scene={scene}
  assetFiles={files}
  selectedRegionId={azgaarId}
  onRegionHover={id => showPreview(id)}
  onRegionSelect={id => openLocation(mapping[scene.manifest.regionLayer][id])}
  onPoiSelect={(id, kind) => openPoiMapping(kind, id)}
/>
```

`mapping` est une correspondance explicite externe au bundle : `(sourceKind, sourceId) → Location.id`. Les IDs Azgaar restent numériques sous forme de chaînes ; `sourceKind` distingue état/province/bourg/marqueur. Aucune valeur Multitude n'est inventée.

Ajouter ultérieurement un mode `3D_DIORAMA` au **Space racine du Monde** seulement. Chargement lazy du renderer, fallback vers la représentation 2D existante en cas d'échec WebGL/import. Les fiches, relations parent/enfant et coordonnées canoniques des Locations restent inchangées. L'hôte détient sélection et panneau de fiche via callbacks, sans importer les pinceaux.

Le viewer accepte des données baked : aucune source Azgaar ni appel à un serveur distant. Les GLB viennent de `assetFiles`, pas de chemins réseau. Prévoir un état de chargement et une boundary React autour du Canvas. Au démontage, contrôles, géométries, matériaux/textures et buffers d'instances sont libérés. Tester montage/démontage dans le moteur hôte après intégration.

Le prototype `apps/reader/` constitue la preuve de consommation indépendante. Ce n'est pas une intégration Multitude. La validation artistique humaine et la mesure GPU sur matériel cible doivent précéder la décision de production.

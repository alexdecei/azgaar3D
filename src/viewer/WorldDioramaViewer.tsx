import {
  Canvas,
  useFrame,
  useThree,
  type ThreeEvent,
} from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import {
  useEffect,
  useLayoutEffect,
  useCallback,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Box3,
  Color,
  BufferGeometry,
  BufferAttribute,
  Float32BufferAttribute,
  DynamicDrawUsage,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  InstancedMesh,
  Matrix4,
  Vector3,
  MOUSE,
  SRGBColorSpace,
  ACESFilmicToneMapping,
  PCFSoftShadowMap,
  type Material,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type {
  AssetEntry,
  AssetFiles,
  Prop,
  SceneBundle,
  TerrainData,
  UV,
} from "../model";
import { detailTarget, heightAt, RegionIndex, regionAt, toUV } from "./spatial";
import { Settlements } from "./Settlements";
import { lineGeometry } from "./lineGeometry";
import { SurfaceMaterial } from "./SurfaceMaterial";
import { SurfaceLighting } from "./SurfaceLighting";
import { foliageSurface } from "./foliageSurface";
import { crimsonLeaves } from "./biomeMaterials";
import { RegionOverlay } from "./RegionOverlay";
import { ArtMaps } from "./ArtMaps";
import { coastalGeometry, coastalSampler, updateCoastalGeometry } from "./coastalGeometry";
export interface SurfaceEvent {
  uv: UV;
  event: ThreeEvent<PointerEvent>;
}
export interface WorldDioramaViewerProps {
  scene: SceneBundle;
  assetFiles: AssetFiles;
  selectedRegionId?: string | null;
  hoveredRegionId?: string | null;
  onRegionHover?: (id: string | null) => void;
  onRegionSelect?: (id: string) => void;
  onPoiSelect?: (id: string, kind?: "burg" | "marker") => void;
  onSurfaceDown?: (e: SurfaceEvent) => void;
  onSurfaceMove?: (e: SurfaceEvent) => void;
  onSurfaceUp?: (e: SurfaceEvent) => void;
  primaryNavigation?: boolean;
  selectable?: boolean;
  children?: ReactNode;
  revision?: number;
  view?: "world" | "west" | "detail" | "gallery";
  viewKey?: number;
  onStats?: (stats: {
    calls: number;
    triangles: number;
    fps: number;
    geometries: number;
    textures: number;
  }) => void;
  onError?: (message: string) => void;
}
function makeTerrain(t: TerrainData) {
  const g = new BufferGeometry(),
    positions = new Float32Array(t.nx * t.nz * 3),
    indices: number[] = [];
  for (let z = 0; z < t.nz; z++)
    for (let x = 0; x < t.nx; x++) {
      const i = z * t.nx + x;
      positions.set(
        [
          (x / (t.nx - 1) - 0.5) * t.width,
          t.heights[i],
          (z / (t.nz - 1) - 0.5) * t.depth,
        ],
        i * 3,
      );
      if (x < t.nx - 1 && z < t.nz - 1) {
        const j = i + t.nx;
        indices.push(i, j, i + 1, i + 1, j, j + 1);
      }
    }
  g.setAttribute(
    "position",
    new Float32BufferAttribute(positions, 3).setUsage(DynamicDrawUsage),
  );
  g.setAttribute(
    "color",
    new Float32BufferAttribute(t.colors, 3).setUsage(DynamicDrawUsage),
  );
  g.setIndex(indices);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}
function Terrain({ scene, revision = 0, ...props }: WorldDioramaViewerProps) {
  const t = scene.terrain;
  const geometry = useMemo(
    () => scene.manifest.style?.surface?.artStyle ? coastalGeometry(scene) : makeTerrain(t),
    [t.nx, t.nz, t.width, t.depth, scene.regions, !!scene.manifest.style?.surface?.artStyle],
  );
  const invalidate = useThree((s) => s.invalidate);
  const index = useMemo(() => new RegionIndex(scene.regions), [scene.regions]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => {
    if (geometry.userData.coastalVertices) { updateCoastalGeometry(geometry, t); invalidate(); return; }
    const pos = geometry.getAttribute("position") as BufferAttribute,
      col = geometry.getAttribute("color") as BufferAttribute;
    let lo = Infinity,
      hi = -1,
      heightChanged = false;
    const highlight = props.selectedRegionId
      ? scene.manifest.regionCatalog.find(
          (r) => r.sourceId === props.selectedRegionId,
        )?.maskIndex
      : undefined;
    for (let i = 0; i < t.heights.length; i++) {
      if (pos.getY(i) !== Math.fround(t.heights[i])) {
        pos.setY(i, t.heights[i]);
        heightChanged = true;
        lo = Math.min(lo, i);
        hi = Math.max(hi, i);
      }
      const selected = highlight !== undefined && t.regionMask[i] === highlight;
      for (let k = 0; k < 3; k++) {
        const val = t.colors[i * 3 + k] * (selected ? 1.15 : 1);
        if (col.array[i * 3 + k] !== Math.fround(val)) {
          col.array[i * 3 + k] = val;
          lo = Math.min(lo, i);
          hi = Math.max(hi, i);
        }
      }
    }
    if (hi >= 0) {
      pos.clearUpdateRanges();
      col.clearUpdateRanges();
      pos.addUpdateRange(lo * 3, (hi - lo + 1) * 3);
      col.addUpdateRange(lo * 3, (hi - lo + 1) * 3);
      pos.needsUpdate = true;
      col.needsUpdate = true;
      if (heightChanged) {
        geometry.computeVertexNormals();
        geometry.computeBoundingSphere();
      }
      invalidate();
    }
  }, [
    t,
    revision,
    props.selectedRegionId,
    geometry,
    scene.manifest.regionCatalog,
    invalidate,
  ]);
  const evt = (event: ThreeEvent<PointerEvent>): SurfaceEvent => ({
    uv: toUV(event.point.x, event.point.z, t),
    event,
  });
  return (
    <mesh
      name="terrain"
      geometry={geometry}
      receiveShadow
      castShadow
      onPointerDown={(e) => props.onSurfaceDown?.(evt(e))}
      onPointerMove={(e) => {
        const v = evt(e);
        props.onSurfaceMove?.(v);
        if (props.selectable !== false)
          props.onRegionHover?.(regionAt(scene, index, v.uv.u, v.uv.v));
      }}
      onPointerUp={(e) => props.onSurfaceUp?.(evt(e))}
      onPointerOut={() => props.onRegionHover?.(null)}
      onClick={(e) => {
        if (props.selectable === false || e.delta > 4) return;
        const uv = toUV(e.point.x, e.point.z, t),
          id = regionAt(scene, index, uv.u, uv.v);
        if (id) props.onRegionSelect?.(id);
      }}
    >
      {scene.manifest.style?.surface ? <SurfaceMaterial scene={scene} settings={scene.manifest.style.surface} revision={revision} selectedRegionId={props.selectedRegionId} /> : <meshStandardMaterial
        key={String(scene.manifest.style?.flatShading ?? false)}
        vertexColors roughness={1} metalness={0}
        flatShading={scene.manifest.style?.flatShading ?? false}
      />}
    </mesh>
  );
}
type Part = { geometry: BufferGeometry; material: Material | Material[] };
function disposeParts(parts: Part[]) {
  for (const p of parts) {
    p.geometry.dispose();
    for (const m of Array.isArray(p.material) ? p.material : [p.material]) {
      for (const value of Object.values(m))
        if (value && typeof value === "object" && "isTexture" in value)
          (value as { dispose: () => void }).dispose();
      m.dispose();
    }
  }
}
async function loadParts(
  bytes: Uint8Array,
  asset: AssetEntry,
): Promise<Part[]> {
  const gltf = await new GLTFLoader().parseAsync(bytes.slice().buffer, "");
  const root = gltf.scene;
  root.updateMatrixWorld(true);
  const box = new Box3().setFromObject(root),
    center = box.getCenter(new Vector3()),
    size = box.getSize(new Vector3()),
    scale = asset.height / Math.max(0.001, size.y),
    normalization = new Matrix4()
      .makeScale(scale, scale, scale)
      .multiply(
        new Matrix4().makeTranslation(-center.x, -box.min.y, -center.z),
      );
  const parts: Part[] = [];
  root.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const geometry = o.geometry
      .clone()
      .applyMatrix4(
        new Matrix4().multiplyMatrices(normalization, o.matrixWorld),
      );
    const materials = (
      Array.isArray(o.material) ? o.material : [o.material]
    ).map((m) => {
      const c = m.clone();
      if (c instanceof MeshStandardMaterial) {
        c.roughness = 1;
        c.metalness = 0;
        if (asset.materials?.[m.name]) c.color.set(asset.materials[m.name]);
        if (asset.saturation !== undefined && asset.saturation < 1) {
          const amount = asset.saturation.toFixed(4);
          c.onBeforeCompile = (shader) => {
            shader.fragmentShader = shader.fragmentShader.replace(
              "#include <map_fragment>",
              `#include <map_fragment>\nfloat atlasLuma = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));\ndiffuseColor.rgb = mix(vec3(atlasLuma), diffuseColor.rgb, ${amount});`,
            );
          };
          c.customProgramCacheKey = () => `atlas-pastoral-${amount}`;
        }
        if (asset.foliage) {
          const saturation = asset.foliage.saturation.toFixed(4),
            brightness = asset.foliage.brightness.toFixed(4);
          c.onBeforeCompile = (shader) => {
            shader.fragmentShader = shader.fragmentShader.replace(
              "#include <map_fragment>",
              `#include <map_fragment>
float leafMask=smoothstep(0.01,0.06,diffuseColor.g-max(diffuseColor.r,diffuseColor.b)*1.15);
float leafLuma=dot(diffuseColor.rgb,vec3(0.2126,0.7152,0.0722));
vec3 leafColor=mix(vec3(leafLuma),diffuseColor.rgb,${saturation})*${brightness};
diffuseColor.rgb=mix(diffuseColor.rgb,leafColor,leafMask);`,
            );
          };
          c.customProgramCacheKey = () =>
            `atlas-leaves-${saturation}-${brightness}`;
        }
      }
      return c;
    });
    parts.push({
      geometry,
      material: materials.length === 1 ? materials[0] : materials,
    });
  });
  root.traverse((o) => {
    if (o instanceof Mesh) {
      o.geometry.dispose();
      for (const m of Array.isArray(o.material) ? o.material : [o.material])
        m.dispose();
    }
  });
  return parts;
}
function Instances({
  part,
  props,
  revision,
  ground,
  canopy = false,
  shadow = true,
  onPick,
}: {
  onPick?: (id:string)=>void;
  canopy?: boolean;
  shadow?: boolean;
  ground?: (p: Prop) => number;
  part: Part;
  props: Prop[];
  revision: number;
}) {
  const ref = useRef<InstancedMesh | null>(null),
    invalidate = useThree((s) => s.invalidate);
  const attach = useCallback((mesh: InstancedMesh | null) => {
    if (ref.current && ref.current !== mesh) ref.current.dispose();
    ref.current = mesh;
  }, []);
  const update = useCallback(
    (mesh: InstancedMesh) => {
      const dummy = new Object3D();
      props.forEach((p, i) => {
        dummy.position.set(p.position[0], ground ? ground(p) : p.position[1], p.position[2]);
        dummy.rotation.set(0, p.rotation, 0);
        dummy.scale.set(p.scale * (canopy ? 1.25 : 1), p.scale * (canopy ? .82 : 1), p.scale * (canopy ? 1.25 : 1));
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      invalidate();
    },
    [props, revision, ground, canopy, invalidate],
  );
  useLayoutEffect(() => {
    if (ref.current) update(ref.current);
  }, [update]);
  // R3F can reconstruct an object when its geometry/count args change without
  // remounting this React component. onUpdate also fills the replacement's matrices.
  return (
    <instancedMesh
      ref={attach}
      onUpdate={update}
      onClick={onPick ? e=>{if(e.delta>4||e.instanceId===undefined)return;const id=props[e.instanceId]?.locationId;if(id){e.stopPropagation();onPick(id);}} : undefined}
      args={[part.geometry, part.material, props.length]}
      castShadow={shadow}
      receiveShadow
      frustumCulled={false}
      dispose={null}
    />
  );
}
function AssetInstances({
  asset,
  bytes,
  props,
  revision,
  onError,
  surface,
  ground,
  onPick,
}: {
  onPick?: (id:string)=>void;
  ground?: (p: Prop) => number;
  asset: AssetEntry;
  bytes?: Uint8Array;
  props: Prop[];
  revision: number;
  onError?: WorldDioramaViewerProps["onError"];
  surface?: NonNullable<SceneBundle["manifest"]["style"]>["surface"];
}) {
  const [parts, setParts] = useState<Part[]>([]);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (asset.category === "conifer" || asset.category === "broadleaf") {
      for (const part of parts) for (const material of Array.isArray(part.material) ? part.material : [part.material])
        if (material instanceof MeshStandardMaterial) { if(asset.biomes?.includes("crimson")) crimsonLeaves(material); foliageSurface(material, surface?.foliage, asset.height, !!surface?.artStyle && !asset.biomes, !!asset.biomes); }
      invalidate();
    }
    for (const part of parts) for (const material of Array.isArray(part.material) ? part.material : [part.material])
      if (material instanceof MeshStandardMaterial) { material.roughness = surface?.assetRoughness ?? 1; material.envMapIntensity = surface?.artStyle ? .8 : 1; }
  }, [parts, surface?.foliage, surface?.artStyle, surface?.assetRoughness, asset.category, asset.height, invalidate]);
  useEffect(() => {
    let cancelled = false,
      loaded: Part[] = [];
    if (!bytes) {
      onError?.(`Asset absent : ${asset.label}`);
      return;
    }
    void loadParts(bytes, asset)
      .then((p) => {
        if (cancelled) {
          disposeParts(p);
          return;
        }
        loaded = p;
        setParts(p);
        invalidate();
      })
      .catch((e) => onError?.(`Modèle ${asset.label} : ${String(e)}`));
    return () => {
      cancelled = true;
      disposeParts(loaded);
    };
  }, [bytes, asset.path, asset.height, invalidate]);
  return (
    <group name={`asset:${asset.id}`}>
      {parts.map((p, i) => (
        <Instances
          key={`${i}-${props.length}`}
          part={p}
          props={props}
          revision={revision}
          ground={ground}
          onPick={onPick}
          shadow={!asset.biomes?.includes("crimson")}
          canopy={!asset.biomes && !!surface?.artStyle && (asset.category === "conifer" || asset.category === "broadleaf")}
        />
      ))}
    </group>
  );
}
function Lines({ scene, revision }: { scene: SceneBundle; revision: number }) {
  const regions = useMemo(() => new RegionIndex(scene.regions), [scene.regions]);
  const ground = useMemo(() => scene.manifest.style?.surface?.artStyle ? coastalSampler(scene, regions) : (u: number, v: number) => heightAt(scene.terrain, u, v), [scene.terrain, regions, scene.manifest.style?.surface?.artStyle]);
  const riverColor = useMemo(() => scene.manifest.style?.surface
    ? new Color(scene.manifest.style.surface.waterColor).lerp(new Color("#9bd7df"), .65)
    : (scene.manifest.style?.water?.riverColor ?? "#78bbc9"),
  [scene.manifest.style?.surface?.waterColor, scene.manifest.style?.water?.riverColor]);
  const geometries = useMemo(
    () => [lineGeometry(scene.lines.filter(l => l.kind === "river"), scene.terrain, scene.manifest.style?.surface?.artStyle ? (u, v) => !!regions.find(u, v) : undefined), lineGeometry(scene.lines.filter(l => l.kind === "road"), scene.terrain, scene.manifest.style?.surface?.artStyle ? (u, v) => !!regions.find(u, v) : undefined)],
    [scene.lines, regions, scene.manifest.style?.surface?.artStyle],
  );
  useEffect(() => {
    for (const geo of geometries) {
      const p = geo.getAttribute("position") as BufferAttribute;
      let lo = Infinity,
        hi = -1;
      for (let i = 0; i < p.count; i++) {
        const uv = toUV(p.getX(i), p.getZ(i), scene.terrain),
          y = Math.fround(
            Math.max(0.04, ground(uv.u, uv.v)) + 0.045,
          );
        if (p.getY(i) !== y) {
          p.setY(i, y);
          lo = Math.min(lo, i);
          hi = Math.max(hi, i);
        }
      }
      if (hi >= 0) {
        p.clearUpdateRanges();
        p.addUpdateRange(lo * 3, (hi - lo + 1) * 3);
        p.needsUpdate = true;
        geo.computeVertexNormals();
      }
    }
  }, [scene.terrain, revision, geometries, ground]);
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);
  return (
    <>
      {geometries.map((g, i) => (
        <mesh geometry={g} key={i} receiveShadow>
          <meshStandardMaterial
            color={i ? "#ad986c" : riverColor}
            roughness={i ? 1 : Math.max(.65, scene.manifest.style?.surface?.waterRoughness ?? 1)}
            polygonOffset
            polygonOffsetFactor={-1}
          />
        </mesh>
      ))}
    </>
  );
}
function Ocean({ scene }: { scene: SceneBundle }) {
  const t = scene.terrain;
  const geometry = useMemo(() => {
    if (!t.oceanColors || scene.manifest.style?.surface) return undefined;
    const g = new BufferGeometry(), positions: number[] = [], indices: number[] = [];
    for (let z = 0; z < t.nz; z++) for (let x = 0; x < t.nx; x++) {
      const i = z * t.nx + x;
      positions.push((x / (t.nx - 1) - .5) * t.width, -.025, (z / (t.nz - 1) - .5) * t.depth);
      if (x < t.nx - 1 && z < t.nz - 1) indices.push(i, i + t.nx, i + 1, i + 1, i + t.nx, i + t.nx + 1);
    }
    g.setAttribute("position", new Float32BufferAttribute(positions, 3));
    g.setAttribute("color", new Float32BufferAttribute(t.oceanColors, 3));
    g.setIndex(indices); g.computeVertexNormals();
    return g;
  }, [t.nx, t.nz, t.width, t.depth, t.oceanColors, !!scene.manifest.style?.surface]);
  useEffect(() => () => geometry?.dispose(), [geometry]);
  if (scene.manifest.style?.surface) return <mesh name="ocean" rotation={[-Math.PI / 2, 0, 0]} position={[0, -.025, 0]} receiveShadow>
    <planeGeometry args={[t.width, t.depth]} />
    <SurfaceMaterial scene={scene} settings={scene.manifest.style.surface} water />
  </mesh>;
  return geometry ? (
    <mesh name="ocean" geometry={geometry} receiveShadow>
      <meshStandardMaterial vertexColors roughness={scene.manifest.style?.water?.roughness ?? .98} metalness={0} />
    </mesh>
  ) : (
    <mesh name="ocean" rotation={[-Math.PI / 2, 0, 0]} position={[0, -.025, 0]} receiveShadow>
      <planeGeometry args={[t.width, t.depth]} />
      <meshStandardMaterial color="#76a7b1" roughness={.98} />
    </mesh>
  );
}
function Lakes({ scene, revision }: { scene: SceneBundle; revision?: number }) {
  const terrain = scene.terrain, water = scene.manifest.style?.water;
  const geometry = useMemo(() => {
    const positions: number[] = [],
      indices: number[] = [];
    for (const patch of terrain.waterPatches ?? []) {
      const start = positions.length / 3;
      for (const p of patch.points) positions.push(...p);
      for (let i = 1; i < patch.points.length - 1; i++)
        indices.push(start, start + i + 1, start + i);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(positions, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }, [terrain.waterPatches]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} receiveShadow>
      {scene.manifest.style?.surface ? <SurfaceMaterial scene={scene} settings={scene.manifest.style.surface} water doubleSided revision={revision} /> :
        <meshStandardMaterial color={water?.lakeColor ?? "#76a7b1"} roughness={water?.roughness ?? .98} side={2} />}
    </mesh>
  );
}
function Pois({
  scene,
  onSelect,
}: {
  scene: SceneBundle;
  onSelect?: WorldDioramaViewerProps["onPoiSelect"];
}) {
  return (
    <>
      {scene.locations
        .filter((p) => p.capital)
        .map((p) => (
          <mesh
            key={p.sourceKind + p.sourceId}
            position={p.position}
            onClick={(e) => {
              e.stopPropagation();
              onSelect?.(p.sourceId, p.sourceKind);
            }}
          >
            <octahedronGeometry args={[0.17, 0]} />
            <meshStandardMaterial color="#ede6c9" roughness={1} />
          </mesh>
        ))}
    </>
  );
}
function Camera({
  scene,
  primaryNavigation,
  view,
  viewKey,
}: {
  scene: SceneBundle;
  primaryNavigation: boolean;
  view?: WorldDioramaViewerProps["view"];
  viewKey?: number;
}) {
  const controls = useRef<React.ComponentRef<typeof OrbitControls>>(null),
    camera = useThree((s) => s.camera),
    invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const focus=(view === "west" || view === undefined) ? scene.manifest.cameraFocus : undefined;
    const target = new Vector3(...(focus ?? scene.manifest.cameraDefaults).target);
    if(focus) camera.position.set(...focus.position);
    else if (view === "detail") {
      const p = detailTarget(scene.props, scene.manifest.bounds.verticalScale * 0.55);
      if (p) target.set(...p.position);
      const cx = Math.max(
          -scene.terrain.width / 2,
          Math.min(scene.terrain.width / 2, target.x + 6),
        ),
        cz = Math.max(
          -scene.terrain.depth / 2,
          Math.min(scene.terrain.depth / 2, target.z + 12),
        );
      camera.position.set(
        cx,
        Math.max(
          target.y + 12,
          heightAt(
            scene.terrain,
            cx / scene.terrain.width + 0.5,
            cz / scene.terrain.depth + 0.5,
          ) + 7,
        ),
        cz,
      );
    } else if (view === "gallery") {
      target.set(0, 0, 0);
      camera.position.set(0, 16, 20);
    } else camera.position.set(...scene.manifest.cameraDefaults.position);
    camera.lookAt(target);
    if (controls.current) {
      controls.current.target.copy(target);
      controls.current.update();
    }
    invalidate();
  }, [view, viewKey, scene.manifest.source.sha256, camera, invalidate]);
  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.1}
      minDistance={4}
      maxDistance={160}
      minPolarAngle={0.13}
      maxPolarAngle={Math.PI * 0.47}
      mouseButtons={{
        LEFT: primaryNavigation ? MOUSE.PAN : (undefined as unknown as MOUSE),
        RIGHT: MOUSE.ROTATE,
        MIDDLE: MOUSE.DOLLY,
      }}
    />
  );
}
function Stats({ onStats }: Pick<WorldDioramaViewerProps, "onStats">) {
  const gl = useThree((s) => s.gl),
    last = useRef(0);
  useFrame(() => {
    const now = performance.now();
    if (now - last.current > 1200) {
      last.current = now;
      queueMicrotask(() =>
        onStats?.({
          calls: gl.info.render.calls,
          triangles: gl.info.render.triangles,
          fps: 0,
          geometries: gl.info.memory.geometries,
          textures: gl.info.memory.textures,
        }),
      );
    }
  });
  return null;
}
export function WorldDioramaViewer(props: WorldDioramaViewerProps) {
  const { scene, assetFiles, revision = 0 } = props;
  const ground = useMemo(() => {
    if (!scene.manifest.style?.surface?.artStyle) return undefined;
    const sample = coastalSampler(scene, new RegionIndex(scene.regions)), t = scene.terrain;
    return (p: Prop) => {
      const u = p.position[0] / t.width + .5, v = p.position[2] / t.depth + .5;
      return p.position[1] + sample(u, v) - heightAt(t, u, v);
    };
  }, [scene.terrain, scene.regions, scene.manifest.style?.surface?.artStyle]);
  const byAsset = useMemo(
    () =>
      new Map(
        scene.manifest.assets.map((a) => [
          a.id,
          scene.props.filter((p) => p.assetId === a.id),
        ]),
      ),
    [scene.props, scene.manifest.assets, revision],
  );
  return (
    <Canvas
      frameloop="demand"
      shadows
      dpr={[1, 1.7]}
      camera={{
        position: scene.manifest.cameraDefaults.position,
        fov: 39,
        near: 0.1,
        far: 600,
      }}
      gl={{ antialias: true, preserveDrawingBuffer: true }}
      onCreated={({ gl }) => {
        gl.outputColorSpace = SRGBColorSpace;
        gl.toneMapping = ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.02;
        gl.shadowMap.type = PCFSoftShadowMap;
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <ArtMaps scene={scene} revision={revision}>
      <color attach="background" args={["#e9ede6"]} />
      <fog attach="fog" args={["#e9ede6", 135, 290]} />
      {scene.manifest.style?.surface && <SurfaceLighting settings={scene.manifest.style.surface} />}
      <ambientLight intensity={scene.manifest.style?.surface?.artStyle ? .13 : scene.manifest.style?.surface ? .28 : .4} />
      <hemisphereLight args={scene.manifest.style?.surface?.artStyle ? ["#d9ecff", "#344e65", .5] : ["#fff8e5", "#91a394", scene.manifest.style?.surface ? .65 : .85]} />
      <directionalLight
        position={scene.manifest.style?.surface?.artStyle ? [-38, 48, -22] : [-35, 65, 30]}
        color={scene.manifest.style?.surface?.artStyle ? "#ffe5b8" : "#ffffff"}
        intensity={scene.manifest.style?.surface?.sunlight ?? 1.8}
        castShadow
        shadow-intensity={scene.manifest.style?.surface?.artStyle ? .58 : 1}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-64}
        shadow-camera-right={64}
        shadow-camera-top={55}
        shadow-camera-bottom={-55}
        shadow-camera-near={1}
        shadow-camera-far={180}
        shadow-bias={-0.0006}
        shadow-normalBias={0.08}
      />
      {scene.manifest.style?.surface?.artStyle && <directionalLight position={[30, 25, 40]} intensity={.45} color="#b3d9ff" />}
      <Ocean scene={scene} />
      <mesh position={[0, -1.5, 0]} receiveShadow>
        <boxGeometry args={[scene.terrain.width, 2.3, scene.terrain.depth]} />
        <meshStandardMaterial color="#a1a696" roughness={1} />
      </mesh>
      <Terrain {...props} />
      <RegionOverlay scene={scene} revision={revision} hovered={props.hoveredRegionId} selected={props.selectedRegionId} />
      <Lakes scene={scene} revision={revision} />
      <Lines scene={scene} revision={revision} />
      {scene.manifest.assets
        .filter((asset) => (byAsset.get(asset.id)?.length ?? 0) > 0)
        .map((asset) => (
          <AssetInstances
            key={asset.id}
            asset={asset}
            bytes={assetFiles[asset.path]}
            props={byAsset.get(asset.id) ?? []}
            revision={revision}
            onError={props.onError}
            onPick={props.selectable === false ? undefined : id=>props.onPoiSelect?.(id,"burg")}
            surface={scene.manifest.style?.surface}
            ground={ground}
          />
        ))}
      {(scene.manifest.style?.settlementStyle === "none" || scene.manifest.style?.settlementStyle === "medieval") ? null : scene.manifest.style?.settlementStyle === "cartographic" ? (
        <Settlements scene={scene} revision={revision}
          onSelect={props.selectable === false ? undefined : props.onPoiSelect} />
      ) : (
        <Pois scene={scene} onSelect={props.selectable === false ? undefined : props.onPoiSelect} />
      )}
      <Camera
        scene={scene}
        primaryNavigation={props.primaryNavigation !== false}
        view={props.view}
        viewKey={props.viewKey}
      />
      <Stats onStats={props.onStats} />
      {props.children}
      </ArtMaps>
    </Canvas>
  );
}

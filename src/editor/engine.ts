import { Color } from "three";
import type { PaintStroke, Prop, SceneBundle, TerrainData, UV } from "../model";
import { RegionIndex } from "../viewer/spatial";

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

// Reconstructible working cache only. Baked SceneBundles keep visible props; projects
// keep strokes, whose replay rebuilds these candidates (including steep-slope ones).
const vegetationCandidates = new WeakMap<SceneBundle, Map<string, Prop>>();
const regionIndices = new WeakMap<SceneBundle, RegionIndex>();

function fixedProp(scene: SceneBundle, prop: Prop): boolean {
  const a=scene.manifest.assets.find(a=>a.id===prop.assetId);
  return a?.category==="rock" || (!!a?.role && a.role!=="nature");
}
function candidatesFor(scene: SceneBundle): Map<string, Prop> {
  let candidates = vegetationCandidates.get(scene);
  if (!candidates) {
    candidates = new Map(
      scene.props
        .filter(
          (p) =>
            !fixedProp(scene,p),
        )
        .map((prop) => [prop.id, prop]),
    );
    vegetationCandidates.set(scene, candidates);
  }
  return candidates;
}

/** Use this instead of structuredClone when cloning a live editable working scene. */
export function cloneEditableScene(scene: SceneBundle): SceneBundle {
  const result = structuredClone(scene);
  const candidates = structuredClone([...candidatesFor(scene).values()]);
  vegetationCandidates.set(
    result,
    new Map(candidates.map((prop) => [prop.id, prop])),
  );
  // Visible props must reference the new cache, never the original working scene.
  result.props = result.props.map(
    (prop) => vegetationCandidates.get(result)!.get(prop.id) ?? prop,
  );
  return result;
}

/** Radius is relative to world width; v is corrected for the source aspect ratio. */
export function brushDistance(a: UV, b: UV, aspect: number): number {
  return Math.hypot(a.u - b.u, (a.v - b.v) * aspect);
}

/** New dabs only: excludes from and includes to. Persist these dabs for exact replay. */
export function interpolatePoints(
  from: UV,
  to: UV,
  radiusUV: number,
  aspect: number,
): UV[] {
  const distance = brushDistance(from, to, aspect);
  if (distance < 1e-10) return [];
  const steps = Math.max(
    1,
    Math.ceil(distance / Math.max(radiusUV * 0.22, 0.0001)),
  );
  return Array.from({ length: steps }, (_, i) => {
    const t = (i + 1) / steps;
    return { u: from.u + (to.u - from.u) * t, v: from.v + (to.v - from.v) * t };
  });
}

/** Resamples an entire path at fixed arc-length intervals, independent of event segmentation. */
export function sampleStrokePath(
  points: UV[],
  radiusUV: number,
  aspect: number,
): UV[] {
  if (!points.length) return [];
  const result: UV[] = [{ ...points[0] }];
  const spacing = Math.max(radiusUV * 0.22, 0.0001);
  let carried = 0;
  for (let i = 1; i < points.length; i++) {
    const start = points[i - 1];
    const end = points[i];
    const distance = brushDistance(start, end, aspect);
    if (distance < 1e-10) continue;
    let along = spacing - carried;
    while (along <= distance + 1e-10) {
      const t = Math.min(1, along / distance);
      result.push({
        u: start.u + (end.u - start.u) * t,
        v: start.v + (end.v - start.v) * t,
      });
      along += spacing;
    }
    carried = distance - (along - spacing);
  }
  const last = points[points.length - 1];
  if (brushDistance(result[result.length - 1], last, aspect) > 1e-8)
    result.push({ ...last });
  return result;
}

export function sampleHeight(
  terrain: TerrainData,
  u: number,
  v: number,
): number {
  const x = clamp(u, 0, 1) * (terrain.nx - 1);
  const z = clamp(v, 0, 1) * (terrain.nz - 1);
  const x0 = Math.floor(x),
    z0 = Math.floor(z);
  const x1 = Math.min(x0 + 1, terrain.nx - 1),
    z1 = Math.min(z0 + 1, terrain.nz - 1);
  const tx = x - x0,
    tz = z - z0;
  return (
    (terrain.heights[z0 * terrain.nx + x0] * (1 - tx) +
      terrain.heights[z0 * terrain.nx + x1] * tx) *
      (1 - tz) +
    (terrain.heights[z1 * terrain.nx + x0] * (1 - tx) +
      terrain.heights[z1 * terrain.nx + x1] * tx) *
      tz
  );
}

function worldUV(terrain: TerrainData, position: [number, number, number]): UV {
  return {
    u: position[0] / terrain.width + 0.5,
    v: position[2] / terrain.depth + 0.5,
  };
}

function falloff(distance: number, stroke: PaintStroke): number {
  if (distance >= stroke.radiusUV) return 0;
  const r = distance / stroke.radiusUV;
  if (r <= stroke.hardness || stroke.hardness === 1) return stroke.strength;
  const t = (r - stroke.hardness) / (1 - stroke.hardness);
  return stroke.strength * (1 - t * t * (3 - 2 * t));
}

function safeLand(terrain: TerrainData, x: number, z: number): boolean {
  if (x < 1 || z < 1 || x >= terrain.nx - 1 || z >= terrain.nz - 1)
    return false;
  // Lock the coast and one neighbouring ring, including diagonal cells.
  for (let dz = -1; dz <= 1; dz++)
    for (let dx = -1; dx <= 1; dx++) {
      if (!terrain.land[(z + dz) * terrain.nx + x + dx]) return false;
    }
  return true;
}

function hash(value: string, seed: number): number {
  let h = seed | 0;
  for (let i = 0; i < value.length; i++)
    h = Math.imul(h ^ value.charCodeAt(i), 16777619);
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

function treeAllowed(
  scene: SceneBundle,
  u: number,
  v: number,
  checkSlope = true,
  category?: string,
): boolean {
  const t = scene.terrain;
  const x = Math.round(u * (t.nx - 1)),
    z = Math.round(v * (t.nz - 1));
  // Match the generator's siting mask. Sculpting uses a stricter diagonal coast
  // lock, which must not silently remove unchanged coastal trees on reset.
  if (x < 1 || z < 1 || x >= t.nx - 1 || z >= t.nz - 1) return false;
  const index = z * t.nx + x;
  if (
    ![index, index - 1, index + 1, index - t.nx, index + t.nx].every(
      (i) => t.land[i],
    )
  )
    return false;
  const dx = t.width / (t.nx - 1),
    dz = t.depth / (t.nz - 1);
  const slopeX =
    (t.heights[z * t.nx + x + 1] - t.heights[z * t.nx + x - 1]) / (2 * dx);
  const slopeZ =
    (t.heights[(z + 1) * t.nx + x] - t.heights[(z - 1) * t.nx + x]) / (2 * dz);
  const zones = !!scene.manifest.style?.biomeStyle, compact = scene.manifest.style?.forestStyle === "compact",
    continuous = compact || scene.manifest.style?.forestStyle === "continuous",
    smallAccent = compact && (category === "bush" || category === "grass");
  if (continuous) {
    let regions = regionIndices.get(scene);
    if (!regions) { regions = new RegionIndex(scene.regions); regionIndices.set(scene, regions); }
    const region=regions.find(u,v); if(!region)return false;
    const amazon=scene.manifest.style?.landscapeReports?.find(r=>r.kind==="amazon"&&r.stateId===region.stateId);
    if(checkSlope&&amazon&&(category==="broadleaf"||category==="conifer")&&(sampleHeight(t,u,v)>=(amazon.mountainHeight??1.4)||Math.hypot(slopeX,slopeZ)>(amazon.mountainSlope??.75)))return false;
  }
  if (continuous && !zones && !smallAccent && [-1, 0, 1].some(dz => [-1, 0, 1].some(dx => !t.land[index + dz * t.nx + dx]))) return false;
  if (checkSlope && Math.hypot(slopeX, slopeZ) > (zones ? 1.1 : smallAccent ? .9 : continuous ? .85 : 1.25)) return false;
  const wx = (u - 0.5) * t.width,
    wz = (v - 0.5) * t.depth;
  return !scene.locations.some(
    (p) => Math.hypot(p.position[0] - wx, p.position[2] - wz) < (zones ? (p.capital ? .4 : .2) : smallAccent ? (p.capital ? .35 : .18) : continuous ? (p.capital ? .55 : .30) : t.width * 0.008),
  );
}

function projectCandidates(
  scene: SceneBundle,
  point: UV,
  radiusUV: number,
): void {
  const t = scene.terrain,
    aspect = t.depth / t.width;
  const candidates = candidatesFor(scene);
  const visible = new Map(
    scene.props
      .filter(
        (prop) =>
          candidates.has(prop.id) ||
          fixedProp(scene,prop),
      )
      .map((prop) => [prop.id, prop]),
  );
  for (const prop of candidates.values()) {
    const uv = worldUV(t, prop.position);
    if (brushDistance(uv, point, aspect) > radiusUV) continue;
    prop.position[1] =
      sampleHeight(t, uv.u, uv.v) +
      (scene.manifest.assets.find((a) => a.id === prop.assetId)?.groundOffset ??
        0) *
        prop.scale;
    if (treeAllowed(scene, uv.u, uv.v, true, scene.manifest.assets.find(a => a.id === prop.assetId)?.category)) visible.set(prop.id, prop);
    else visible.delete(prop.id);
  }
  for (const prop of visible.values()) {
    if (candidates.has(prop.id)) continue;
    const uv = worldUV(t, prop.position);
    if (brushDistance(uv, point, aspect) <= radiusUV)
      prop.position[1] =
        sampleHeight(t, uv.u, uv.v) +
        (scene.manifest.assets.find((a) => a.id === prop.assetId)
          ?.groundOffset ?? 0) *
          prop.scale;
  }
  scene.props = [...visible.values()].sort((a, b) => a.id.localeCompare(b.id));
}

function paintVegetation(
  scene: SceneBundle,
  base: SceneBundle,
  stroke: PaintStroke,
  point: UV,
): void {
  const t = scene.terrain,
    aspect = t.depth / t.width;
  const candidates = candidatesFor(scene);
  const influence = (prop: Prop) =>
    falloff(brushDistance(worldUV(t, prop.position), point, aspect), stroke);
  const affected = (prop: Prop) =>
    !fixedProp(scene,prop) && influence(prop) > hash(prop.id, stroke.seed ^ 0x134728);
  if (stroke.action === "erase") {
    const existing = new Map(
      [...candidates.values()]
        .filter((p) => !affected(p))
        .map((p) => [p.id, p]),
    );
    for (const prop of base.props) {
      const uv = worldUV(t, prop.position);
      if (!affected(prop) || !treeAllowed(scene, uv.u, uv.v, false, scene.manifest.assets.find(a => a.id === prop.assetId)?.category)) continue;
      const restored = structuredClone(prop);
      restored.position[1] = sampleHeight(t, uv.u, uv.v);
      existing.set(restored.id, restored);
    }
    vegetationCandidates.set(scene, existing);
    projectCandidates(scene, point, stroke.radiusUV);
    return;
  }
  if (stroke.action !== "paint")
    throw new Error("Action de végétation non prise en charge.");
  const family = stroke.family;
  if (!family || !scene.manifest.assets.some((a) => a.id === family))
    throw new Error(
      "Cette famille végétale ne possède aucun modèle disponible.",
    );
  const retained = new Map(
    [...candidates.values()].filter((p) => !affected(p)).map((p) => [p.id, p]),
  );
  const density = stroke.density ?? 0.5;
  if (density > 0) {
    const spacing = scene.manifest.assets.find(a=>a.id===family)?.purpose === "amazon-canopy" ? .18 / t.width : scene.manifest.style?.treeSpacing
      ? scene.manifest.style.treeSpacing / t.width
      : 0.018;
    const minX = Math.floor((point.u - stroke.radiusUV) / spacing) - 1;
    const maxX = Math.ceil((point.u + stroke.radiusUV) / spacing) + 1;
    const minZ = Math.floor((point.v * aspect - stroke.radiusUV) / spacing) - 1;
    const maxZ = Math.ceil((point.v * aspect + stroke.radiusUV) / spacing) + 1;
    for (let z = minZ; z <= maxZ; z++)
      for (let x = minX; x <= maxX; x++) {
        const id = `paint-${x}-${z}`;
        const u =
          (x + 0.25 + hash(`${id}-x`, scene.manifest.generationSeed) * 0.5) *
          spacing;
        const v =
          ((z + 0.25 + hash(`${id}-z`, scene.manifest.generationSeed) * 0.5) *
            spacing) /
          aspect;
        if (u <= 0 || u >= 1 || v <= 0 || v >= 1) continue;
        if (
          hash(id, stroke.seed ^ 0x134728) >=
          falloff(brushDistance({ u, v }, point, aspect), stroke)
        )
          continue;
        // Keep an artist's family choice on steep land as a hidden candidate. A later
        // height correction can reveal it; water/POI exclusions remain unconditional.
        if (
          hash(id, scene.manifest.generationSeed ^ 0x32483) >= density ||
          !treeAllowed(scene, u, v, false, scene.manifest.assets.find(a => a.id === family)?.category)
        )
          continue;
        retained.set(id, {
          id,
          assetId: (() => {
            const pool = scene.manifest.assets.filter(
              (a) => (a.familyId ?? a.id) === family,
            );
            return (
              pool[
                Math.floor(
                  hash(id + "-variant", scene.manifest.generationSeed) *
                    pool.length,
                )
              ]?.id ?? family
            );
          })(),
          position: [
            (u - 0.5) * t.width,
            sampleHeight(t, u, v),
            (v - 0.5) * t.depth,
          ],
          rotation:
            hash(`${id}-rotation`, scene.manifest.generationSeed) * Math.PI * 2,
          scale: ["bush", "grass"].includes(
            scene.manifest.assets.find((a) => a.id === family)?.category ?? "",
          )
            ? scene.manifest.style?.forestStyle === "compact" ? scene.manifest.assets.find(a => a.id === family)?.category === "grass" ? .9 : .35 : 1
            : (scene.manifest.style?.treeScale ?? base.props[0]?.scale ?? 1),
        });
      }
  }
  vegetationCandidates.set(scene, retained);
  projectCandidates(scene, point, stroke.radiusUV);
}

/** Mutates only affected buffers/placements. Source and base scene are never changed. */
export function applyDab(
  scene: SceneBundle,
  base: SceneBundle,
  stroke: PaintStroke,
  point: UV,
): void {
  if (!Number.isFinite(stroke.radiusUV) || stroke.radiusUV <= 0)
    throw new Error("Taille de pinceau invalide.");
  if (stroke.tool === "vegetation") {
    paintVegetation(scene, base, stroke, point);
    return;
  }
  const t = scene.terrain,
    aspect = t.depth / t.width;
  // Initialise before modifying heights so a candidate hidden by this dab survives.
  if (stroke.tool === "height") candidatesFor(scene);
  const minX = clamp(
    Math.floor((point.u - stroke.radiusUV) * (t.nx - 1)),
    0,
    t.nx - 1,
  );
  const maxX = clamp(
    Math.ceil((point.u + stroke.radiusUV) * (t.nx - 1)),
    0,
    t.nx - 1,
  );
  const minZ = clamp(
    Math.floor((point.v - stroke.radiusUV / aspect) * (t.nz - 1)),
    0,
    t.nz - 1,
  );
  const maxZ = clamp(
    Math.ceil((point.v + stroke.radiusUV / aspect) * (t.nz - 1)),
    0,
    t.nz - 1,
  );
  if (
    stroke.tool === "ground" &&
    stroke.action === "paint" &&
    (!stroke.color || !/^#[0-9a-f]{6}$/i.test(stroke.color))
  ) {
    throw new Error(
      "Choisissez une couleur de sol disponible avant de peindre.",
    );
  }
  const color =
    stroke.tool === "ground" && stroke.action !== "erase"
      ? new Color(stroke.color ?? "#91aa67")
      : null;
  // Only snapshot the brush rectangle plus its one-cell smoothing border.
  const previous = new Map<number, number>();
  if (stroke.tool === "height" && stroke.action === "smooth") {
    for (
      let z = Math.max(0, minZ - 1);
      z <= Math.min(t.nz - 1, maxZ + 1);
      z++
    ) {
      for (
        let x = Math.max(0, minX - 1);
        x <= Math.min(t.nx - 1, maxX + 1);
        x++
      )
        previous.set(z * t.nx + x, t.heights[z * t.nx + x]);
    }
  }
  for (let z = minZ; z <= maxZ; z++)
    for (let x = minX; x <= maxX; x++) {
      const i = z * t.nx + x;
      if (!t.land[i]) continue;
      const weight = falloff(
        brushDistance({ u: x / (t.nx - 1), v: z / (t.nz - 1) }, point, aspect),
        stroke,
      );
      if (weight <= 0) continue;
      if (stroke.tool === "ground") {
        if (stroke.action !== "erase" && stroke.action !== "paint")
          throw new Error("Action de sol non prise en charge.");
        const target = color
          ? [color.r, color.g, color.b]
          : base.terrain.colors.slice(i * 3, i * 3 + 3);
        for (let channel = 0; channel < 3; channel++) {
          t.colors[i * 3 + channel] =
            weight === 1
              ? target[channel]
              : t.colors[i * 3 + channel] +
                (target[channel] - t.colors[i * 3 + channel]) * weight;
        }
      } else if (safeLand(t, x, z)) {
        const current = t.heights[i];
        if (stroke.action === "erase")
          t.heights[i] =
            weight === 1
              ? base.terrain.heights[i]
              : current + (base.terrain.heights[i] - current) * weight;
        else if (stroke.action === "raise")
          t.heights[i] = clamp(current + weight * 0.15, 0.08, 50);
        else if (stroke.action === "lower")
          t.heights[i] = clamp(current - weight * 0.15, 0.08, 50);
        else if (stroke.action === "flatten")
          t.heights[i] +=
            (clamp(
              stroke.targetHeight ??
                sampleHeight(base.terrain, point.u, point.v),
              0.08,
              50,
            ) -
              current) *
            weight *
            0.18;
        else if (stroke.action === "smooth") {
          let sum = 0;
          for (let dz = -1; dz <= 1; dz++)
            for (let dx = -1; dx <= 1; dx++)
              sum += previous.get((z + dz) * t.nx + x + dx)!;
          t.heights[i] += (sum / 9 - current) * weight * 0.35;
        } else throw new Error("Action de relief non prise en charge.");
      }
    }
  if (stroke.tool === "height") {
    // A changed vertex also changes slopes in the neighbouring grid ring.
    const slopeBorder = 2 * Math.max(1 / (t.nx - 1), aspect / (t.nz - 1));
    projectCandidates(scene, point, stroke.radiusUV + slopeBorder);
    // Only visual altitude follows the terrain. Canonical IDs and horizontal coordinates never move.
    for (let index = 0; index < scene.locations.length; index++) {
      const location = scene.locations[index],
        original = base.locations[index];
      const uv = worldUV(t, location.position);
      if (brushDistance(uv, point, aspect) <= stroke.radiusUV) {
        const delta =
          sampleHeight(t, uv.u, uv.v) - sampleHeight(base.terrain, uv.u, uv.v);
        location.position[1] = original.position[1] + delta;
      }
    }
    for (let lineIndex = 0; lineIndex < scene.lines.length; lineIndex++) {
      const line = scene.lines[lineIndex];
      for (let index = 0; index < line.points.length; index++) {
        const position = line.points[index],
          uv = worldUV(t, position);
        if (brushDistance(uv, point, aspect) <= stroke.radiusUV) {
          const delta =
            sampleHeight(t, uv.u, uv.v) -
            sampleHeight(base.terrain, uv.u, uv.v);
          position[1] = Math.max(
            0.03,
            base.lines[lineIndex].points[index][1] + delta,
          );
        }
      }
    }
  }
}

/** Points are the persisted dabs, already interpolated during pointer input. */
export function applyStrokes(
  base: SceneBundle,
  strokes: PaintStroke[],
): SceneBundle {
  const result = structuredClone(base);
  candidatesFor(result);
  for (const stroke of strokes)
    for (const point of stroke.points) applyDab(result, base, stroke, point);
  return result;
}

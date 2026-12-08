import { Delaunay } from "d3-delaunay";
import { Color, CatmullRomCurve3, Vector3 } from "three";
import type { NormalizedMap } from "../azgaar/parser";
import type {
  AssetEntry,
  GenerationParameters,
  SceneBundle,
  TerrainData,
  Prop,
  SceneLine,
} from "../model";
import { heightAt, RegionIndex, toWorld } from "../viewer/spatial";
import { applyApprovedRelief } from "./relief";
import { random } from "./random";
import { populateContinuousForest } from "./forests";
import { sampleClimate } from "./climate";
import { applyApprovedMaterials } from "./materials";
import { applyBiomeZones, populateBiomeProps } from "./zones";
import { populateMedievalSettlements } from "./settlements";
import { bakeWater } from "./water";
export { random } from "./random";
export const BIOME_COLORS = [
  "#719ba6",
  "#c8b37d",
  "#b2b487",
  "#b7bb79",
  "#a7b879",
  "#99af70",
  "#7d9e68",
  "#73946b",
  "#7b9a72",
  "#6c896b",
  "#a5ac8b",
  "#c8cab8",
  "#8eaa77",
];
export function generateScene(
  map: NormalizedMap,
  parameters: GenerationParameters,
  sha256: string,
  assets: AssetEntry[],
): SceneBundle {
  const longest = Math.max(map.width, map.height),
    nx =
      Math.max(24, Math.round((parameters.resolution * map.width) / longest)) +
      1,
    nz =
      Math.max(24, Math.round((parameters.resolution * map.height) / longest)) +
      1,
    n = nx * nz,
    width = (100 * map.width) / longest,
    depth = (100 * map.height) / longest;
  const heights = new Array<number>(n),
    colors = new Array<number>(n * 3),
    land = new Array<number>(n),
    biomes = new Array<number>(n),
    regionMask = new Array<number>(n);
  const regions = map.cells
    .filter((c) => c.h >= 20)
    .map((c) => ({
      cellId: c.i,
      sourceId: String(
        parameters.regionLayer === "state" ? c.state : c.province,
      ),
      stateId: String(c.state),
      provinceId: String(c.province),
      points: c.polygon.map(
        ([x, y]) => [x / map.width, y / map.height] as [number, number],
      ),
    }));
  const catalog = (
    parameters.regionLayer === "state" ? map.states : map.provinces
  ).map((r, index) => ({
    sourceId: String(r.i),
    label: r.name,
    sourceKind: parameters.regionLayer,
    maskIndex: index + 1,
  }));
  const maskById = new Map(catalog.map((r) => [r.sourceId, r.maskIndex]));
  const index = new RegionIndex(regions),
    cellById = new Map(map.cells.map((c) => [c.i, c]));
  const delaunay = Delaunay.from(
    map.cells,
    (c) => c.p[0],
    (c) => c.p[1],
  );
  let last = 0;
  const rawHeights = new Array<number>(n);
  for (let y = 0; y < nz; y++)
    for (let x = 0; x < nx; x++) {
      const i = y * nx + x,
        u = x / (nx - 1),
        v = y / (nz - 1),
        px = u * map.width,
        py = v * map.height;
      last = delaunay.find(px, py, last);
      const near = map.cells[last];
      const poly = index.find(u, v),
        cell = poly ? cellById.get(poly.cellId)! : near;
      const isLand = !!poly;
      land[i] = +isLand;
      biomes[i] = isLand ? cell.biome : 0;
      regionMask[i] = isLand ? (maskById.get(poly!.sourceId) ?? 0) : 0;
      let total = 0,
        sum = 0;
      for (const c of [
        near,
        ...Array.from(delaunay.neighbors(last)).map((j) => map.cells[j]),
      ]) {
        if (c.h >= 20 !== isLand) continue;
        const dx = c.p[0] - px,
          dy = c.p[1] - py,
          w = 1 / Math.max(1, dx * dx + dy * dy);
        total += w;
        sum += c.h * w;
      }
      const h = total ? sum / total : cell.h;
      rawHeights[i] = h;
      heights[i] = isLand
        ? 0.12 +
          Math.pow(Math.max(0, (h - 19) / 81), 1.65) * parameters.verticalScale
        : -0.35 - Math.max(0, 20 - h) * 0.025;
    }
  // Smooth only within the immutable land/water partition; coasts stay at sea level.
  for (let pass = 0; pass < 2; pass++) {
    const prev = heights.slice();
    for (let y = 1; y < nz - 1; y++)
      for (let x = 1; x < nx - 1; x++) {
        const i = y * nx + x;
        if (!land[i]) continue;
        let sum = prev[i] * 4,
          weight = 4;
        for (const j of [i - 1, i + 1, i - nx, i + nx])
          if (land[j]) {
            sum += prev[j];
            weight++;
          }
        heights[i] = sum / weight;
      }
  }
  const color = new Color(),
    rock = new Color("#939487"),
    snow = new Color("#e2e4da"),
    sand = new Color("#c4b88a");
  for (let y = 0; y < nz; y++)
    for (let x = 0; x < nx; x++) {
      const i = y * nx + x;
      if (!land[i]) color.set("#80afb6");
      else {
        color.set(BIOME_COLORS[biomes[i]] ?? BIOME_COLORS[4]);
        const slope =
          Math.hypot(
            heights[i] - heights[y * nx + Math.max(0, x - 1)],
            heights[i] - heights[Math.max(0, y - 1) * nx + x],
          ) /
          (width / (nx - 1));
        const h = rawHeights[i];
        if (h < 23) color.lerp(sand, 0.55);
        if (h > 58 || slope > 1.1)
          color.lerp(
            rock,
            Math.min(0.9, Math.max((h - 58) / 28, (slope - 1.1) * 0.55)),
          );
        if (h > 78) color.lerp(snow, Math.min(0.96, (h - 78) / 15));
        const shade = 1 + Math.sin(x * 0.43 + y * 0.61) * 0.015;
        color.multiplyScalar(shade);
      }
      color.toArray(colors, i * 3);
    }
  const waterPatches = map.cells
    .filter((c) => c.h < 20 && map.waterFeatures?.[c.f]?.type === "lake")
    .map((c) => {
      const level = map.waterFeatures![c.f].height,
        y =
          0.12 +
          Math.pow(Math.max(0, Math.min(1, (level - 19) / 81)), 1.65) *
            parameters.verticalScale;
      return {
        sourceId: String(c.f),
        points: c.polygon.map(
          ([x, z]) =>
            [
              (x / map.width - 0.5) * width,
              y,
              (z / map.height - 0.5) * depth,
            ] as [number, number, number],
        ),
      };
    });
  const terrain: TerrainData = {
    nx,
    nz,
    width,
    depth,
    heights,
    colors,
    land,
    biomes,
    regionMask,
    waterPatches,
  };
  const locations = map.pois
    .filter(
      (p) => p.x >= 0 && p.y >= 0 && p.x <= map.width && p.y <= map.height,
    )
    .map((p) => ({
      sourceId: p.id,
      sourceKind: p.kind,
      label: p.name,
      position: [
        (p.x / map.width - 0.5) * width,
        heightAt(terrain, p.x / map.width, p.y / map.height) + 0.18,
        (p.y / map.height - 0.5) * depth,
      ] as [number, number, number],
      capital: p.capital,
    }));
  const lines: SceneLine[] = map.lines.map((l) => {
    const input = l.points
      .filter(
        (p, i) =>
          !i ||
          Math.hypot(p[0] - l.points[i - 1][0], p[1] - l.points[i - 1][1]) >
            0.001,
      )
      .map(
        ([x, y]) =>
          new Vector3(
            (x / map.width - 0.5) * width,
            0,
            (y / map.height - 0.5) * depth,
          ),
      );
    const path =
      input.length > 2
        ? new CatmullRomCurve3(input, false, "centripetal").getPoints(
            Math.min(4096, (input.length - 1) * 4),
          )
        : input;
    return {
      sourceId: l.id,
      kind: l.kind,
      width: l.width,
      points: path.map(
        (p) =>
          [
            p.x,
            Math.max(
              0.025,
              heightAt(terrain, p.x / width + 0.5, p.z / depth + 0.5),
            ) + 0.035,
            p.z,
          ] as [number, number, number],
      ),
    };
  });
  const props: Prop[] = [],
    rng = random(parameters.seed),
    conifer = assets.find((a) => a.id === "conifer"),
    deciduous = assets.find((a) => a.id === "deciduous"),
    amber =
      assets.find((a) => a.id === "broadleaf-wide") ??
      assets.find((a) => a.id === "amber");
  // Coarse clusters, several symbols per grove. Never one tree per source cell.
  const spacing = 1.1;
  for (let z = -depth / 2 + spacing; z < depth / 2 - spacing; z += spacing)
    for (let x = -width / 2 + spacing; x < width / 2 - spacing; x += spacing) {
      const jitterX = (rng() - 0.5) * spacing * 0.7,
        jitterZ = (rng() - 0.5) * spacing * 0.7,
        px = x + jitterX,
        pz = z + jitterZ,
        u = px / width + 0.5,
        v = pz / depth + 0.5,
        ix = Math.round(u * (nx - 1)),
        iy = Math.round(v * (nz - 1)),
        i = iy * nx + ix;
      const r = rng(),
        rotation = rng() * Math.PI * 2;
      if (
        !land[i] ||
        !land[i - 1] ||
        !land[i + 1] ||
        !land[i - nx] ||
        !land[i + nx]
      )
        continue;
      const biome = biomes[i],
        forest = [5, 6, 7, 8, 9, 12].includes(biome);
      const cluster =
        (Math.sin(x * 0.31 + parameters.seed) +
          Math.cos(z * 0.44 - x * 0.16) +
          2) /
        4;
      const density =
        parameters.treeDensity *
        (forest ? 1 : 0.18) *
        (cluster > 0.46 ? 1 : 0.13);
      if (r > density) continue;
      const slope =
        Math.hypot(
          heights[i + 1] - heights[i - 1],
          heights[i + nx] - heights[i - nx],
        ) /
        ((width / (nx - 1)) * 2);
      if (slope > 0.9 || rawHeights[i] > 76) continue;
      if (
        locations.some(
          (l) => Math.hypot(px - l.position[0], pz - l.position[2]) < 0.8,
        )
      )
        continue;
      const asset =
        biome === 9 || rawHeights[i] > 52
          ? conifer
          : r < density * 0.13
            ? amber
            : deciduous;
      if (!asset) continue;
      const variants = assets.filter(
        (a) => (a.familyId ?? a.id) === (asset.familyId ?? asset.id),
      );
      const chosen = variants[Math.floor(rng() * variants.length)] ?? asset;
      props.push({
        id: `grove-${Math.round((z + depth / 2) / spacing)}-${Math.round((x + width / 2) / spacing)}`,
        assetId: chosen.id,
        position: [
          px,
          heightAt(terrain, u, v) +
            (chosen.groundOffset ?? 0) * parameters.treeScale,
          pz,
        ],
        rotation,
        scale: parameters.treeScale,
      });
    }
  const compact = parameters.forestStyle === "compact", accentSpacing = compact ? 1.25 : 3.4;
  // Sparse small accents from the same registry, baked into the portable scene.
  const accents = random(parameters.seed ^ 0x568271);
  const pools = ["rock", "bush", "grass"].map((category) =>
    assets.filter((a) => a.category === category),
  );
  for (let z = -depth / 2 + 3; z < depth / 2 - 3; z += accentSpacing)
    for (let x = -width / 2 + 3; x < width / 2 - 3; x += accentSpacing) {
      const px = x + (accents() - 0.5) * 1.4,
        pz = z + (accents() - 0.5) * 1.4,
        u = px / width + 0.5,
        v = pz / depth + 0.5,
        ix = Math.round(u * (nx - 1)),
        iz = Math.round(v * (nz - 1)),
        i = iz * nx + ix,
        r = accents();
      if (
        !land[i] ||
        !land[i - 1] ||
        !land[i + 1] ||
        !land[i - nx] ||
        !land[i + nx] ||
        rawHeights[i] > 78
      )
        continue;
      if (compact && !index.find(u, v)) continue;
      if (
        locations.some(
          (l) => Math.hypot(px - l.position[0], pz - l.position[2]) < (compact ? l.capital ? .35 : .18 : .8),
        )
      )
        continue;
      if (
        lines.some(
          (l) =>
            l.kind === "road" &&
            l.points.some((p) => Math.hypot(px - p[0], pz - p[2]) < 0.4),
        )
      )
        continue;
      const pool = compact ? pools[r < .08 ? 0 : r < .26 ? 1 : r < .52 ? 2 : 3] : pools[r < 0.05 ? 0 : r < 0.1 ? 1 : r < 0.18 ? 2 : 3];
      if (!pool?.length) continue;
      const slope =
        Math.hypot(
          heights[i + 1] - heights[i - 1],
          heights[i + nx] - heights[i - nx],
        ) /
        ((width / (nx - 1)) * 2);
      if (slope > 0.9) continue;
      const a = pool[Math.floor(accents() * pool.length)], accentScale = compact ? (a.category === "grass" ? .9 : a.category === "bush" ? .35 : .55) * (.85 + accents() * .3) : 1;
      props.push({
        id: compact ? `accent-compact-${Math.round((z + depth / 2 - 3) / accentSpacing)}-${Math.round((x + width / 2 - 3) / accentSpacing)}` : `accent-${iz}-${ix}`,
        assetId: a.id,
        position: [px, heightAt(terrain, u, v) + (a.groundOffset ?? 0) * accentScale, pz],
        rotation: accents() * Math.PI * 2,
        scale: accentScale,
      });
    }
  const scene: SceneBundle = {
    manifest: {
      format: "azgaar-scene-bundle",
      formatVersion: 1,
      generator: { name: "atlas-diorama", version: "0.1.0" },
      name: map.name,
      source: { kind: "azgaar", sha256, originalVersion: map.version },
      bounds: {
        width,
        height: depth,
        verticalScale: parameters.verticalScale,
        sourceWidth: map.width,
        sourceHeight: map.height,
      },
      coordinateTransform: {
        origin: "top-left",
        axes: "azgaar-xy-to-three-xz",
        invertY: false,
      },
      ...(parameters.biomeStyle && map.distance ? {distance:{...map.distance}} : {}),
      regionLayer: parameters.regionLayer,
      regionCatalog: catalog,
      assets,
      paths: {
        terrain: "terrain.json",
        props: "props.json",
        regions: "regions.json",
        locations: "locations.json",
        lines: "lines.json",
        regionMask: "region-id-mask.png",
      },
      cameraDefaults: { position: [0, 67, 69], target: [0, 0, 0] },
      generationSeed: parameters.seed,
      style: {
        preset: parameters.preset,
        treeScale: parameters.treeScale,
        ...(parameters.preset === "diorama-v2" ? { flatShading: true } : {}),
        ...(parameters.settlementStyle ? { settlementStyle: parameters.settlementStyle } : {}),
        ...(parameters.surface ? { surface: { ...parameters.surface } } : {}),
      },
    },
    terrain,
    regions,
    locations,
    lines,
    props,
  };
  if (parameters.preset === "diorama-v2") {
    applyApprovedRelief(scene);
    if (parameters.forestStyle === "continuous" || parameters.forestStyle === "compact") populateContinuousForest(scene, parameters);
    if (parameters.materialStyle === "olive-climate") applyApprovedMaterials(scene, sampleClimate(map, terrain));
    if (parameters.waterStyle) bakeWater(scene, parameters.waterStyle);
    if (compact) {
      const vegetativeAccents = new Set(assets.filter(a => a.category === "grass" || a.category === "bush").map(a => a.id));
      // Test the final climate palette, not latitude: green tufts should not dot ice caps.
      scene.props = scene.props.filter(p => {
        if (!vegetativeAccents.has(p.assetId)) return true;
        const x = Math.max(0, Math.min(nx - 1, Math.round((p.position[0] / width + .5) * (nx - 1)))),
          z = Math.max(0, Math.min(nz - 1, Math.round((p.position[2] / depth + .5) * (nz - 1)))), i = (z * nx + x) * 3;
        return Math.min(colors[i], colors[i + 1], colors[i + 2]) < .5;
      });
    }
  }
  if (parameters.biomeStyle === "state-zones-v1") {
    applyBiomeZones(scene, map, parameters);
    populateBiomeProps(scene, parameters);
  }
  if (parameters.settlementStyle === "medieval") populateMedievalSettlements(scene, map, parameters);
  return scene;
}

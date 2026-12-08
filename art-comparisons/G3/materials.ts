import { Color } from "three";
import type { SceneBundle } from "../../src/model";

export const MATERIAL_PRESETS = [
  { id: "a", label: "Sauge et roche froide", meadow: "#8fa568", forest: "#69875b", stone: "#858a8d", sand: "#c8b789" },
  { id: "b", label: "Olive et roche chaude", meadow: "#a5ad59", forest: "#748849", stone: "#948b7e", sand: "#d0bb87" },
] as const;
type Climate = { nx: number; nz: number; temperatures: (number | null)[]; sourceAltitudes: number[]; candidateSnowCoverage: number[] };
const clamp = (x: number) => Math.max(0, Math.min(1, x));

/** Preparation only; neither palette nor climate thresholds are author-approved. */
export function materialVariant(base: SceneBundle, climate: Climate, preset: typeof MATERIAL_PRESETS[number]) {
  const s = structuredClone(base), t = s.terrain;
  if (climate.nx !== t.nx || climate.nz !== t.nz || climate.temperatures.length !== t.heights.length) throw new Error("Climate/terrain mismatch");
  const snow = new Color("#eff2ee"), frost = new Color("#b7c7bd"), rock = new Color(preset.stone), sand = new Color(preset.sand), meadow = new Color(preset.meadow), forest = new Color(preset.forest);
  for (let z = 0; z < t.nz; z++) for (let x = 0; x < t.nx; x++) {
    const i = z * t.nx + x;
    if (!t.land[i]) continue;
    const altitude = climate.sourceAltitudes[i], biome = t.biomes[i],
      c = meadow.clone().lerp(forest, [5, 6, 7, 8, 9, 12].includes(biome) ? .65 : .12);
    if ([1, 2, 3].includes(biome)) c.lerp(sand, biome === 1 ? .9 : .48);
    if (altitude < 23) c.lerp(sand, .65);
    const slope = Math.hypot((t.heights[i] - t.heights[z * t.nx + Math.max(0, x - 1)]) / (t.width / (t.nx - 1)), (t.heights[i] - t.heights[Math.max(0, z - 1) * t.nx + x]) / (t.depth / (t.nz - 1))),
      rockMix = Math.max(clamp((altitude - 56) / 25), clamp((slope - .65) / .8));
    c.lerp(rock, rockMix * .96);
    const brokenEdge = Math.sin(x * .73 + z * .31) * .08 + Math.cos(x * .23 - z * .67) * .06,
      summit = clamp((altitude - 77) / 14 + brokenEdge),
      climateSnow = climate.candidateSnowCoverage[i],
      cover = Math.max(climateSnow, summit * (1 - clamp((slope - .6) / 2) * .55));
    c.lerp(frost, clamp((climateSnow - .05) / .6) * .35);
    c.multiplyScalar(.97 + Math.sin(x * .37 + z * .51) * .025);
    c.lerp(snow, clamp(cover) * .98).toArray(t.colors, i * 3);
  }
  return s;
}

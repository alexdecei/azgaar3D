import type { Prop, SceneBundle } from "../../src/model";
import { heightAt } from "../../src/viewer/spatial";
import { random } from "../../src/generation/generate";

export const FOREST_PRESETS = [
  { id: "a", label: "Bosquets compacts", threshold: .54, spacing: .30, treeScale: .32 },
  { id: "b", label: "Masses continues", threshold: .37, spacing: .30, treeScale: .32 },
] as const;
type Preset = typeof FOREST_PRESETS[number];

function lattice(x: number, z: number, seed: number) {
  let h = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ seed;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x: number, z: number, seed: number) {
  const ix = Math.floor(x), iz = Math.floor(z),
    smooth = (t: number) => t * t * (3 - 2 * t),
    u = smooth(x - ix), v = smooth(z - iz),
    a = lattice(ix, iz, seed) * (1 - u) + lattice(ix + 1, iz, seed) * u,
    b = lattice(ix, iz + 1, seed) * (1 - u) + lattice(ix + 1, iz + 1, seed) * u;
  return a * (1 - v) + b * v;
}

/** G2 prototypes only. Immutable base, same candidate positions and scale for A/B. */
export function forestVariant(base: SceneBundle, preset: Preset): SceneBundle {
  const result = structuredClone(base), t = result.terrain,
    trees = result.manifest.assets.filter(a => a.category === "conifer" || a.category === "broadleaf"),
    treeIds = new Set(trees.map(a => a.id)),
    props: Prop[] = result.props.filter(p => !treeIds.has(p.assetId)),
    rng = random(base.manifest.generationSeed ^ 0x32676);
  const obstacles = new Map<string, [number, number, number][]>();
  const key = (x: number, z: number) => `${Math.floor(x)},${Math.floor(z)}`;
  const add = (x: number, z: number, radius: number) => {
    const k = key(x, z), bucket = obstacles.get(k) ?? [];
    bucket.push([x, z, radius]); obstacles.set(k, bucket);
  };
  for (const l of base.locations) add(l.position[0], l.position[2], l.capital ? .55 : .30);
  for (const line of base.lines)
    for (let i = 1; i < line.points.length; i++) {
      const a = line.points[i - 1], b = line.points[i], steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / .15));
      for (let j = 0; j <= steps; j++) add(a[0] + (b[0] - a[0]) * j / steps, a[2] + (b[2] - a[2]) * j / steps, line.kind === "river" ? .18 : .14);
    }
  const blocked = (x: number, z: number) => {
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++)
      if (obstacles.get(key(x + dx, z + dz))?.some(([px, pz, r]) => Math.hypot(x - px, z - pz) < r)) return true;
    return false;
  };
  for (let row = 1; row < t.depth / preset.spacing - 1; row++)
    for (let col = 1; col < t.width / preset.spacing - 1; col++) {
      const x = -t.width / 2 + (col + (row % 2) * .5 + (rng() - .5) * .45) * preset.spacing,
        z = -t.depth / 2 + (row + (rng() - .5) * .45) * preset.spacing,
        rotation = rng() * Math.PI * 2, scale = preset.treeScale * (.86 + rng() * .28), selection = rng(),
        u = x / t.width + .5, v = z / t.depth + .5,
        ix = Math.round(u * (t.nx - 1)), iz = Math.round(v * (t.nz - 1)), i = iz * t.nx + ix;
      if (ix < 1 || iz < 1 || ix >= t.nx - 1 || iz >= t.nz - 1) continue;
      if ([-1, 0, 1].some(dz => [-1, 0, 1].some(dx => !t.land[i + dz * t.nx + dx]))) continue;
      const biome = t.biomes[i];
      if ([0, 1, 2, 3, 11].includes(biome) || v < .205 || t.heights[i] > 2.8) continue;
      const slope = Math.hypot((t.heights[i + 1] - t.heights[i - 1]) / (2 * t.width / (t.nx - 1)), (t.heights[i + t.nx] - t.heights[i - t.nx]) / (2 * t.depth / (t.nz - 1)));
      if (slope > .85) continue;
      const forestBiome = [5, 6, 7, 8, 9, 12].includes(biome),
        mask = noise(x * .23, z * .23, base.manifest.generationSeed) * .78 + noise(x * .7, z * .7, base.manifest.generationSeed ^ 0x971) * .22 + (forestBiome ? .10 : -.13);
      if (mask < preset.threshold || blocked(x, z)) continue;
      const pool = trees.filter(a => biome === 9 || t.heights[i] > 1.25 ? a.category === "conifer" : selection < .60 ? a.category === "conifer" : a.category === "broadleaf");
      const asset = pool[Math.floor(selection * pool.length)];
      if (!asset) continue;
      props.push({ id: `forest-${row}-${col}`, assetId: asset.id, position: [x, heightAt(t, u, v) + (asset.groundOffset ?? 0) * scale, z], rotation, scale });
    }
  result.props = props;
  result.manifest.style = { ...result.manifest.style!, treeScale: preset.treeScale };
  return result;
}

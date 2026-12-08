import { BufferGeometry, Float32BufferAttribute, DynamicDrawUsage } from "three";
import type { SceneLine, TerrainData } from "../model";
import { heightAt, toUV } from "./spatial";

/** Shared banks avoid gaps and shrinking width between very short source segments. */
export function lineGeometry(lines: SceneLine[], terrain: TerrainData, isLand?: (u: number, v: number) => boolean): BufferGeometry {
  const positions: number[] = [], indices: number[] = [];
  for (const line of lines) {
    const points: [number, number][] = [];
    for (let i = 0; i < line.points.length - 1; i++) {
      const a = line.points[i], b = line.points[i + 1], length = Math.hypot(b[0] - a[0], b[2] - a[2]);
      if (length < 1e-8) continue;
      if (!points.length) points.push([a[0], a[2]]);
      const steps = Math.max(1, Math.ceil(length / .12));
      for (let j = 1; j <= steps; j++) points.push([a[0] + (b[0] - a[0]) * j / steps, a[2] + (b[2] - a[2]) * j / steps]);
    }
    const start = positions.length / 3;
    for (let i = 0; i < points.length; i++) {
      const p = points[i], before = points[Math.max(0, i - 1)], after = points[Math.min(points.length - 1, i + 1)],
        dx = after[0] - before[0], dz = after[1] - before[1], length = Math.hypot(dx, dz),
        nx = length > 1e-8 ? -dz / length * line.width / 2 : 0,
        nz = length > 1e-8 ? dx / length * line.width / 2 : line.width / 2;
      for (const side of [1, -1]) {
        const x = p[0] + nx * side, z = p[1] + nz * side, uv = toUV(x, z, terrain);
        positions.push(x, Math.max(.04, heightAt(terrain, uv.u, uv.v)) + .045, z);
      }
      const next = points[i + 1];
      const land = !isLand || (next && isLand((p[0] + next[0]) / 2 / terrain.width + .5, (p[1] + next[1]) / 2 / terrain.depth + .5));
      if (i < points.length - 1 && land) {
        const k = start + i * 2;
        indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(positions, 3).setUsage(DynamicDrawUsage));
  g.setIndex(indices); g.computeVertexNormals();
  return g;
}

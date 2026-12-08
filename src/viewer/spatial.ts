import type { Prop, RegionPolygon, SceneBundle, TerrainData, UV } from "../model";

/** Same densest-grove bookmark as before, without sorting with a full scan per comparison. */
export function detailTarget(props: Prop[], maxHeight: number): Prop | undefined {
  const bins = new Map<string, Prop[]>(), key = (x: number, z: number) => `${x},${z}`;
  for (const p of props) {
    const k = key(Math.floor(p.position[0] / 6), Math.floor(p.position[2] / 6)),
      bucket = bins.get(k) ?? [];
    bucket.push(p); bins.set(k, bucket);
  }
  let best: Prop | undefined, bestScore = -Infinity;
  for (const p of props) {
    if (p.position[1] >= maxHeight) continue;
    const bx = Math.floor(p.position[0] / 6), bz = Math.floor(p.position[2] / 6);
    let neighbors = 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++)
      for (const q of bins.get(key(bx + dx, bz + dz)) ?? [])
        if (Math.hypot(p.position[0] - q.position[0], p.position[2] - q.position[2]) < 6) neighbors++;
    const score = neighbors - p.position[1] * .5;
    if (score > bestScore) { bestScore = score; best = p; }
  }
  return best ?? props[0];
}
export const toWorld = (
  uv: UV,
  t: Pick<TerrainData, "width" | "depth">,
): [number, number] => [(uv.u - 0.5) * t.width, (uv.v - 0.5) * t.depth];
export const toUV = (
  x: number,
  z: number,
  t: Pick<TerrainData, "width" | "depth">,
): UV => ({ u: x / t.width + 0.5, v: z / t.depth + 0.5 });
export function heightAt(t: TerrainData, u: number, v: number): number {
  const x = Math.max(0, Math.min(t.nx - 1, u * (t.nx - 1))),
    y = Math.max(0, Math.min(t.nz - 1, v * (t.nz - 1))),
    ix = Math.min(t.nx - 2, Math.floor(x)),
    iy = Math.min(t.nz - 2, Math.floor(y)),
    a = x - ix,
    b = y - iy,
    i = iy * t.nx + ix;
  return (
    (t.heights[i] * (1 - a) + t.heights[i + 1] * a) * (1 - b) +
    (t.heights[i + t.nx] * (1 - a) + t.heights[i + t.nx + 1] * a) * b
  );
}
export function contains(points: number[][], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i],
      b = points[j];
    if (
      a[1] > y !== b[1] > y &&
      x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]
    )
      inside = !inside;
  }
  return inside;
}
export class RegionIndex {
  private bins = new Map<number, RegionPolygon[]>();
  private size = 64;
  constructor(readonly polygons: RegionPolygon[]) {
    for (const poly of polygons) {
      const xs = poly.points.map((p) => p[0]),
        ys = poly.points.map((p) => p[1]);
      const x0 = this.bin(Math.min(...xs)),
        x1 = this.bin(Math.max(...xs)),
        y0 = this.bin(Math.min(...ys)),
        y1 = this.bin(Math.max(...ys));
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const key = y * this.size + x;
          const bucket = this.bins.get(key) ?? [];
          bucket.push(poly);
          this.bins.set(key, bucket);
        }
    }
  }
  private bin(n: number) {
    return Math.max(0, Math.min(this.size - 1, Math.floor(n * this.size)));
  }
  find(u: number, v: number): RegionPolygon | undefined {
    if (u < 0 || v < 0 || u > 1 || v > 1) return undefined;
    return this.bins
      .get(this.bin(v) * this.size + this.bin(u))
      ?.find((p) => contains(p.points, u, v));
  }
}
export function regionAt(
  scene: SceneBundle,
  index: RegionIndex,
  u: number,
  v: number,
): string | null {
  const p = index.find(u, v);
  return p && p.sourceId !== "0" ? p.sourceId : null;
}

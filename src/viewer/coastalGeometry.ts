import { BufferGeometry, DynamicDrawUsage, Float32BufferAttribute } from "three";
import type { RegionPolygon, SceneBundle, TerrainData } from "../model";
import { heightAt, RegionIndex } from "./spatial";

type Point = [number, number];
export type CoastEdge = [Point, Point];
const cache = new WeakMap<RegionPolygon[], CoastEdge[]>();
const key = (p: Point) => `${p[0].toFixed(9)},${p[1].toFixed(9)}`;
/** Union boundary of immutable source polygons, including islands and lake shores. */
export function coastEdges(regions: RegionPolygon[]): CoastEdge[] {
  const previous = cache.get(regions); if (previous) return previous;
  const edges = new Map<string, { a: Point; b: Point; count: number }>();
  for (const region of regions) for (let i = 0; i < region.points.length; i++) {
    const a = region.points[i], b = region.points[(i + 1) % region.points.length], ka = key(a), kb = key(b), k = ka < kb ? ka + "|" + kb : kb + "|" + ka;
    const e = edges.get(k); if (e) e.count++; else edges.set(k, { a, b, count: 1 });
  }
  const result = [...edges.values()].filter(e => e.count === 1).map(e => [e.a, e.b] as CoastEdge);
  cache.set(regions, result); return result;
}
function colorAt(t: TerrainData, u: number, v: number, c: number) {
  const x = Math.max(0, Math.min(t.nx - 1, u * (t.nx - 1))), z = Math.max(0, Math.min(t.nz - 1, v * (t.nz - 1))),
    ix = Math.min(t.nx - 2, Math.floor(x)), iz = Math.min(t.nz - 2, Math.floor(z)), a = x - ix, b = z - iz, i = iz * t.nx + ix;
  return (t.colors[i * 3 + c] * (1 - a) + t.colors[(i + 1) * 3 + c] * a) * (1 - b)
    + (t.colors[(i + t.nx) * 3 + c] * (1 - a) + t.colors[(i + t.nx + 1) * 3 + c] * a) * b;
}
type Vertex = { u: number; v: number; coastHeight?: number };
function shoreHeights(scene: SceneBundle) {
  const heights = new Map<string, number>(coastEdges(scene.regions).flatMap(e => e.map(p => [key(p), .035] as [string, number]))), t = scene.terrain;
  for (const lake of t.waterPatches ?? []) for (const p of lake.points) {
    const k = key([p[0] / t.width + .5, p[2] / t.depth + .5]);
    if (heights.has(k)) heights.set(k, Math.max(heights.get(k)!, p[1] + .025));
  }
  return heights;
}
export function coastalGeometry(scene: SceneBundle): BufferGeometry {
  const t = scene.terrain, shores = shoreHeights(scene),
    vertices: Vertex[] = [], byPoint = new Map<string, number>(), indices: number[] = [];
  const add = (p: Point, center = false) => {
    const k = key(p), existing = center ? undefined : byPoint.get(k);
    if (existing !== undefined) return existing;
    const i = vertices.length; vertices.push({ u: p[0], v: p[1], coastHeight: center ? undefined : shores.get(k) });
    if (!center) byPoint.set(k, i); return i;
  };
  for (const region of scene.regions) {
    const pts = region.points, center: Point = [pts.reduce((n, p) => n + p[0], 0) / pts.length, pts.reduce((n, p) => n + p[1], 0) / pts.length], ci = add(center, true);
    const area = pts.reduce((n, a, i) => { const b = pts[(i + 1) % pts.length]; return n + a[0] * b[1] - b[0] * a[1]; }, 0);
    for (let i = 0; i < pts.length; i++) {
      const a = add(pts[i]), b = add(pts[(i + 1) % pts.length]);
      // Positive UV winding faces -Y in XZ, so reverse it.
      if (area > 0) indices.push(ci, b, a); else indices.push(ci, a, b);
    }
  }
  const g = new BufferGeometry();
  g.userData.coastalVertices = vertices;
  g.setAttribute("position", new Float32BufferAttribute(new Float32Array(vertices.length * 3), 3).setUsage(DynamicDrawUsage));
  g.setAttribute("color", new Float32BufferAttribute(new Float32Array(vertices.length * 3), 3).setUsage(DynamicDrawUsage));
  g.setIndex(indices); updateCoastalGeometry(g, t); return g;
}
export function updateCoastalGeometry(g: BufferGeometry, t: TerrainData): void {
  const vertices = g.userData.coastalVertices as Vertex[], pos = g.getAttribute("position"), col = g.getAttribute("color");
  vertices.forEach((p, i) => {
    const h = heightAt(t, p.u, p.v);
    pos.setXYZ(i, (p.u - .5) * t.width, p.coastHeight ?? Math.max(.035, h), (p.v - .5) * t.depth);
    col.setXYZ(i, colorAt(t, p.u, p.v, 0), colorAt(t, p.u, p.v, 1), colorAt(t, p.u, p.v, 2));
  });
  pos.needsUpdate = true; col.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
}
/** Decorative glyphs follow the displayed surface; source locations remain unchanged. */
export function coastalSampler(scene: SceneBundle, regions: RegionIndex) {
  const shores = shoreHeights(scene), t = scene.terrain;
  const vertexHeight = (p: Point) => shores.get(key(p)) ?? Math.max(.035, heightAt(t, p[0], p[1]));
  return (u: number, v: number) => {
    const shore = shores.get(key([u,v])); if (shore !== undefined) return shore;
    const region = regions.find(u, v); if (!region) return heightAt(t, u, v);
    const pts = region.points, c: Point = [pts.reduce((n, p) => n + p[0], 0) / pts.length, pts.reduce((n, p) => n + p[1], 0) / pts.length],
      ch = Math.max(.035, heightAt(t, c[0], c[1]));
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], ax = a[0] - c[0], az = a[1] - c[1], bx = b[0] - c[0], bz = b[1] - c[1], d = ax * bz - bx * az;
      if (Math.abs(d) < 1e-14) continue;
      const wa = ((u - c[0]) * bz - bx * (v - c[1])) / d, wb = (ax * (v - c[1]) - (u - c[0]) * az) / d;
      if (wa >= -1e-7 && wb >= -1e-7 && wa + wb <= 1 + 1e-7) return ch * (1 - wa - wb) + vertexHeight(a) * wa + vertexHeight(b) * wb;
    }
    return ch;
  };
}

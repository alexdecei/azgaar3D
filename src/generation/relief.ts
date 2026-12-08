import { Color } from "three";
import type { SceneBundle, TerrainData } from "../model";
import { heightAt } from "../viewer/spatial";

const clamp = (x: number) => Math.max(0, Math.min(1, x));

function coarse(t: TerrainData, x: number, z: number) {
  const stride = 3,
    x0 = Math.floor(x / stride) * stride,
    z0 = Math.floor(z / stride) * stride,
    x1 = Math.min(t.nx - 1, x0 + stride),
    z1 = Math.min(t.nz - 1, z0 + stride),
    u = (x - x0) / Math.max(1, x1 - x0),
    v = (z - z0) / Math.max(1, z1 - z0),
    h00 = t.heights[z0 * t.nx + x0],
    h10 = t.heights[z0 * t.nx + x1],
    h01 = t.heights[z1 * t.nx + x0],
    h11 = t.heights[z1 * t.nx + x1];
  return u + v <= 1
    ? h00 + (h10 - h00) * u + (h01 - h00) * v
    : h11 + (h01 - h11) * (1 - u) + (h10 - h11) * (1 - v);
}

/** G1 author's approved A, lowered. Called once on the generated base, before strokes.
 * Colors use pre-compression altitude to preserve the approved snow coverage.
 * Northern latitude snow is provisional until G3's climate/material review.
 */
export function applyApprovedRelief(scene: SceneBundle): void {
  const t = scene.terrain,
    original = { ...t, heights: t.heights.slice() },
    snow = new Color("#edf1eb"),
    stone = new Color("#898e91");
  for (let z = 0; z < t.nz; z++)
    for (let x = 0; x < t.nx; x++) {
      const i = z * t.nx + x;
      if (!t.land[i]) continue;
      const h = original.heights[i],
        w = clamp((h - 1.4) / 1.4),
        ridge = Math.abs(Math.sin(x * .69 + z * .31)) * Math.sin(x * .23 - z * .71) * .34;
      t.heights[i] = h * (1 - w) + (coarse(original, x, z) + ridge) * w;
      const north = clamp((.22 - z / (t.nz - 1)) / .065),
        summit = clamp((h - 4.2) / 1.6),
        c = new Color().fromArray(t.colors, i * 3);
      c.lerp(stone, w * .42).lerp(snow, Math.max(north, summit) * .98).toArray(t.colors, i * 3);
    }
  // Normalize exactly as the accepted comparison, then compress above the foot.
  const peak = original.heights.reduce((a, b) => Math.max(a, b), -Infinity),
    maximum = t.heights.reduce((a, b) => Math.max(a, b), -Infinity);
  for (let i = 0; i < t.heights.length; i++) {
    if (!t.land[i]) continue;
    const w = clamp((original.heights[i] - 1.4) / 1.4);
    t.heights[i] *= 1 + w * (peak / maximum - 1);
    if (t.heights[i] > 1.4) t.heights[i] = 1.4 + (t.heights[i] - 1.4) * .45;
  }
  const adjust = (p: [number, number, number]) => {
    const u = p[0] / t.width + .5, v = p[2] / t.depth + .5;
    p[1] += heightAt(t, u, v) - heightAt(original, u, v);
  };
  for (const p of scene.props) adjust(p.position);
  for (const p of scene.locations) adjust(p.position);
  for (const l of scene.lines) for (const p of l.points) adjust(p);
}

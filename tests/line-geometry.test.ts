import { expect, it } from "vitest";
import { lineGeometry } from "../src/viewer/lineGeometry";
import type { SceneLine, TerrainData } from "../src/model";
it("joins ribbon banks with constant width even across tiny segments, without moving source points", () => {
  const lines: SceneLine[] = [{ sourceId: "37", kind: "river", width: .1, points: [[0, 1, 0], [.001, 1, 0], [1, 1, 1]] }],
    before = structuredClone(lines),
    terrain: TerrainData = { nx: 2, nz: 2, width: 100, depth: 50, heights: [1, 1, 1, 1], colors: Array(12).fill(.4), land: [1, 1, 1, 1], biomes: [5, 5, 5, 5], regionMask: [1, 1, 1, 1] },
    g = lineGeometry(lines, terrain), p = g.getAttribute("position"), ids = Array.from(g.index!.array);
  expect(lines).toEqual(before);
  for (let i = 0; i < p.count; i += 2) {
    expect(Math.hypot(p.getX(i) - p.getX(i + 1), p.getZ(i) - p.getZ(i + 1))).toBeCloseTo(.1, 6);
    expect(p.getY(i)).toBeCloseTo(1.045, 6);
  }
  for (let i = 0; i < ids.length - 6; i += 6)
    expect(ids.slice(i, i + 6).filter(v => ids.slice(i + 6, i + 12).includes(v)).length).toBeGreaterThan(0);
  expect(Array.from(p.array).every(Number.isFinite)).toBe(true);
  g.dispose();
});

it("clips display ribbons outside the exact land predicate without editing source lines", () => {
  const lines: SceneLine[] = [{ sourceId: "mouth", kind: "river", width: .04, points: [[-1, 1, 0], [1, 1, 0]] }], before = structuredClone(lines),
    terrain: TerrainData = { nx: 2, nz: 2, width: 2, depth: 2, heights: [1, 1, 1, 1], colors: Array(12).fill(.4), land: [1, 1, 1, 1], biomes: [5, 5, 5, 5], regionMask: [1, 1, 1, 1] },
    full = lineGeometry(lines, terrain), clipped = lineGeometry(lines, terrain, u => u < .5);
  expect(clipped.index!.count).toBeLessThan(full.index!.count);
  expect(clipped.index!.count).toBeGreaterThan(0);
  for (const i of clipped.index!.array) expect(clipped.getAttribute("position").getX(i)).toBeLessThan(.12);
  expect(lines).toEqual(before); full.dispose(); clipped.dispose();
});

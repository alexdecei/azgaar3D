import { beforeAll, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { parseAzgaar, type NormalizedMap } from "../src/azgaar/parser";
import { generateScene } from "../src/generation/generate";
import { DEFAULT_ASSETS } from "../src/assets/registry";
import { DEFAULT_PARAMETERS, assetSchema, type SceneBundle } from "../src/model";
import { importSceneBundle } from "../src/export/bundle";
import { applyStrokes } from "../src/editor/engine";
import { RegionIndex } from "../src/viewer/spatial";
import catalog from "../src/assets/kaykit-catalog.json";
const historicalParameters = { ...DEFAULT_PARAMETERS, biomeStyle: undefined, settlementStyle: undefined, forestStyle: "continuous" as const, treeScale: .32 };
let map: NormalizedMap, sha: string, scene: SceneBundle;
beforeAll(() => {
  const source = readFileSync("reference/" + readdirSync("reference").find(f => f.endsWith(".json")), "utf8");
  sha = createHash("sha256").update(source).digest("hex"); map = parseAzgaar(source);
  scene = generateScene(map, historicalParameters, sha, assetSchema.array().parse(catalog));
});
it("reproduces the author's approved B placements without changing G1 or canonical geography", () => {
  const accepted = importSceneBundle(new Uint8Array(readFileSync("art-comparisons/G2/variant-b.scene.zip"))).scene;
  expect(scene.regions).toEqual(accepted.regions);
  expect(scene.terrain.heights).toEqual(accepted.terrain.heights);
  const regions = new RegionIndex(accepted.regions),
    valid = accepted.props.filter(p => !p.id.startsWith("forest-") || regions.find(p.position[0] / accepted.terrain.width + .5, p.position[2] / accepted.terrain.depth + .5));
  expect(scene.props).toHaveLength(valid.length);
  scene.props.forEach((p, i) => {
    const ref = valid[i];
    expect([p.id, p.assetId, p.rotation, p.scale]).toEqual([ref.id, ref.assetId, ref.rotation, ref.scale]);
    p.position.forEach((v, k) => expect(v).toBeCloseTo(ref.position[k], 10));
  });
  expect(scene.manifest.style?.treeSpacing).toBe(.3);
  expect(scene.manifest.style?.treeScale).toBe(.32);
});
it("keeps generated trees through a relief reset and paints at the approved small scale", () => {
  const point = { u: .5, v: .5 },
    reset = applyStrokes(scene, [{ id: "reset", tool: "height", action: "erase", radiusUV: .3, hardness: 1, strength: 1, points: [point], seed: 7 }]);
  expect(reset.props.map(p => p.id).sort()).toEqual(scene.props.map(p => p.id).sort());
  const painted = applyStrokes(scene, [{ id: "paint", tool: "vegetation", action: "paint", family: "conifer", density: 1, radiusUV: .12, hardness: 1, strength: 1, points: [point], seed: 7 }]);
  const added = painted.props.filter(p => p.id.startsWith("paint-"));
  expect(added.length).toBeGreaterThan(10);
  expect(added.every(p => p.scale === .32)).toBe(true);
  expect(painted.regions).toEqual(scene.regions);
});
it("supports zero density and leaves projects without a forestStyle on their historical algorithm", () => {
  const empty = generateScene(map, { ...DEFAULT_PARAMETERS, biomeStyle: undefined, settlementStyle: undefined, treeDensity: 0, resolution: 96 }, sha, DEFAULT_ASSETS);
  expect(empty.props.some(p => p.id.startsWith("forest-"))).toBe(false);
  expect(empty.manifest.style?.treeScale).toBe(.25);
  const historical = generateScene(map, { ...DEFAULT_PARAMETERS, biomeStyle: undefined, settlementStyle: undefined, forestStyle: undefined, treeScale: 1, resolution: 96 }, sha, DEFAULT_ASSETS);
  expect(historical.props.some(p => p.id.startsWith("forest-"))).toBe(false);
  expect(historical.manifest.style?.treeSpacing).toBeUndefined();
});

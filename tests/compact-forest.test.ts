import { beforeAll, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { parseAzgaar, type NormalizedMap } from "../src/azgaar/parser";
import { generateScene } from "../src/generation/generate";
import { LEGACY_ASSETS as DEFAULT_ASSETS } from "../src/assets/registry";
import { DEFAULT_PARAMETERS, STORYBOOK_SURFACE, type SceneBundle } from "../src/model";
import { importSceneBundle } from "../src/export/bundle";
import { applyStrokes } from "../src/editor/engine";
import { RegionIndex } from "../src/viewer/spatial";
const compactParameters = {...DEFAULT_PARAMETERS, biomeStyle:undefined, settlementStyle:"none" as const};
let map: NormalizedMap, sha: string, scene: SceneBundle;
beforeAll(() => {
  const text = readFileSync("reference/" + readdirSync("reference").find(f => f.endsWith(".json")), "utf8");
  sha = createHash("sha256").update(text).digest("hex"); map = parseAzgaar(text);
  scene = generateScene(map, compactParameters, sha, DEFAULT_ASSETS);
});
it("builds smaller denser stands without Tree_3 or houses and keeps canonical geography", () => {
  const before = importSceneBundle(new Uint8Array(readFileSync("art-comparisons/M3/before.scene.zip"))).scene;
  const trees = scene.props.filter(p => p.id.startsWith("forest-")), oldTrees = before.props.filter(p => p.id.startsWith("forest-"));
  expect(trees.length).toBeGreaterThan(oldTrees.length * 1.3);
  expect(trees.length).toBeLessThan(oldTrees.length * 1.6);
  expect(trees.every(p => p.scale >= .25 * .86 && p.scale <= .25 * 1.14)).toBe(true);
  expect(DEFAULT_ASSETS.some(a => /Tree_3_/i.test(a.path))).toBe(false);
  expect(scene.manifest.style?.settlementStyle).toBe("none");
  expect(scene.manifest.style?.treeSpacing).toBe(.25);
  expect(new Set(scene.props.map(p => p.id)).size).toBe(scene.props.length);
  for (const k of ["terrain", "regions", "locations", "lines"] as const) expect(scene[k]).toEqual(before[k]);
  const regions = new RegionIndex(scene.regions);
  expect(scene.props.every(p => !!regions.find(p.position[0] / scene.terrain.width + .5, p.position[2] / scene.terrain.depth + .5))).toBe(true);
});
it("supplies real ground accents, preserves the requested recipe and is deterministic", () => {
  const assets = new Map(DEFAULT_ASSETS.map(a => [a.id, a]));
  for (const category of ["grass", "bush", "rock"]) {
    const accents = scene.props.filter(p => assets.get(p.assetId)?.category === category);
    expect(accents.length).toBeGreaterThan(20);
    expect(accents.length).toBeLessThan(250);
    expect(accents.every(p => p.scale > 0 && p.scale < 1.1)).toBe(true);
    if (category !== "rock") for (const p of accents) {
      const t = scene.terrain, i = (Math.round((p.position[2] / t.depth + .5) * (t.nz - 1)) * t.nx + Math.round((p.position[0] / t.width + .5) * (t.nx - 1))) * 3;
      expect(Math.min(t.colors[i], t.colors[i + 1], t.colors[i + 2])).toBeLessThan(.5);
    }
  }
  expect(scene.manifest.style?.surface).toEqual(STORYBOOK_SURFACE);
  expect(STORYBOOK_SURFACE.waterColor).toBe("#19789f");
  const again = generateScene(map, compactParameters, sha, DEFAULT_ASSETS);
  expect(again.props).toEqual(scene.props);
  expect(again.terrain).toEqual(scene.terrain);
});

it("keeps compact placements through relief reset and paints families at their intended scale", () => {
  const reset = applyStrokes(scene, [{id:"reset-compact",tool:"height",action:"erase",points:[{u:.25,v:.5}],radiusUV:.3,hardness:1,strength:1,seed:7}]);
  expect(reset.props.map(p=>p.id).sort()).toEqual(scene.props.map(p=>p.id).sort());
  for (const [family,scale] of [["conifer",.25],["shrub",.35],["grass",.9]] as const) {
    const painted = applyStrokes(scene, [{id:"compact-"+family,tool:"vegetation",action:"paint",family,points:[{u:.5,v:.5}],radiusUV:.12,hardness:1,strength:1,density:1,seed:7}]);
    const added=painted.props.filter(p=>p.id.startsWith("paint-"));
    expect(added.length).toBeGreaterThan(10);
    expect(added.every(p=>p.scale===scale)).toBe(true);
  }
});

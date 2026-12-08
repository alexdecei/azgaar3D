import { expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { parseAzgaar } from "../src/azgaar/parser";
import { generateScene } from "../src/generation/generate";
import { sampleClimate } from "../src/generation/climate";
import { DEFAULT_ASSETS } from "../src/assets/registry";
import catalog from "../src/assets/kaykit-catalog.json";
import { DEFAULT_PARAMETERS, assetSchema } from "../src/model";
import { importSceneBundle, exportSceneBundle } from "../src/export/bundle";

it("reproduces the author-approved olive/climate bundle and keeps its appearance portable", () => {
  const text = readFileSync("reference/" + readdirSync("reference").find(f => f.endsWith(".json")), "utf8"),
    sha = createHash("sha256").update(text).digest("hex"), map = parseAzgaar(text),
    actual = generateScene(map, { ...DEFAULT_PARAMETERS, biomeStyle: undefined, settlementStyle: undefined, forestStyle: "continuous", treeScale: .32 }, sha, assetSchema.array().parse(catalog)),
    accepted = importSceneBundle(new Uint8Array(readFileSync("art-comparisons/G3/variant-b.scene.zip"))).scene;
  expect(actual.terrain.heights).toEqual(accepted.terrain.heights);
  expect(actual.terrain.colors.every((v, i) => Math.abs(v - accepted.terrain.colors[i]) < 1e-12)).toBe(true);
  expect(actual.props).toEqual(accepted.props);
  expect(actual.regions).toEqual(accepted.regions);
  expect(actual.manifest.style?.materialStyle).toBe("olive-climate");
  const files = Object.fromEntries(assetSchema.array().parse(catalog).map(a => [a.path, new Uint8Array(readFileSync("public/" + a.path))]));
  const loaded = importSceneBundle(exportSceneBundle(actual, files)).scene;
  expect(loaded.terrain).toEqual(actual.terrain);
  expect(loaded.manifest.style).toEqual(actual.manifest.style);
  expect(createHash("sha256").update(text).digest("hex")).toBe(sha);
});

it("maps temperatures by explicit grid ID and tolerates missing climate without inventing a latitude", () => {
  const input = {
    info: { version: "fixture", width: 100, height: 100 },
    grid: { cells: [{ i: 90, h: 20, temp: -12 }, { i: 7, h: 30, temp: 6 }, { i: 5, h: 40, temp: 19 }], points: [[0, 0], [100, 0], [0, 100]] },
    pack: { cells: [7, 5, 90].map((g, i) => ({ i, g, p: [[0, 0], [100, 0], [0, 100]][i], h: 35, v: [0, 1, 2], biome: 11 })), vertices: [{ p: [0, 0] }, { p: [100, 0] }, { p: [0, 100] }], states: [] },
  };
  const parsed = parseAzgaar(JSON.stringify(input));
  expect(parsed.cells.map(c => c.gridTemperature)).toEqual([6, 19, -12]);
  const absent = JSON.parse(JSON.stringify(input));
  for (const c of absent.grid.cells) delete c.temp;
  const map = parseAzgaar(JSON.stringify(absent)),
    climate = sampleClimate(map, { nx: 2, nz: 2, width: 100, depth: 100, heights: [1, 1, 1, 1], land: [1, 1, 1, 1], colors: Array(12).fill(.4), biomes: [11, 11, 4, 4], regionMask: [1, 1, 1, 1] });
  expect(climate.temperatures).toEqual([null, null, null, null]);
  expect(climate.candidateSnowCoverage).toEqual([1, 1, 0, 0]);
});

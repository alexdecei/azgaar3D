import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { parseAzgaar } from "../src/azgaar/parser";
import { generateScene } from "../src/generation/generate";
import { DEFAULT_ASSETS } from "../src/assets/registry";
import { DEFAULT_PARAMETERS, parametersSchema, assetSchema } from "../src/model";
import catalog from "../src/assets/kaykit-catalog.json";
const historicalAssets = assetSchema.array().parse(catalog);
import { importSceneBundle, exportSceneBundle } from "../src/export/bundle";

describe("approved G1 relief in the production generator", () => {
  it("reproduces the accepted screenshot bundle and preserves canonical geography", () => {
    const source = readFileSync("reference/" + readdirSync("reference").find(f => f.endsWith(".json")), "utf8"),
      sha = createHash("sha256").update(source).digest("hex"),
      map = parseAzgaar(source),
      result = generateScene(map, { ...DEFAULT_PARAMETERS, biomeStyle: undefined, settlementStyle: undefined, treeScale: 1, forestStyle: undefined, materialStyle: undefined, waterStyle: undefined }, sha, historicalAssets),
      accepted = importSceneBundle(new Uint8Array(readFileSync("art-comparisons/G1/a-lowered/scene.zip"))).scene;
    expect(sha).toBe(accepted.manifest.source.sha256);
    expect(result.regions).toEqual(accepted.regions);
    for (const key of ["land", "biomes", "regionMask", "waterPatches"] as const)
      expect(result.terrain[key]).toEqual(accepted.terrain[key]);
    expect(result.terrain.heights).toHaveLength(accepted.terrain.heights.length);
    for (const key of ["heights", "colors"] as const)
      expect(result.terrain[key].every((v, i) => Math.abs(v - accepted.terrain[key][i]) < 1e-10)).toBe(true);
    for (const [current, reference] of [[result.props, accepted.props], [result.locations, accepted.locations]] as const) {
      expect(current).toHaveLength(reference.length);
      current.forEach((p, i) => {
        expect(p.position[0]).toBe(reference[i].position[0]);
        expect(p.position[2]).toBe(reference[i].position[2]);
        expect(p.position[1]).toBeCloseTo(reference[i].position[1], 10);
      });
    }
    expect(result.manifest.style?.flatShading).toBe(true);
    const files = Object.fromEntries(historicalAssets.map(a => [a.path, new Uint8Array(readFileSync("public/" + a.path))]));
    const loaded = importSceneBundle(exportSceneBundle(result, files));
    expect(loaded.scene.manifest.style).toEqual(result.manifest.style);
    expect(loaded.scene.terrain).toEqual(result.terrain);
    // Explicit historical presets are still supported, without G1 or shading changes.
    const oldParameters = parametersSchema.parse({ ...DEFAULT_PARAMETERS, biomeStyle: undefined, settlementStyle: undefined, preset: "pastoral-v1" });
    const legacy = generateScene(map, oldParameters, sha, DEFAULT_ASSETS);
    expect(legacy.manifest.style?.flatShading).toBeUndefined();
    expect(Math.max(...legacy.terrain.heights)).toBeCloseTo(7.279512791482196, 10);
    expect(Math.max(...result.terrain.heights)).toBeCloseTo(4.045780756166987, 10);
    expect(legacy.regions).toEqual(result.regions);
  });
});

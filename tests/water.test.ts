import { expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { importSceneBundle, exportSceneBundle } from "../src/export/bundle";
import { bakeWater } from "../src/generation/water";
import { DEFAULT_PARAMETERS, sceneSchema } from "../src/model";

it("bakes portable water appearance without moving land, water features, IDs or props", () => {
  const { scene: base, files } = importSceneBundle(new Uint8Array(readFileSync("art-comparisons/G3/variant-b.scene.zip")));
  const accepted = importSceneBundle(new Uint8Array(readFileSync("art-comparisons/G4/variant-b.scene.zip"))).scene;
  expect(DEFAULT_PARAMETERS.waterStyle).toBe("satin");
  for (const mode of ["matte", "satin"] as const) {
    const scene = structuredClone(base);
    bakeWater(scene, mode);
    if (mode === "satin") {
      expect(scene.terrain.oceanColors).toEqual(accepted.terrain.oceanColors);
      expect(scene.manifest.style?.water).toEqual(accepted.manifest.style?.water);
    }
    expect(scene.terrain.heights).toEqual(base.terrain.heights);
    expect(scene.terrain.colors).toEqual(base.terrain.colors);
    expect(scene.terrain.land).toEqual(base.terrain.land);
    expect(scene.terrain.waterPatches).toEqual(base.terrain.waterPatches);
    expect(scene.regions).toEqual(base.regions);
    expect(scene.props).toEqual(base.props);
    expect(scene.terrain.oceanColors).toHaveLength(scene.terrain.nx * scene.terrain.nz * 3);
    expect(scene.terrain.oceanColors!.every(c => Number.isFinite(c) && c >= 0 && c <= 1)).toBe(true);
    const loaded = importSceneBundle(exportSceneBundle(scene, files)).scene;
    expect(loaded.terrain).toEqual(scene.terrain);
    expect(loaded.manifest.style?.water).toEqual(scene.manifest.style?.water);
  }
  const bad = structuredClone(base);
  bad.terrain.oceanColors = [1, 1, 1];
  expect(() => sceneSchema.parse(bad)).toThrow(/oceanColors/);
  expect(base.terrain.oceanColors).toBeUndefined();
});

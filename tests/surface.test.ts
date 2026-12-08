import { expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { DEFAULT_SURFACE, surfaceSchema } from "../src/model";
import { grainPixels, fieldTexture, fillField } from "../src/viewer/surfaceTextures";
import { exportSceneBundle, importSceneBundle } from "../src/export/bundle";
it("ships the material recipe independently of the source and preserves all canonical buffers", () => {
  const { scene, files } = importSceneBundle(new Uint8Array(readFileSync("art-comparisons/G5/review.scene.zip"))), before = structuredClone(scene);
  scene.manifest.style = { ...scene.manifest.style!, surface: { ...DEFAULT_SURFACE, bump: .31 } };
  const loaded = importSceneBundle(exportSceneBundle(scene, files)).scene;
  expect(loaded.manifest.style?.surface).toEqual({ ...DEFAULT_SURFACE, bump: .31 });
  for (const k of ["terrain", "props", "regions", "locations", "lines"] as const) expect(loaded[k]).toEqual(before[k]);
  expect(() => surfaceSchema.parse({ ...DEFAULT_SURFACE, scale: NaN })).toThrow();
  expect(() => surfaceSchema.parse({ ...DEFAULT_SURFACE, version: 9 })).toThrow();
  expect(before.manifest.style?.surface).toBeUndefined();
});
it("creates deterministic packed textures and updates their color field without changing the terrain", () => {
  const a = grainPixels(), b = grainPixels();
  expect(a).toEqual(b); expect(a.length).toBe(128 * 128 * 4);
  expect(new Set(a).size).toBeGreaterThan(100);
  const { scene } = importSceneBundle(new Uint8Array(readFileSync("art-comparisons/G5/review.scene.zip"))),
    before = structuredClone(scene.terrain), texture = fieldTexture(scene.terrain);
  fillField(texture, scene.terrain, false);
  expect(texture.image.width).toBe(scene.terrain.nx);
  expect(texture.image.height).toBe(scene.terrain.nz);
  const colors = new Uint8Array(texture.image.data as Uint8Array);
  fillField(texture, scene.terrain, true);
  expect(texture.image.data).not.toEqual(colors);
  expect(scene.terrain).toEqual(before); texture.dispose();
});

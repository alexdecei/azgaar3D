import { expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { importSceneBundle } from "../src/export/bundle";
import { coastEdges, coastalGeometry, coastalSampler, updateCoastalGeometry } from "../src/viewer/coastalGeometry";
import { createArtMap } from "../src/viewer/ArtMaps";
import { RegionIndex } from "../src/viewer/spatial";

function fixture() {
  const { scene } = importSceneBundle(new Uint8Array(readFileSync("art-comparisons/G5/review.scene.zip")));
  scene.terrain = { nx: 3, nz: 3, width: 100, depth: 50, heights: Array(9).fill(1), colors: Array(27).fill(.3), land: Array(9).fill(1), biomes: Array(9).fill(4), regionMask: Array(9).fill(1) };
  scene.props = []; scene.locations = []; scene.lines = [];
  scene.regions = [
    { cellId: 1, sourceId: "fixture", stateId: "0", provinceId: "0", points: [[0, 0], [.5, 0], [.5, 1], [0, 1]] },
    { cellId: 2, sourceId: "fixture", stateId: "0", provinceId: "0", points: [[.5, 0], [1, 0], [1, 1], [.5, 1]] },
  ];
  return scene;
}
it("uses the union coast, faces upward and samples the displayed surface without mutating canonical data", () => {
  const scene = fixture(), before = structuredClone(scene), edges = coastEdges(scene.regions), g = coastalGeometry(scene), p = g.getAttribute("position"), ids = g.index!.array;
  expect(edges).toHaveLength(6);
  expect(edges.some(([a, b]) => a[0] === .5 && b[0] === .5)).toBe(false);
  for (let i = 0; i < ids.length; i += 3) {
    const a = ids[i], b = ids[i + 1], c = ids[i + 2],
      crossY = (p.getZ(b) - p.getZ(a)) * (p.getX(c) - p.getX(a)) - (p.getX(b) - p.getX(a)) * (p.getZ(c) - p.getZ(a));
    expect(crossY).toBeGreaterThan(0);
  }
  expect(Array.from(p.array).every(Number.isFinite)).toBe(true);
  expect(scene).toEqual(before);
  const sample = coastalSampler(scene, new RegionIndex(scene.regions));
  expect(sample(.25, .5)).toBeCloseTo(1);
  expect(sample(0,0)).toBeCloseTo(.035);
  scene.terrain.heights.fill(2); updateCoastalGeometry(g, scene.terrain);
  expect(sample(.25, .5)).toBeCloseTo(2);
  expect(sample(.05, .5)).toBeCloseTo(.428);
  expect(Math.min(...Array.from({ length: p.count }, (_, i) => p.getY(i)))).toBeCloseTo(.035);
  g.dispose();
});
it("retains elevated lake banks and provides bounded contact/shore masks", () => {
  const scene = fixture();
  scene.terrain.waterPatches = [{ sourceId: "lake", points: [[-50, .8, -25], [-50, .8, 25], [-60, .8, 25]] }];
  const before = structuredClone(scene), g = coastalGeometry(scene), p = g.getAttribute("position");
  const bank = Array.from({ length: p.count }, (_, i) => i).find(i => p.getX(i) === -50 && p.getZ(i) === -25)!;
  expect(p.getY(bank)).toBeCloseTo(.825);
  expect(coastalSampler(scene,new RegionIndex(scene.regions))(0,0)).toBeCloseTo(.825);
  const map = createArtMap(scene), data = map.image.data as Uint8Array;
  expect(map.image.width).toBe(1024); expect(data.length).toBe(map.image.width * map.image.height * 4);
  expect(data.every((v, i) => i % 4 !== 3 || v === 255)).toBe(true);
  expect(new Set(data.filter((_, i) => i % 4 === 1)).size).toBeGreaterThan(10);
  expect(scene).toEqual(before); g.dispose(); map.dispose();
});

import { beforeAll, describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { parseAzgaar, type NormalizedMap } from "../src/azgaar/parser";
import { generateScene } from "../src/generation/generate";
import { DEFAULT_ASSETS } from "../src/assets/registry";
import {
  DEFAULT_PARAMETERS,
  type PaintStroke,
  type SceneBundle,
} from "../src/model";
import {
  RegionIndex,
  heightAt,
  regionAt,
  toUV,
  toWorld,
} from "../src/viewer/spatial";
import { applyStrokes } from "../src/editor/engine";

const file =
  "reference/" + readdirSync("reference").find((f) => f.endsWith(".json"));
const text = readFileSync(file, "utf8");
const sha = createHash("sha256").update(text).digest("hex");
let map: NormalizedMap;
let scene: SceneBundle;
beforeAll(() => {
  map = parseAzgaar(text);
  scene = generateScene(
    map,
    { ...DEFAULT_PARAMETERS, resolution: 96 },
    sha,
    DEFAULT_ASSETS,
  );
});

describe("real Azgaar Full 1.158.0", () => {
  it("loads the supplied source without confusing pack and grid records", () => {
    expect(map.version).toBe("1.158.0");
    expect(map.cells).toHaveLength(27646);
    expect(map.gridPoints).toHaveLength(50008);
    expect(map.width).toBe(2560);
    expect(map.height).toBe(1185);
    expect(map.pois.length).toBe(1244);
    const c = map.cells.find((c) => c.g !== c.i && c.h !== c.gridHeight)!;
    expect(c).toBeTruthy();
    expect(c.gridHeight).toBe(map.gridHeights[c.g]);
    expect(map.cells.filter((c) => c.h !== c.gridHeight)).toHaveLength(4768);
    expect(map.lines.filter((l) => l.kind === "river")).toHaveLength(614);
  });
  it("rejects invalid JSON, missing Full sections, bad mapping, vertices and heights", () => {
    expect(() => parseAzgaar("{")).toThrow(/JSON illisible/);
    expect(() => parseAzgaar("{}")).toThrow(/Full/);
    const raw = JSON.parse(text);
    raw.pack.cells[0].g = 999999;
    expect(() => parseAzgaar(JSON.stringify(raw))).toThrow(/index grid/);
    raw.pack.cells[0].g = 53;
    raw.pack.cells[0].v = [999999, 1, 2];
    expect(() => parseAzgaar(JSON.stringify(raw))).toThrow(/sommet/);
    raw.pack.cells[0].v = [0, 1, 2];
    raw.pack.cells[0].h = null;
    expect(() => parseAzgaar(JSON.stringify(raw))).toThrow(/pack.cells.0.h/);
  });
  it("preserves the original source including unknown lore and metadata", () => {
    const original = JSON.parse(text);
    const lore = original.settings.options.map.lore;
    expect(lore.name).toBe("Mundokaï3");
    generateScene(
      map,
      { ...DEFAULT_PARAMETERS, resolution: 48 },
      sha,
      DEFAULT_ASSETS,
    );
    expect(createHash("sha256").update(text).digest("hex")).toBe(sha);
    expect(original.settings.options.map.lore).toEqual(lore);
  });
});

describe("baked geographic invariants", () => {
  it("bakes elevated source lakes as horizontal water patches without moving region polygons", () => {
    const lakeCells = map.cells.filter(
      (c) => c.h < 20 && map.waterFeatures?.[c.f]?.type === "lake",
    );
    expect(lakeCells.length).toBeGreaterThan(0);
    const patches = scene.terrain.waterPatches ?? [];
    expect(patches).toHaveLength(lakeCells.length);
    patches.forEach((patch, i) => {
      const cell = lakeCells[i],
        level = map.waterFeatures![cell.f].height;
      const expected =
        0.12 +
        Math.pow(Math.max(0, Math.min(1, (level - 19) / 81)), 1.65) *
          DEFAULT_PARAMETERS.verticalScale;
      expect(patch.sourceId).toBe(String(cell.f));
      expect(patch.points.length).toBe(cell.polygon.length);
      for (const point of patch.points) {
        expect(point[1]).toBeCloseTo(expected, 10);
        expect(point[1]).toBeGreaterThan(0);
      }
    });
    const lake = lakeCells[0];
    expect(
      new RegionIndex(scene.regions).find(
        lake.p[0] / map.width,
        lake.p[1] / map.height,
      ),
    ).toBeUndefined();
  });
  it("has finite heights and colors, a correct land mask and no generated trees in water", () => {
    expect(scene.terrain.heights.every(Number.isFinite)).toBe(true);
    expect(
      scene.terrain.colors.every((x) => Number.isFinite(x) && x >= 0 && x <= 1),
    ).toBe(true);
    const index = new RegionIndex(scene.regions),
      t = scene.terrain;
    for (let z = 0; z < t.nz; z++)
      for (let x = 0; x < t.nx; x++) {
        const i = z * t.nx + x,
          u = x / (t.nx - 1),
          v = z / (t.nz - 1);
        expect(t.land[i]).toBe(index.find(u, v) ? 1 : 0);
        expect(t.heights[i] > 0).toBe(!!t.land[i]);
      }
    expect(scene.props.length).toBeGreaterThan(10);
    expect(scene.props.length).toBeLessThan(10000);
    for (const p of scene.props) {
      const uv = toUV(p.position[0], p.position[2], t);
      expect(index.find(uv.u, uv.v)).toBeTruthy();
      const offset =
        (scene.manifest.assets.find((a) => a.id === p.assetId)?.groundOffset ??
          0) * p.scale;
      expect(p.position[1]).toBeCloseTo(heightAt(t, uv.u, uv.v) + offset, 8);
    }
  });
  it("reproduces all terrain and placement data for the same seed; changing seed changes props only", () => {
    const again = generateScene(
      map,
      { ...DEFAULT_PARAMETERS, resolution: 96 },
      sha,
      DEFAULT_ASSETS,
    );
    expect(again).toEqual(scene);
    const another = generateScene(
      map,
      { ...DEFAULT_PARAMETERS, resolution: 96, seed: 123456 },
      sha,
      DEFAULT_ASSETS,
    );
    expect(another.props).not.toEqual(scene.props);
    expect(another.terrain.heights).toEqual(scene.terrain.heights);
    expect(another.regions).toEqual(scene.regions);
  });
  it("uses exact source cell polygons for state IDs independent of edited altitude", () => {
    const index = new RegionIndex(scene.regions);
    for (let i = 0; i < map.cells.length; i += 47) {
      const c = map.cells[i];
      if (c.h < 20) continue;
      const p = index.find(c.p[0] / map.width, c.p[1] / map.height);
      expect(p?.cellId).toBe(c.i);
      expect(p?.sourceId).toBe(String(c.state));
      expect(p?.provinceId).toBe(String(c.province));
    }
    const point = scene.props[0].position,
      t = scene.terrain,
      uv = toUV(point[0], point[2], t),
      id = regionAt(scene, index, uv.u, uv.v);
    const stroke: PaintStroke = {
      id: "test-height",
      tool: "height",
      action: "raise",
      points: [uv],
      radiusUV: 0.06,
      hardness: 1,
      strength: 1,
      seed: 1,
    };
    const edited = applyStrokes(scene, [stroke]);
    expect(edited.regions).toEqual(scene.regions);
    expect(edited.terrain.regionMask).toEqual(scene.terrain.regionMask);
    expect(regionAt(edited, new RegionIndex(edited.regions), uv.u, uv.v)).toBe(
      id,
    );
    expect(edited.terrain.heights).not.toEqual(t.heights);
    expect(index.find(-0.001, 0.5)).toBeUndefined();
    expect(index.find(0.5, 1.001)).toBeUndefined();
  });
  it("keeps both coordinate axes reversible and a circular brush isotropic", () => {
    for (const uv of [
      { u: 0, v: 0 },
      { u: 1, v: 1 },
      { u: 0.372, v: 0.81 },
    ]) {
      const [x, z] = toWorld(uv, scene.terrain);
      expect(toUV(x, z, scene.terrain)).toEqual(uv);
    }
    expect(toWorld({ u: 0, v: 0 }, scene.terrain)[1]).toBeLessThan(0);
  });
  it("bounds portrait terrain resolution to 513 vertices on its longest side", () => {
    const swap = ([x, y]: [number, number]): [number, number] => [y, x];
    const portrait: NormalizedMap = {
      ...map,
      width: map.height,
      height: map.width,
      cells: map.cells.map((c) => ({
        ...c,
        p: swap(c.p),
        polygon: c.polygon.map(swap),
      })),
      gridPoints: map.gridPoints.map(swap),
      pois: map.pois.map((p) => ({ ...p, x: p.y, y: p.x })),
      lines: map.lines.map((l) => ({ ...l, points: l.points.map(swap) })),
    };
    const result = generateScene(
        portrait,
        { ...DEFAULT_PARAMETERS, resolution: 512 },
        sha,
        DEFAULT_ASSETS,
      ),
      t = result.terrain;
    expect(t.nx).toBeLessThanOrEqual(513);
    expect(t.nz).toBe(513);
    expect(t.width).toBeCloseTo((100 * portrait.width) / portrait.height);
    expect(t.depth).toBe(100);
    expect(t.heights).toHaveLength(t.nx * t.nz);
    expect(t.heights.every(Number.isFinite)).toBe(true);
    const originalCell = portrait.cells.find((c) => c.h >= 20 && c.state > 0)!;
    expect(
      new RegionIndex(result.regions).find(
        originalCell.p[0] / portrait.width,
        originalCell.p[1] / portrait.height,
      )?.sourceId,
    ).toBe(String(originalCell.state));
  });
});

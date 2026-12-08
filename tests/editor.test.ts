import { describe, expect, it } from "vitest";
import { Color } from "three";
import type { PaintStroke, SceneBundle } from "../src/model";
import {
  applyDab,
  applyStrokes,
  brushDistance,
  cloneEditableScene,
  interpolatePoints,
  sampleHeight,
  sampleStrokePath,
} from "../src/editor/engine";
import {
  activeStrokes,
  commitStroke,
  redo,
  resetLayer,
  undo,
} from "../src/editor/history";

function fixture(): SceneBundle {
  const nx = 41,
    nz = 21,
    n = nx * nz;
  return {
    manifest: {
      format: "azgaar-scene-bundle",
      formatVersion: 1,
      generator: { name: "atlas-diorama", version: "0.1.0" },
      name: "Test",
      source: {
        kind: "azgaar",
        sha256: "0".repeat(64),
        originalVersion: "1.158.0",
      },
      bounds: {
        width: 100,
        height: 50,
        verticalScale: 24,
        sourceWidth: 200,
        sourceHeight: 100,
      },
      coordinateTransform: {
        origin: "top-left",
        axes: "azgaar-xy-to-three-xz",
        invertY: false,
      },
      regionLayer: "state",
      regionCatalog: [
        {
          sourceId: "12",
          label: "Source region",
          sourceKind: "state",
          maskIndex: 1,
        },
      ],
      assets: ["conifer", "deciduous"].map((id) => ({
        id,
        label: id,
        path: `assets/${id}.glb`,
        license: "CC0",
        author: "Test",
        source: "test",
        height: 1.3,
      })),
      paths: {
        terrain: "terrain.json",
        props: "props.json",
        regions: "regions.json",
        locations: "locations.json",
        lines: "lines.json",
        regionMask: "region-id-mask.png",
      },
      cameraDefaults: { position: [0, 60, 50], target: [0, 0, 0] },
      generationSeed: 31,
    },
    terrain: {
      nx,
      nz,
      width: 100,
      depth: 50,
      heights: Array(n).fill(1),
      colors: Array(n * 3).fill(0.3),
      land: Array.from({ length: n }, (_, i) => (i % nx < 3 ? 0 : 1)),
      biomes: Array(n).fill(6),
      regionMask: Array(n).fill(1),
    },
    props: [
      {
        id: "tree-base",
        assetId: "conifer",
        position: [0, 1, 0],
        rotation: 0,
        scale: 1,
      },
    ],
    regions: [
      {
        cellId: 7,
        sourceId: "12",
        stateId: "12",
        provinceId: "3",
        points: [
          [0, 0],
          [200, 0],
          [200, 100],
          [0, 100],
        ],
      },
    ],
    locations: [],
    lines: [],
  };
}

const stroke = (overrides: Partial<PaintStroke> = {}): PaintStroke => ({
  id: "stroke-1",
  tool: "ground",
  action: "paint",
  points: [{ u: 0.5, v: 0.5 }],
  radiusUV: 0.12,
  hardness: 0.5,
  strength: 1,
  color: "#c0a16c",
  seed: 42,
  ...overrides,
});

describe("local deterministic artistic overrides", () => {
  it("keeps the selected family scale when the source world has no trees", () => {
    const base = fixture();
    base.props = [];
    base.manifest.style = { preset: "pastoral-v1", treeScale: 2 };
    const result = applyStrokes(base, [
      stroke({
        tool: "vegetation",
        action: "paint",
        family: "conifer",
        density: 1,
        hardness: 1,
        strength: 1,
      }),
    ]);
    expect(result.props.length).toBeGreaterThan(0);
    expect(result.props.every((p) => p.scale === 2)).toBe(true);
  });
  it("keeps rock accents outside vegetation changes and reprojects them with relief", () => {
    const base = fixture();
    base.manifest.assets.push({
      ...base.manifest.assets[0],
      id: "rock",
      category: "rock",
      groundOffset: -0.1,
    });
    base.props.push({
      id: "stone",
      assetId: "rock",
      position: [0, 0.9, 0],
      rotation: 0,
      scale: 1,
    });
    const paint = stroke({
      tool: "vegetation",
      action: "paint",
      family: "deciduous",
      density: 1,
      hardness: 1,
      strength: 1,
    });
    const painted = applyStrokes(base, [paint]);
    expect(painted.props.find((p) => p.id === "stone")).toEqual(base.props[1]);
    const raised = applyStrokes(base, [
      stroke({ tool: "height", action: "raise", hardness: 1, strength: 1 }),
    ]);
    expect(
      raised.props.find((p) => p.id === "stone")!.position[1],
    ).toBeGreaterThan(0.9);
    const reset = applyStrokes(base, [
      stroke({ tool: "height", action: "raise", hardness: 1, strength: 1 }),
      stroke({
        id: "restore",
        tool: "height",
        action: "erase",
        hardness: 1,
        strength: 1,
      }),
    ]);
    expect(reset.props.find((p) => p.id === "stone")).toEqual(base.props[1]);
  });
  it("paints in linear RGB, preserves water, source scene and regional IDs", () => {
    const base = fixture(),
      serialized = JSON.stringify(base);
    const result = applyStrokes(base, [stroke()]);
    const center = (10 * 41 + 20) * 3,
      target = new Color("#c0a16c");
    expect(result.terrain.colors.slice(center, center + 3)).toEqual([
      target.r,
      target.g,
      target.b,
    ]);
    expect(result.terrain.colors.slice(0, 6)).toEqual(
      base.terrain.colors.slice(0, 6),
    );
    expect(result.terrain.colors.slice(40 * 3, 40 * 3 + 3)).toEqual(
      base.terrain.colors.slice(40 * 3, 40 * 3 + 3),
    );
    expect(result.regions).toEqual(base.regions);
    expect(result.terrain.regionMask).toEqual(base.terrain.regionMask);
    expect(JSON.stringify(base)).toBe(serialized);
  });

  it("uses isotropic brush distance on rectangular maps", () => {
    expect(
      brushDistance({ u: 0.5, v: 0.5 }, { u: 0.6, v: 0.5 }, 0.5),
    ).toBeCloseTo(0.1);
    expect(
      brushDistance({ u: 0.5, v: 0.5 }, { u: 0.5, v: 0.7 }, 0.5),
    ).toBeCloseTo(0.1);
  });

  it("interpolates fast drags continuously and replays exactly the preview dabs", () => {
    const base = fixture(),
      path = [
        { u: 0.15, v: 0.5 },
        ...interpolatePoints(
          { u: 0.15, v: 0.5 },
          { u: 0.85, v: 0.5 },
          0.045,
          0.5,
        ),
      ];
    const paint = stroke({ radiusUV: 0.045, points: path });
    const preview = structuredClone(base);
    for (const point of path) applyDab(preview, base, paint, point);
    expect(applyStrokes(base, [paint])).toEqual(preview);
    for (let x = 6; x < 34; x++)
      expect(preview.terrain.colors[(10 * 41 + x) * 3]).not.toBe(0.3);
  });

  it("fixed arclength sampling is invariant to event segmentation along a straight drag", () => {
    const a = sampleStrokePath(
      [
        { u: 0.1, v: 0.5 },
        { u: 0.9, v: 0.5 },
      ],
      0.05,
      0.5,
    );
    const b = sampleStrokePath(
      [
        { u: 0.1, v: 0.5 },
        { u: 0.3, v: 0.5 },
        { u: 0.31, v: 0.5 },
        { u: 0.67, v: 0.5 },
        { u: 0.9, v: 0.5 },
      ],
      0.05,
      0.5,
    );
    expect(a.length).toBe(b.length);
    a.forEach((point, i) => {
      expect(point.u).toBeCloseTo(b[i].u, 10);
      expect(point.v).toBeCloseTo(b[i].v, 10);
    });
  });

  it("raises, lowers, smooths and flattens locally while locking coastal vertices", () => {
    const base = fixture(),
      center = 10 * 41 + 20;
    const raised = applyStrokes(base, [
      stroke({ tool: "height", action: "raise" }),
    ]);
    expect(raised.terrain.heights[center]).toBeGreaterThan(1);
    expect(raised.terrain.heights[0]).toBe(1);
    expect(raised.props[0].position[1]).toBeCloseTo(
      sampleHeight(raised.terrain, 0.5, 0.5),
    );
    const lower = applyStrokes(base, [
      stroke({ tool: "height", action: "lower" }),
    ]);
    expect(lower.terrain.heights[center]).toBeLessThan(1);
    const coast = applyStrokes(base, [
      stroke({
        tool: "height",
        action: "raise",
        points: [{ u: 0.075, v: 0.5 }],
      }),
    ]);
    expect(coast.terrain.heights[10 * 41 + 3]).toBe(1);
    const peaked = fixture();
    peaked.terrain.heights[center] = 8;
    expect(
      applyStrokes(peaked, [stroke({ tool: "height", action: "smooth" })])
        .terrain.heights[center],
    ).toBeLessThan(8);
    expect(
      applyStrokes(base, [
        stroke({ tool: "height", action: "flatten", targetHeight: 4 }),
      ]).terrain.heights[center],
    ).toBeGreaterThan(1);
    expect(raised.regions).toEqual(base.regions);
    expect(raised.terrain.land).toEqual(base.terrain.land);
  });

  it("places a few deterministic trees locally, excludes water and supports zero density and erase", () => {
    const base = fixture(),
      vegetation = stroke({
        tool: "vegetation",
        family: "deciduous",
        density: 0.6,
        radiusUV: 0.07,
      });
    const result = applyStrokes(base, [vegetation]);
    expect(result).toEqual(applyStrokes(base, [vegetation]));
    expect(result.props.length).toBeGreaterThan(0);
    expect(result.props.length).toBeLessThan(35);
    expect(result.props.every((p) => p.assetId === "deciduous")).toBe(true);
    for (const p of result.props)
      expect(
        result.terrain.land[
          Math.round((p.position[2] / 50 + 0.5) * 20) * 41 +
            Math.round((p.position[0] / 100 + 0.5) * 40)
        ],
      ).toBe(1);
    const erased = applyStrokes(base, [
      vegetation,
      stroke({
        tool: "vegetation",
        action: "erase",
        radiusUV: 0.15,
        hardness: 1,
      }),
    ]);
    expect(erased.props).toEqual(base.props);
    const noTrees = applyStrokes(base, [
      stroke({
        tool: "vegetation",
        family: "conifer",
        density: 0,
        hardness: 1,
      }),
    ]);
    expect(noTrees.props).toHaveLength(0);
    expect(() =>
      applyStrokes(base, [stroke({ tool: "vegetation", family: "absent" })]),
    ).toThrow(/modèle/);
  });

  it("hides steep-slope trees without losing them, then restores them when relief is erased", () => {
    const base = fixture(),
      point = { u: 0.525, v: 0.5 };
    const steepen = stroke({
      tool: "height",
      action: "raise",
      radiusUV: 0.012,
      hardness: 1,
      points: Array.from({ length: 60 }, () => point),
    });
    const hidden = applyStrokes(base, [steepen]);
    expect(hidden.props.find((p) => p.id === "tree-base")).toBeUndefined();
    const restore = stroke({
      id: "restore",
      tool: "height",
      action: "erase",
      radiusUV: 0.012,
      hardness: 1,
      points: [point],
    });
    const restored = applyStrokes(base, [steepen, restore]);
    expect(restored.props).toEqual(base.props);
    expect(restored.terrain.heights).toEqual(base.terrain.heights);
    // Live preview cache can be cloned without sharing state or losing hidden props.
    const preview = cloneEditableScene(hidden);
    applyDab(preview, base, restore, point);
    expect(preview.props).toEqual(base.props);
    expect(hidden.props).toHaveLength(0);
  });

  it("preserves original POI and river offsets and restores their altitude after a relief reset", () => {
    const base = fixture();
    base.props = [];
    base.locations = [
      {
        sourceId: "93",
        sourceKind: "burg",
        label: "Canonical town",
        capital: true,
        position: [0, 1.18, 0],
      },
    ];
    base.lines = [
      {
        sourceId: "17",
        kind: "river",
        width: 0.1,
        points: [
          [0, 1.035, 0],
          [2, 1.035, 0],
        ],
      },
    ];
    const raise = stroke({ tool: "height", action: "raise" });
    const raised = applyStrokes(base, [raise]);
    expect(raised.locations[0].position[1]).toBeGreaterThan(
      base.locations[0].position[1],
    );
    expect(raised.lines[0].points[0][1]).toBeGreaterThan(
      base.lines[0].points[0][1],
    );
    const erased = applyStrokes(base, [
      raise,
      stroke({ tool: "height", action: "erase", hardness: 1 }),
    ]);
    expect(erased.locations).toEqual(base.locations);
    expect(erased.lines).toEqual(base.lines);
  });

  it("vegetation replacements update hidden candidates, preserving the latest family after relief reset", () => {
    const base = fixture();
    const vegetation = stroke({
      tool: "vegetation",
      family: "deciduous",
      density: 1,
      radiusUV: 0.08,
      hardness: 1,
    });
    const painted = applyStrokes(base, [vegetation]);
    const chosen = painted.props.reduce((a, b) =>
      Math.hypot(a.position[0], a.position[2]) <
      Math.hypot(b.position[0], b.position[2])
        ? a
        : b,
    );
    const x = Math.round((chosen.position[0] / 100 + 0.5) * 40),
      z = Math.round((chosen.position[2] / 50 + 0.5) * 20);
    const point = { u: (x + 1) / 40, v: z / 20 };
    const steepen = stroke({
      id: "steepen",
      tool: "height",
      action: "raise",
      radiusUV: 0.012,
      hardness: 1,
      points: Array.from({ length: 60 }, () => point),
    });
    const hidden = applyStrokes(base, [vegetation, steepen]);
    expect(hidden.props.find((p) => p.id === chosen.id)).toBeUndefined();
    const replace = stroke({ ...vegetation, id: "replace", family: "conifer" });
    const reset = stroke({
      id: "restore",
      tool: "height",
      action: "erase",
      radiusUV: 0.012,
      hardness: 1,
      points: [point],
    });
    const result = applyStrokes(base, [vegetation, steepen, replace, reset]);
    expect(result.props.find((p) => p.id === chosen.id)?.assetId).toBe(
      "conifer",
    );
    expect(result.props.find((p) => p.id === "tree-base")).toBeUndefined();
    // A full layer reset uses the same restoration path and remains one transaction.
    const history = resetLayer(
      { strokes: [vegetation, steepen], historyCursor: 2 },
      "height",
      0.5,
    );
    const resetResult = applyStrokes(base, activeStrokes(history));
    expect(resetResult.props).toEqual(painted.props);
    expect(resetResult.terrain.heights).toEqual(base.terrain.heights);
  });
});

describe("transactional persisted history", () => {
  it("undoes a whole drag, preserves redo across serialization, branches on new paint", () => {
    const s = stroke({
      points: [
        { u: 0.3, v: 0.5 },
        { u: 0.4, v: 0.5 },
        { u: 0.5, v: 0.5 },
      ],
    });
    const first = commitStroke(
      { strokes: [], historyCursor: 0, source: "immutable" },
      s,
    );
    const undone = undo(first);
    expect(activeStrokes(undone)).toHaveLength(0);
    const saved = JSON.parse(JSON.stringify(undone));
    expect(activeStrokes(redo(saved))).toEqual([s]);
    const branched = commitStroke(undone, stroke({ id: "new" }));
    expect(branched.strokes).toHaveLength(1);
    expect(branched.strokes[0].id).toBe("new");
    expect(branched.source).toBe("immutable");
  });

  it("resets only one layer and makes reset itself undoable", () => {
    const base = fixture();
    const h = commitStroke(
      commitStroke({ strokes: [], historyCursor: 0 }, stroke()),
      stroke({ tool: "height", action: "raise", id: "height" }),
    );
    const reset = resetLayer(h, "ground", 0.5);
    const result = applyStrokes(base, activeStrokes(reset));
    expect(result.terrain.colors).toEqual(base.terrain.colors);
    expect(result.terrain.heights).not.toEqual(base.terrain.heights);
    expect(applyStrokes(base, activeStrokes(undo(reset)))).toEqual(
      applyStrokes(base, activeStrokes(h)),
    );
  });
});

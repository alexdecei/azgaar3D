import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { LEGACY_ASSETS as DEFAULT_ASSETS } from "../src/assets/registry";
import { assetSchema, DEFAULT_PARAMETERS } from "../src/model";
import { validateGlb } from "../src/export/assets";
import { exportSceneBundle, importSceneBundle } from "../src/export/bundle";
import { parseAzgaar } from "../src/azgaar/parser";
import { generateScene } from "../src/generation/generate";
import catalog from "../src/assets/kaykit-catalog.json";
import { unzipSync } from "fflate";

describe("verified KayKit registry and portable assets", () => {
  it("uses a bounded FREE selection with real embedded models, measured pivots, source names and notices", () => {
    expect(
      readdirSync("public/assets/kaykit")
        .filter((f) => f.endsWith(".glb"))
        .sort(),
    ).toEqual(catalog.map((a) => a.path.split("/").pop()!).sort());
    expect(DEFAULT_ASSETS.length).toBeGreaterThanOrEqual(12);
    expect(DEFAULT_ASSETS.length).toBeLessThanOrEqual(18);
    expect(new Set(DEFAULT_ASSETS.map((a) => a.id)).size).toBe(
      DEFAULT_ASSETS.length,
    );
    for (const a of DEFAULT_ASSETS) {
      expect(assetSchema.parse(a)).toEqual(a);
      expect(a.pack?.tier).toBe("FREE");
      expect(a.author).toBe("Kay Lousberg");
      expect(a.license).toBe("CC0-1.0");
      expect(a.licenseText).toContain("Creative Commons Zero");
      expect(a.sourceFile).toMatch(/\.gltf$/);
      expect(a.normalization?.pivot).toBe("bottom-center");
      expect(
        a.normalization!.scale * a.normalization!.sourceHeight,
      ).toBeCloseTo(a.height, 8);
      expect(a.materials).toBeUndefined();
      expect(() =>
        validateGlb(new Uint8Array(readFileSync("public/" + a.path))),
      ).not.toThrow();
    }
    expect(DEFAULT_ASSETS.filter(a=>a.id===a.familyId&&a.category!=="rock").map((a) => a.id)).toEqual([
      "conifer",
      "deciduous",
      "shrub",
      "grass",
    ]);
    expect(DEFAULT_ASSETS.filter((a) => a.category === "conifer")).toHaveLength(
      3,
    );
  });
  it("exports exactly the referenced models and preserves appearance, variants and placements", () => {
    const source = readFileSync(
        "reference/" +
          readdirSync("reference").find((f) => f.endsWith(".json")),
        "utf8",
      ),
      map = parseAzgaar(source),
      hash = createHash("sha256").update(source).digest("hex");
    const scene = generateScene(
        map,
        { ...DEFAULT_PARAMETERS, biomeStyle:undefined, settlementStyle:"none", resolution: 96 },
        hash,
        DEFAULT_ASSETS,
      ),
      files = Object.fromEntries(
        DEFAULT_ASSETS.map((a) => [
          a.path,
          new Uint8Array(readFileSync("public/" + a.path)),
        ]),
      );
    const zip = exportSceneBundle(scene, files),
      loaded = importSceneBundle(zip),
      used = new Set(scene.props.map((p) => p.assetId));
    expect(new Set(loaded.scene.manifest.assets.map((a) => a.id))).toEqual(
      used,
    );
    expect(loaded.scene.props).toEqual(scene.props);
    expect(loaded.scene.terrain).toEqual(scene.terrain);
    expect(
      Object.keys(unzipSync(zip)).filter((p) => p.endsWith(".glb")).length,
    ).toBe(used.size);
    for (const a of loaded.scene.manifest.assets)
      expect(a).toEqual(DEFAULT_ASSETS.find((e) => e.id === a.id));
    const treeIds = new Set(
      DEFAULT_ASSETS.filter(
        (a) => a.category === "conifer" || a.category === "broadleaf",
      ).map((a) => a.id),
    );
    for (const p of scene.props.filter((p) => treeIds.has(p.assetId)))
      expect(p.scale).toBeGreaterThanOrEqual(DEFAULT_PARAMETERS.treeScale * .86);
    for (const p of scene.props.filter((p) => treeIds.has(p.assetId)))
      expect(p.scale).toBeLessThanOrEqual(DEFAULT_PARAMETERS.treeScale * 1.14);
  });
});

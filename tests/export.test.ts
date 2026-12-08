import { describe, expect, it } from "vitest";
import { strToU8, strFromU8, zipSync, unzipSync } from "fflate";
import { exportSceneBundle, importSceneBundle } from "../src/export/bundle";
import {
  base64ToBytes,
  bytesToBase64,
  validateGlb,
} from "../src/export/assets";
import {
  hashText,
  parseProject,
  serializeProject,
} from "../src/export/project";
import {
  DEFAULT_PARAMETERS,
  type DioramaProject,
  type SceneBundle,
} from "../src/model";

function glb(document: object = { asset: { version: "2.0" } }): Uint8Array {
  const text = JSON.stringify(document);
  const json = strToU8(text.padEnd(Math.ceil(text.length / 4) * 4, " "));
  const bytes = new Uint8Array(20 + json.length);
  const header = new DataView(bytes.buffer);
  header.setUint32(0, 0x46546c67, true);
  header.setUint32(4, 2, true);
  header.setUint32(8, bytes.length, true);
  header.setUint32(12, json.length, true);
  header.setUint32(16, 0x4e4f534a, true);
  bytes.set(json, 20);
  return bytes;
}

const tree = {
  id: "deciduous",
  label: "Feuillu",
  path: "assets/tree.glb",
  license: "CC0-1.0",
  author: "Test author",
  source: "https://example.com/tree",
  height: 3,
};
function scene(): SceneBundle {
  return {
    manifest: {
      format: "azgaar-scene-bundle",
      formatVersion: 1,
      generator: { name: "atlas-diorama", version: "0.1.0" },
      name: "Fixture",
      source: {
        kind: "azgaar",
        sha256: "a".repeat(64),
        originalVersion: "1.158.0",
      },
      bounds: {
        width: 100,
        height: 50,
        verticalScale: 20,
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
          sourceId: "6",
          sourceKind: "state",
          label: "Original six",
          maskIndex: 301,
        },
      ],
      assets: [{ ...tree }],
      paths: {
        terrain: "terrain.json",
        props: "props.json",
        regions: "regions.json",
        locations: "locations.json",
        lines: "lines.json",
        regionMask: "region-id-mask.png",
      },
      cameraDefaults: { position: [80, 90, 80], target: [0, 0, 0] },
      generationSeed: 42,
    },
    terrain: {
      nx: 2,
      nz: 2,
      width: 100,
      depth: 50,
      heights: [1, 2, 1, 2],
      colors: [0.2, 0.3, 0.1, 0.2, 0.3, 0.1, 0.2, 0.3, 0.1, 0.2, 0.3, 0.1],
      land: [1, 1, 1, 1],
      biomes: [5, 5, 5, 5],
      regionMask: [301, 301, 301, 301],
    },
    props: [
      {
        id: "tree-1",
        assetId: "deciduous",
        position: [0, 1, 0],
        rotation: 0.2,
        scale: 1,
      },
    ],
    regions: [
      {
        cellId: 42,
        sourceId: "6",
        stateId: "6",
        provinceId: "82",
        points: [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ],
      },
    ],
    locations: [
      {
        sourceId: "7",
        sourceKind: "burg",
        label: "A city",
        position: [1, 1, 0],
        capital: true,
      },
    ],
    lines: [
      {
        sourceId: "1",
        kind: "river",
        width: 0.2,
        points: [
          [0, 1, 0],
          [1, 2, 1],
        ],
      },
    ],
  };
}
const files = () => ({ "assets/tree.glb": glb() });
function rewrite(
  bytes: Uint8Array,
  fn: (entries: Record<string, Uint8Array>) => void,
): Uint8Array {
  const entries = unzipSync(bytes);
  fn(entries);
  return zipSync(entries);
}

describe("SceneBundle display-only contract", () => {
  it("round-trips baked terrain, props, exact polygons, original IDs, GLB and 24-bit region mask", () => {
    const original = scene();
    const result = importSceneBundle(exportSceneBundle(original, files()));
    expect(result.scene).toEqual(original);
    expect(result.files).toEqual(files());
    expect(result.scene.regions[0].provinceId).toBe("82");
    const entries = unzipSync(exportSceneBundle(original, files()));
    expect(Object.keys(entries)).toContain("licenses/assets.json");
    expect(strFromU8(entries["manifest.json"])).not.toContain("strokes");
    expect(entries["source.json"]).toBeUndefined();
  });
  it("exports byte-identical ZIP for identical inputs", () => {
    expect(exportSceneBundle(scene(), files())).toEqual(
      exportSceneBundle(scene(), files()),
    );
  });
  it("fails for an unknown asset reference and missing GLB", () => {
    expect(() => exportSceneBundle(scene(), {})).toThrow(/asset absent/);
    const value = scene();
    value.props[0].assetId = "cherry-missing";
    expect(() => exportSceneBundle(value, files())).toThrow(
      /famille végétale inconnue/,
    );
  });
  it("rejects wrong versions, path traversal, missing files, malformed heights and wrong masks", () => {
    const bytes = exportSceneBundle(scene(), files());
    expect(() =>
      importSceneBundle(
        rewrite(bytes, (e) => {
          const m = JSON.parse(strFromU8(e["manifest.json"]));
          m.formatVersion = 2;
          e["manifest.json"] = strToU8(JSON.stringify(m));
        }),
      ),
    ).toThrow(/manifest incompatible/);
    expect(() =>
      importSceneBundle(
        rewrite(bytes, (e) => {
          e["..\/escape.json"] = strToU8("{}");
        }),
      ),
    ).toThrow(/dangereux/);
    expect(() =>
      importSceneBundle(
        rewrite(bytes, (e) => {
          delete e["assets/tree.glb"];
        }),
      ),
    ).toThrow(/asset absent/);
    expect(() =>
      importSceneBundle(
        rewrite(bytes, (e) => {
          const t = JSON.parse(strFromU8(e["terrain.json"]));
          t.heights = [1];
          e["terrain.json"] = strToU8(JSON.stringify(t));
        }),
      ),
    ).toThrow(/longueur attendue/);
    expect(() =>
      importSceneBundle(
        rewrite(bytes, (e) => {
          e["region-id-mask.png"] = new Uint8Array([1, 2, 3]);
        }),
      ),
    ).toThrow(/masque PNG illisible/);
  });
  it("does not allow manifest paths to overwrite assets or reserved metadata", () => {
    const value = scene();
    value.manifest.paths.terrain = "assets/tree.glb";
    expect(() => exportSceneBundle(value, files())).toThrow(/réservé/);
  });
  it("rejects unsafe asset paths and non-finite geometry before export", () => {
    const value = scene();
    value.manifest.assets[0].path = "https://example.com/tree.glb";
    expect(() => exportSceneBundle(value, files())).toThrow(/incompatible/);
    const invalid = scene();
    invalid.terrain.heights[0] = NaN;
    expect(() => exportSceneBundle(invalid, files())).toThrow(/incompatible/);
  });
});

describe("editable project", () => {
  async function project(): Promise<DioramaProject> {
    const json =
      '{"info":{"version":"1.158.0"},"lore":{"unknown":"preserved"}}\n';
    return {
      format: "azgaar-diorama-project",
      version: 1,
      source: {
        type: "azgaar-full-json",
        sha256: await hashText(json),
        json,
        name: "source.json",
      },
      parameters: DEFAULT_PARAMETERS,
      assets: [{ ...tree, data: bytesToBase64(glb()) }],
      strokes: [
        {
          id: "stroke-1",
          tool: "ground",
          action: "paint",
          points: [{ u: 0.5, v: 0.4 }],
          radiusUV: 0.05,
          hardness: 0.5,
          strength: 0.7,
          color: "#aabbcc",
          seed: 9,
        },
      ],
      historyCursor: 0,
    };
  }
  it("preserves original source text, overrides, assets and undo cursor after reload", async () => {
    const original = await project();
    expect(await parseProject(serializeProject(original))).toEqual(original);
    expect(await hashText(original.source.json)).toBe(original.source.sha256);
    expect(base64ToBytes(original.assets[0].data!)).toEqual(glb());
  });
  it("rejects modified source and invalid history cursor", async () => {
    const value = await project();
    value.source.json += " ";
    await expect(parseProject(JSON.stringify(value))).rejects.toThrow(
      /SHA-256/,
    );
    value.historyCursor = 42;
    expect(() => serializeProject(value)).toThrow(/Historique invalide/);
  });
  it("rejects unavailable family and malformed custom GLB", async () => {
    const value = await project();
    value.strokes[0] = {
      ...value.strokes[0],
      tool: "vegetation",
      family: "cherry-missing",
    };
    expect(() => serializeProject(value)).toThrow(/famille végétale absente/);
    const other = await project();
    other.assets[0].data = bytesToBase64(new Uint8Array([1, 2, 3]));
    await expect(parseProject(JSON.stringify(other))).rejects.toThrow(
      /GLB invalide/,
    );
  });
  it("requires embedded assets so the project is portable", async () => {
    const value = await project();
    delete value.assets[0].data;
    expect(() => serializeProject(value)).toThrow(/asset embarqué absent/);
  });
});

describe("self-contained GLB validation", () => {
  it("accepts embedded glTF and rejects external buffers and textures", () => {
    expect(() => validateGlb(glb())).not.toThrow();
    expect(() =>
      validateGlb(
        glb({
          asset: { version: "2.0" },
          buffers: [{ uri: "remote.bin", byteLength: 12 }],
        }),
      ),
    ).toThrow(/non autonome/);
    expect(() =>
      validateGlb(
        glb({
          asset: { version: "2.0" },
          images: [{ uri: "https://example.com/tree.png" }],
        }),
      ),
    ).toThrow(/non autonome/);
    expect(() =>
      validateGlb(
        glb({ asset: { version: "2.0" }, buffers: [{ byteLength: 12 }] }),
      ),
    ).toThrow(/tronqué/);
  });
});

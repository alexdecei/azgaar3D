import { readFile, readdir, mkdir, writeFile } from "node:fs/promises";
import { performance } from "node:perf_hooks";
import { cpus } from "node:os";
import { isDeepStrictEqual } from "node:util";
import { parseAzgaar } from "../src/azgaar/parser";
import { generateScene } from "../src/generation/generate";
import { DEFAULT_ASSETS } from "../src/assets/registry";
import { DEFAULT_PARAMETERS, type DioramaProject } from "../src/model";
import { exportSceneBundle, importSceneBundle } from "../src/export/bundle";
import {
  hashText,
  parseProject,
  serializeProject,
} from "../src/export/project";
import { bytesToBase64 } from "../src/export/assets";

const file = (await readdir("reference")).find((f) => f.endsWith(".json"));
if (!file) throw new Error("Place an Azgaar Full JSON in reference/");
const source = await readFile("reference/" + file, "utf8"),
  sha256 = await hashText(source);
const files = Object.fromEntries(
  await Promise.all(
    DEFAULT_ASSETS.map(async (a) => [
      a.path,
      new Uint8Array(await readFile("public/" + a.path)),
    ]),
  ),
);
let start = performance.now();
const map = parseAzgaar(source),
  parseMs = performance.now() - start;
start = performance.now();
const scene = generateScene(map, DEFAULT_PARAMETERS, sha256, DEFAULT_ASSETS),
  generationMs = performance.now() - start;
start = performance.now();
const zip = exportSceneBundle(scene, files),
  exportMs = performance.now() - start;
start = performance.now();
const loaded = importSceneBundle(zip),
  importMs = performance.now() - start;
if (
  !isDeepStrictEqual(scene.props, loaded.scene.props) ||
  !isDeepStrictEqual(scene.terrain, loaded.scene.terrain)
)
  throw new Error("Example round-trip mismatch");
await mkdir("examples", { recursive: true });
const name = map.name
  .normalize("NFD")
  .replace(/\p{Diacritic}/gu, "")
  .replace(/[^a-zA-Z0-9-]+/g, "-")
  .toLowerCase();
await writeFile(`examples/${name}.scene.zip`, zip);
if (process.argv.includes("--project")) {
  const project: DioramaProject = {
    format: "azgaar-diorama-project",
    version: 1,
    source: { type: "azgaar-full-json", json: source, name: map.name, sha256 },
    parameters: {...DEFAULT_PARAMETERS,...(scene.manifest.style?.biomeZones?{biomeOverrides:Object.fromEntries(scene.manifest.style.biomeZones.map(z=>[z.stateId,z.biome]))}:{})},
    assets: DEFAULT_ASSETS.map((a) => ({
      ...a,
      data: bytesToBase64(files[a.path]),
    })),
    strokes: [],
    historyCursor: 0,
  };
  const encoded = serializeProject(project);
  await parseProject(encoded);
  await writeFile(`examples/${name}.azd`, encoded);
}
const counts = Object.fromEntries(
  ["conifer", "broadleaf", "bush", "grass", "rock"].map((c) => [
    c,
    scene.props.filter(
      (p) => DEFAULT_ASSETS.find((a) => a.id === p.assetId)?.category === c,
    ).length,
  ]),
);
const report = {
  measuredAt: new Date().toISOString(),
  environment: {
    platform: process.platform,
    node: process.version,
    cpu: cpus()[0]?.model,
  },
  source: { file, bytes: Buffer.byteLength(source), sha256 },
  parameters: DEFAULT_PARAMETERS,
  timingsMs: {
    parse: Math.round(parseMs),
    generate: Math.round(generationMs),
    export: Math.round(exportMs),
    import: Math.round(importMs),
  },
  scene: {
    nx: scene.terrain.nx,
    nz: scene.terrain.nz,
    terrainVertices: scene.terrain.nx * scene.terrain.nz,
    terrainTriangles: (scene.terrain.nx - 1) * (scene.terrain.nz - 1) * 2,
    props: scene.props.length,
    counts,
    registeredModels: DEFAULT_ASSETS.length,
    exportedModels: loaded.scene.manifest.assets.length,
    locations: scene.locations.length,
    regions: scene.manifest.regionCatalog.length,
    lakeCells: scene.terrain.waterPatches?.length ?? 0,
    zipBytes: zip.length,
  },
  fps: null,
  note: "Node CPU timings, one run; not a GPU benchmark. Browser QA uses SwiftShader and demand rendering, no representative hardware FPS measured.",
};
await writeFile(
  "docs/PERFORMANCE.json",
  JSON.stringify(report, null, 2) + "\n",
);
console.log(JSON.stringify(report, null, 2));

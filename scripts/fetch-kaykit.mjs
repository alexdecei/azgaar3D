// Official free tier only. Session cookies / signed URLs stay in memory.
import { mkdir, writeFile } from "node:fs/promises";
import { posix } from "node:path";
import { unzipSync } from "fflate";
import { NodeIO } from "@gltf-transform/core";

const page = await fetch("https://kaylousberg.itch.io/kaykit-forest/purchase");
if (!page.ok) throw new Error("KayKit purchase page unavailable");
const html = await page.text();
const token =
  html.match(/<meta[^>]+name="csrf_token"[^>]+content="([^"]+)"/)?.[1] ??
  html.match(/<meta[^>]+name="csrf_token"[^>]+value="([^"]+)"/)?.[1];
if (!token) throw new Error("KayKit download CSRF token not found");
const cookie = page.headers
  .getSetCookie()
  .map((c) => c.split(";")[0])
  .join("; ");
const link = await fetch(
  "https://kaylousberg.itch.io/kaykit-forest/file/13520330?source=view_game&as_props=1",
  {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Cookie: cookie,
      Referer: "https://kaylousberg.itch.io/kaykit-forest/purchase",
      "X-Requested-With": "XMLHttpRequest",
    },
    body: new URLSearchParams({ csrf_token: token }),
  },
);
if (!link.ok) throw new Error("KayKit free download unavailable");
const { url } = await link.json();
if (!url) throw new Error("KayKit free download URL absent");
const download = await fetch(url);
if (!download.ok) throw new Error("KayKit archive unavailable");
const zipBytes = new Uint8Array(await download.arrayBuffer());
await mkdir(".tmp", { recursive: true });
await writeFile(".tmp/kaykit-free.zip", zipBytes);
const archive = unzipSync(zipBytes);
const inventory = Object.keys(archive).filter((k) => k.endsWith(".gltf"));
await writeFile(
  ".tmp/kaykit-inventory.json",
  JSON.stringify(inventory, null, 2),
);
console.log("Official FREE inventory:", inventory.length, "glTF models");
await mkdir("public/assets/kaykit", { recursive: true });
await mkdir("public/licenses", { recursive: true });
const selection = [
  {
    id: "conifer",
    familyId: "conifer",
    label: "Conifères",
    category: "conifer",
    name: "Tree_4_A_Color1",
    height: 1.5,
  },
  {
    id: "conifer-b",
    familyId: "conifer",
    label: "Conifère B",
    category: "conifer",
    name: "Tree_4_B_Color1",
    height: 1.5,
  },
  {
    id: "conifer-c",
    familyId: "conifer",
    label: "Conifère C",
    category: "conifer",
    name: "Tree_4_C_Color1",
    height: 1.5,
  },
  {
    id: "deciduous",
    familyId: "deciduous",
    label: "Feuillu arrondi",
    category: "broadleaf",
    name: "Tree_1_A_Color1",
    height: 1.3,
  },
  {
    id: "deciduous-b",
    familyId: "deciduous",
    label: "Feuillu arrondi B",
    category: "broadleaf",
    name: "Tree_1_B_Color1",
    height: 1.3,
  },
  {
    id: "broadleaf-wide",
    familyId: "broadleaf-wide",
    label: "Feuillu étalé",
    category: "broadleaf",
    name: "Tree_3_A_Color1",
    height: 1.2,
  },
  {
    id: "broadleaf-wide-b",
    familyId: "broadleaf-wide",
    label: "Feuillu étalé B",
    category: "broadleaf",
    name: "Tree_3_B_Color1",
    height: 1.2,
  },
  {
    id: "shrub",
    familyId: "shrub",
    label: "Buissons",
    category: "bush",
    name: "Bush_1_A_Color1",
    height: 0.42,
  },
  {
    id: "shrub-b",
    familyId: "shrub",
    label: "Buisson étalé",
    category: "bush",
    name: "Bush_3_A_Color1",
    height: 0.42,
  },
  {
    id: "grass",
    familyId: "grass",
    label: "Touffes",
    category: "grass",
    name: "Grass_1_A_Color1",
    height: 0.2,
  },
  {
    id: "grass-b",
    familyId: "grass",
    label: "Touffes fines",
    category: "grass",
    name: "Grass_2_A_Color1",
    height: 0.2,
  },
  {
    id: "rock",
    familyId: "rock",
    label: "Roche",
    category: "rock",
    name: "Rock_1_A_Color1",
    height: 0.42,
  },
  {
    id: "rock-b",
    familyId: "rock",
    label: "Roche haute",
    category: "rock",
    name: "Rock_1_D_Color1",
    height: 0.5,
  },
  {
    id: "rock-c",
    familyId: "rock",
    label: "Affleurement",
    category: "rock",
    name: "Rock_3_A_Color1",
    height: 0.6,
  },
];
const license = Object.keys(archive).find((k) => /license\.txt$/i.test(k));
if (!license) throw new Error("KayKit license missing");
const licenseText = new TextDecoder().decode(archive[license]).trim();
const io = new NodeIO(),
  catalog = [];
for (const entry of selection) {
  const key = inventory.find((k) => k.endsWith("/" + entry.name + ".gltf"));
  if (!key) throw new Error("Official FREE asset missing: " + entry.name);
  const json = JSON.parse(new TextDecoder().decode(archive[key])),
    resources = {};
  for (const resource of [...(json.buffers ?? []), ...(json.images ?? [])]) {
    if (!resource.uri) continue;
    const path = posix.normalize(posix.join(posix.dirname(key), resource.uri));
    if (!archive[path])
      throw new Error("Missing embedded resource: " + resource.uri);
    resources[resource.uri] = archive[path];
  }
  const doc = await io.readJSON({ json, resources });
  const min = [Infinity, Infinity, Infinity],
    max = [-Infinity, -Infinity, -Infinity];
  let triangles = 0;
  for (const mesh of doc.getRoot().listMeshes())
    for (const primitive of mesh.listPrimitives()) {
      const position = primitive.getAttribute("POSITION"),
        a = position.getMin([0, 0, 0]),
        b = position.getMax([0, 0, 0]);
      for (let i = 0; i < 3; i++) {
        min[i] = Math.min(min[i], a[i]);
        max[i] = Math.max(max[i], b[i]);
      }
      triangles +=
        (primitive.getIndices()?.getCount() ?? position.getCount()) / 3;
    }
  const bytes = await io.writeBinary(doc);
  await writeFile("public/assets/kaykit/" + entry.name + ".glb", bytes);
  catalog.push({
    id: entry.id,
    label: entry.label,
    category: entry.category,
    familyId: entry.familyId,
    path: "assets/kaykit/" + entry.name + ".glb",
    sourceFile: posix.basename(key),
    variant: entry.name.split("_")[2],
    height: entry.height,
    groundOffset: entry.category === "rock" ? -entry.height * 0.25 : 0,
    author: "Kay Lousberg",
    license: "CC0-1.0",
    licenseText,
    source: "https://kaylousberg.itch.io/kaykit-forest",
    pack: {
      name: "KayKit Forest Nature Pack",
      version: "1.0",
      tier: "FREE",
      date: "2025-04-29",
    },
    normalization: {
      pivot: "bottom-center",
      upAxis: "Y",
      sourceHeight: max[1] - min[1],
      sourcePivot: [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2],
      scale: entry.height / (max[1] - min[1]),
    },
    triangles,
    restrictions:
      "No EXTRA/SOURCE content. CC0; do not claim authorship or resell unchanged as an asset pack.",
    ...(entry.category !== "rock"
      ? { foliage: { saturation: 0.6, brightness: 0.92 } }
      : {}),
  });
  console.log(entry.name, bytes.length, "bytes", triangles, "triangles");
}
await mkdir("src/assets", { recursive: true });
await mkdir("docs/assets", { recursive: true });
await writeFile(
  "src/assets/kaykit-catalog.json",
  JSON.stringify(catalog, null, 2) + "\n",
);
await writeFile(
  "docs/assets/kaykit-free-inventory.json",
  JSON.stringify(inventory, null, 2) + "\n",
);
await writeFile("public/licenses/kaykit-forest.txt", archive[license]);
await writeFile(
  "public/licenses/kaykit-provenance.txt",
  "KayKit Forest Nature FREE 1.0 — Kay Lousberg\nhttps://kaylousberg.itch.io/kaykit-forest\nCC0-1.0, official Free download, 2026-11-13.\nSelected " +
    catalog.length +
    " models; see src/assets/kaykit-catalog.json.\nConverted from glTF+bin+shared forest_texture.png into standalone GLB (@gltf-transform/core MIT). Geometry, UVs and atlas preserved. Leaf-only desaturation is a manifest appearance parameter; trunks and rocks are not tinted.\n",
);

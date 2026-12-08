import { readFile, readdir, mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { chromium } from "@playwright/test";
import { parseAzgaar } from "../../src/azgaar/parser";
import { generateScene } from "../../src/generation/generate";
import { DEFAULT_ASSETS } from "../../src/assets/registry";
import { DEFAULT_PARAMETERS } from "../../src/model";
import { exportSceneBundle, importSceneBundle } from "../../src/export/bundle";
import { FOREST_PRESETS, forestVariant } from "./forests";

const dir = "art-comparisons/G2";
await mkdir(dir, { recursive: true });
const sourceFile = (await readdir("reference")).find(f => f.endsWith(".json"))!,
  source = await readFile("reference/" + sourceFile, "utf8"),
  sha = createHash("sha256").update(source).digest("hex"),
  base = generateScene(parseAzgaar(source), { ...DEFAULT_PARAMETERS, materialStyle: undefined, waterStyle: undefined, settlementStyle: undefined }, sha, DEFAULT_ASSETS),
  canonical = JSON.stringify([base.terrain, base.regions, base.locations, base.lines]),
  files = Object.fromEntries(await Promise.all(DEFAULT_ASSETS.map(async a => [a.path, new Uint8Array(await readFile("public/" + a.path))]))),
  scenes = FOREST_PRESETS.map(p => forestVariant(base, p));
const aIds = scenes[0].props.filter(p => p.id.startsWith("forest-")).map(p => p.id),
  bById = new Map(scenes[1].props.map(p => [p.id, p]));
if (!aIds.length || !aIds.every(id => bById.has(id))) throw new Error("B must extend A, with same candidate positions");
if (scenes[0].props.some(p => p.id.startsWith("forest-") && JSON.stringify(p) !== JSON.stringify(bById.get(p.id)))) throw new Error("Shared forest candidates changed position/appearance");
for (let i = 0; i < scenes.length; i++) {
  const s = scenes[i], p = FOREST_PRESETS[i];
  if (JSON.stringify([s.terrain, s.regions, s.locations, s.lines]) !== canonical) throw new Error("Non-vegetation layer changed");
  if (s.props.length > 10000 || s.props.some(p => !p.position.every(Number.isFinite))) throw new Error("Placement budget/finite violation");
  if (i === 0 && JSON.stringify(forestVariant(base, p).props) !== JSON.stringify(s.props)) throw new Error("Non-reproducible forests");
  const zip = exportSceneBundle(s, files), loaded = importSceneBundle(zip);
  if (JSON.stringify(loaded.scene.props) !== JSON.stringify(s.props) || JSON.stringify(loaded.scene.terrain) !== JSON.stringify(s.terrain)) throw new Error("Bundle round-trip changed scene");
  await writeFile(`${dir}/variant-${p.id}.scene.zip`, zip);
  await writeFile(`${dir}/variant-${p.id}.json`, JSON.stringify({ ...p, sourceFile, sha, parameters: DEFAULT_PARAMETERS, status: p.id === "b" ? "Validé par auteur" : "Non retenu", gate: "G2", actualTrees: s.props.filter(p => p.id.startsWith("forest-")).length }, null, 2));
}
// A fixed forest-rich window shared by both, plus the approved G1 mountain view.
const forest = scenes[0].props.filter(p => p.id.startsWith("forest-")), buckets = new Map<string, typeof forest>();
for (const p of forest) {
  const k = `${Math.floor(p.position[0] / 5)},${Math.floor(p.position[2] / 5)}`, bucket = buckets.get(k) ?? [];
  bucket.push(p); buckets.set(k, bucket);
}
const grove = [...buckets.values()].sort((a, b) => b.length - a.length)[0],
  tx = grove.reduce((s, p) => s + p.position[0], 0) / grove.length,
  tz = grove.reduce((s, p) => s + p.position[2], 0) / grove.length,
  ty = grove.reduce((s, p) => s + p.position[1], 0) / grove.length,
  g1 = JSON.parse(await readFile("art-comparisons/G1/cameras.json", "utf8")),
  cameras = { global: base.manifest.cameraDefaults, detail: { position: [tx + 5, ty + 9, tz + 12], target: [tx, ty, tz] }, mountain: g1.detail };
await writeFile(`${dir}/cameras.json`, JSON.stringify(cameras, null, 2));
const browser = await chromium.launch({ channel: "chromium", headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), errors: string[] = [], metrics = [];
  let fiber = "";
  page.on("request", r => { if (r.url().includes("@react-three_fiber.js")) fiber = r.url(); });
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(process.env.READER_URL ?? "http://127.0.0.1:5175");
  for (const p of FOREST_PRESETS) {
    await page.getByLabel("Ouvrir SceneBundle").setInputFiles(`${dir}/variant-${p.id}.scene.zip`);
    await page.locator("canvas").waitFor({ state: "visible" });
    await page.waitForTimeout(2500);
    for (const [view, camera] of Object.entries(cameras)) {
      await page.evaluate(async ({ url, camera }) => {
        const { _roots } = await import(url), s = (Array.from(_roots.values())[0] as any).store.getState();
        s.camera.position.set(...camera.position); s.controls.target.set(...camera.target); s.controls.update(); s.invalidate();
      }, { url: fiber, camera });
      await page.waitForTimeout(1300);
      await page.screenshot({ path: `${dir}/${p.id}-${view}.png` });
      metrics.push(await page.evaluate(async ({ url, id, view }) => {
        const { _roots } = await import(url), s = (Array.from(_roots.values())[0] as any).store.getState();
        return { id, view, calls: s.gl.info.render.calls, triangles: s.gl.info.render.triangles };
      }, { url: fiber, id: p.id, view }));
    }
  }
  if (errors.length) throw new Error(errors.join("\n"));
  await writeFile(`${dir}/metrics.json`, JSON.stringify({ metrics, errors, note: "SwiftShader logiciel ; aucun FPS matériel revendiqué. Même terrain G1 validé, seed, source, caméra et lumière. Seule la continuité forestière change." }, null, 2));
  console.log(JSON.stringify({ trees: scenes.map(s => s.props.filter(p => p.id.startsWith("forest-")).length), metrics }));
} finally { await browser.close(); }
await writeFile(`${dir}/comparison.html`, `<!doctype html><meta charset="utf-8"><title>G2 — Forêts A/B</title><style>body{font:16px system-ui;background:#edf0e8;color:#283b2d;margin:20px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}img{width:100%}h2{font-size:18px}</style><h1>G2 — Petits arbres, deux continuités de forêt</h1><p>Même relief abaissé validé, mêmes arbres, échelle, caméra et lumière. Seule l’étendue des masses forestières change.</p><div class="grid">${FOREST_PRESETS.map(p => `<section><h2>${p.id.toUpperCase()} — ${p.label}</h2><img src="${p.id}-detail.png"><img src="${p.id}-global.png"><img src="${p.id}-mountain.png"></section>`).join("")}</div><p>Neige/climat, palette, eau et symboles de villes restent en attente de G3–G5.</p>`);

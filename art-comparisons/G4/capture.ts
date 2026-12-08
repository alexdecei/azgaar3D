import { readFile, readdir, writeFile, mkdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { chromium } from "@playwright/test";
import { DEFAULT_PARAMETERS } from "../../src/model";
import { DEFAULT_ASSETS } from "../../src/assets/registry";
import { parseAzgaar } from "../../src/azgaar/parser";
import { generateScene } from "../../src/generation/generate";
import { exportSceneBundle, importSceneBundle } from "../../src/export/bundle";
import { WATER_PRESETS, bakeWater } from "./water";

const dir = "art-comparisons/G4";
await mkdir(dir, { recursive: true });
const file = (await readdir("reference")).find(f => f.endsWith(".json"))!,
  text = await readFile("reference/" + file, "utf8"), sha = createHash("sha256").update(text).digest("hex"),
  base = generateScene(parseAzgaar(text), { ...DEFAULT_PARAMETERS, settlementStyle: undefined }, sha, DEFAULT_ASSETS),
  files = Object.fromEntries(await Promise.all(DEFAULT_ASSETS.map(async a => [a.path, new Uint8Array(await readFile("public/" + a.path))]))),
  scenes = WATER_PRESETS.map(p => { const s = structuredClone(base); bakeWater(s, p.mode); return s; });
const canonical = JSON.stringify([base.terrain.heights, base.terrain.colors, base.terrain.land, base.terrain.biomes, base.terrain.regionMask, base.terrain.waterPatches, base.regions, base.props, base.locations, base.lines]);
for (let i = 0; i < scenes.length; i++) {
  const s = scenes[i], p = WATER_PRESETS[i], t = s.terrain;
  if (JSON.stringify([t.heights, t.colors, t.land, t.biomes, t.regionMask, t.waterPatches, s.regions, s.props, s.locations, s.lines]) !== canonical) throw new Error("Non-water layer changed");
  if (!t.oceanColors?.every(c => Number.isFinite(c) && c >= 0 && c <= 1)) throw new Error("Invalid water colors");
  const zip = exportSceneBundle(s, files), loaded = importSceneBundle(zip);
  if (!isDeepStrictEqual(loaded.scene.terrain, t)) throw new Error("Water round-trip mismatch");
  await writeFile(`${dir}/variant-${p.id}.scene.zip`, zip);
  await writeFile(`${dir}/variant-${p.id}.json`, JSON.stringify({ ...p, sha, parameters: DEFAULT_PARAMETERS, status: p.id === "b" ? "Validé par auteur" : "Non retenu", common: "G1 abaissé, forêts B et palette olive G3 approuvés ; seule l’apparence de l’eau change (teinte, variation et rugosité), lumière identique" }, null, 2));
}
const g1 = JSON.parse(await readFile("art-comparisons/G1/cameras.json", "utf8")),
  g2 = JSON.parse(await readFile("art-comparisons/G2/cameras.json", "utf8")),
  cameras = { global: g1.global, detail: g2.detail, mountain: g1.detail };
await writeFile(`${dir}/cameras.json`, JSON.stringify(cameras, null, 2));
const browser = await chromium.launch({ channel: "chromium", headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), errors: string[] = [], metrics = [];
  let fiber = "";
  page.on("request", r => { if (r.url().includes("@react-three_fiber.js")) fiber = r.url(); });
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(process.env.READER_URL ?? "http://127.0.0.1:5175");
  for (const p of WATER_PRESETS) {
    await page.getByLabel("Ouvrir SceneBundle").setInputFiles(`${dir}/variant-${p.id}.scene.zip`);
    await page.locator("canvas").waitFor({ state: "visible" }); await page.waitForTimeout(2500);
    for (const [view, camera] of Object.entries(cameras)) {
      await page.evaluate(async ({ url, camera }) => {
        const { _roots } = await import(url), s = (Array.from(_roots.values())[0] as any).store.getState();
        s.camera.position.set(...camera.position); s.controls.target.set(...camera.target); s.controls.update(); s.invalidate();
      }, { url: fiber, camera });
      await page.waitForTimeout(1200); await page.screenshot({ path: `${dir}/${p.id}-${view}.png` });
    }
    metrics.push(await page.evaluate(async ({ url, id }) => {
      const { _roots } = await import(url), s = (Array.from(_roots.values())[0] as any).store.getState();
      return { id, calls: s.gl.info.render.calls, triangles: s.gl.info.render.triangles };
    }, { url: fiber, id: p.id }));
  }
  if (errors.length) throw new Error(errors.join("\n"));
  await writeFile(`${dir}/metrics.json`, JSON.stringify({ errors, metrics, note: "Même source/seed/caméras/lumière, géométrie terrestre et placements identiques ; couleurs océaniques baked. Logiciel SwiftShader ; pas de FPS matériel." }, null, 2));
  console.log(JSON.stringify({ metrics, errors }));
} finally { await browser.close(); }
await writeFile(`${dir}/comparison.html`, `<!doctype html><meta charset="utf-8"><title>G4 — Eau et lumière</title><style>body{font:16px system-ui;background:#edf0e8;color:#283b2d;margin:20px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}img{width:100%}h2{font-size:18px}</style><h1>G4 — Eau et lumière climatique</h1><p>Même relief abaissé, forêts continues et palette olive validés. A : eau mate plus douce ; B : eau plus bleue, variations et éclat subtils. Éclairage naturel identique.</p><div class="grid">${WATER_PRESETS.map(p => `<section><h2>${p.id.toUpperCase()} — ${p.label}</h2><img src="${p.id}-detail.png"><img src="${p.id}-mountain.png"><img src="${p.id}-global.png"></section>`).join("")}</div><p>Implantations encore provisoires ; eau en attente du choix auteur. Comparaison réelle du viewer Three.js.</p>`);

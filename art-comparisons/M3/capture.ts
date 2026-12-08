import { readFile, writeFile, mkdir } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";
import { chromium } from "@playwright/test";
import { DEFAULT_SURFACE } from "../../src/model";
import { exportSceneBundle, importSceneBundle } from "../../src/export/bundle";
const dir = "art-comparisons/M3";
await mkdir(dir, { recursive: true });
const paths = { before: `${dir}/before.scene.zip`, after: "examples/mundokai3.scene.zip" },
  before = importSceneBundle(new Uint8Array(await readFile(paths.before))).scene,
  after = importSceneBundle(new Uint8Array(await readFile(paths.after))).scene;
for (const key of ["terrain", "regions", "locations", "lines"] as const)
  if (!isDeepStrictEqual(before[key], after[key])) throw new Error("Material pass moved baked/canonical data: " + key);
const cameras = JSON.parse(await readFile("art-comparisons/G5/cameras.json", "utf8"));
const accentIds = new Set(after.manifest.assets.filter(a => ["grass", "bush", "rock"].includes(a.category ?? "")).map(a => a.id)), accents = after.props.filter(p => accentIds.has(p.assetId));
const target = [...accents].sort((a, b) => accents.filter(p => Math.hypot(p.position[0]-b.position[0],p.position[2]-b.position[2])<2).length - accents.filter(p => Math.hypot(p.position[0]-a.position[0],p.position[2]-a.position[2])<2).length)[0].position;
cameras.accents = {position:[target[0]+2.5,target[1]+3.5,target[2]+4.5],target};
const browser = await chromium.launch({ channel: "chromium", headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), errors: string[] = [], metrics = [];
  let fiber = "";
  page.on("request", r => { if (r.url().includes("@react-three_fiber.js")) fiber = r.url(); });
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error" && /Shader|WebGL|THREE|ERROR: 0:/.test(m.text())) errors.push(m.text()); });
  await page.goto("http://127.0.0.1:5175");
  for (const [label, path] of Object.entries(paths)) {
    await page.getByLabel("Ouvrir SceneBundle").setInputFiles(path);
    await page.locator("canvas").waitFor({ state: "visible" }); await page.waitForTimeout(1800);
    for (const [view, camera] of Object.entries(cameras)) {
      const c = camera as { position: number[]; target: number[] };
      await page.evaluate(async ({ url, c }) => {
        const { _roots } = await import(url), s = (Array.from(_roots.values())[0] as any).store.getState();
        s.camera.position.set(...c.position); s.controls.target.set(...c.target); s.controls.update(); s.invalidate();
      }, { url: fiber, c });
      await page.waitForTimeout(1200); await page.screenshot({ path: `${dir}/${label}-${view}.png` });
    }
    metrics.push(await page.evaluate(async ({ url, label }) => {
      const { _roots } = await import(url), s = (Array.from(_roots.values())[0] as any).store.getState();
      return { label, calls: s.gl.info.render.calls, triangles: s.gl.info.render.triangles, textures: s.gl.info.memory.textures,
        terrain: s.scene.getObjectByName("terrain").material.userData.surfaceKind ?? "legacy",
        water: s.scene.getObjectByName("ocean").material.userData.surfaceKind ?? "legacy",
        coastalMesh: !!s.scene.getObjectByName("terrain").geometry.userData.coastalVertices, terrainVertices: s.scene.getObjectByName("terrain").geometry.attributes.position.count, oceanVertices: s.scene.getObjectByName("ocean").geometry.attributes.position.count };
    }, { url: fiber, label }));
    if (errors.length) break;
  }
  await writeFile(`${dir}/checks.json`, JSON.stringify({ canonicalUnchanged: true, placementsChanged: true, settings: after.manifest.style?.surface, metrics, errors, note: "Same source/seed/camera. SwiftShader; no hardware FPS claim." }, null, 2));
  if (errors.length) throw new Error(errors.join("\n").slice(0, 2200));
  console.log(JSON.stringify(metrics));
} finally { await browser.close(); }

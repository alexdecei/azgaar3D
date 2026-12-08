import { chromium, expect, type Page } from "@playwright/test";
import { readFile, writeFile } from "node:fs/promises";
import { importSceneBundle } from "../../src/export/bundle";
import { RegionIndex, heightAt } from "../../src/viewer/spatial";
const dir = "art-comparisons/M3", { scene } = importSceneBundle(new Uint8Array(await readFile("examples/mundokai3.scene.zip"))), t = scene.terrain;
const regions = new RegionIndex(scene.regions);
let uv: { u: number; v: number } | undefined;
for (let z = Math.floor(t.nz * .56); z < t.nz * .8 && !uv; z++) for (let x = Math.floor(t.nx * .57); x < t.nx * .75; x++) {
  const i = z * t.nx + x, p = { u: x / (t.nx - 1), v: z / (t.nz - 1) };
  if (regions.find(p.u, p.v) && [i, i - 2, i + 2, i - t.nx * 2, i + t.nx * 2].every(j => t.land[j])) { uv = p; break; }
}
if (!uv) throw new Error("Missing paint target");
const browser = await chromium.launch({ channel: "chromium", headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), errors: string[] = [];
  let fiber = "";
  page.on("request", r => { if (r.url().includes("@react-three_fiber.js")) fiber = r.url(); });
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error" && /Shader|WebGL|THREE|ERROR: 0:/.test(m.text())) errors.push(m.text()); });
  await page.goto("http://127.0.0.1:5173");
  await expect(page.locator(".loading-overlay")).toBeHidden({ timeout: 120000 });
  await expect(page.locator(".scene-stats")).toContainText(/\d+k triangles/);
  const state = () => page.evaluate(async url => {
    const { _roots } = await import(url), s = (Array.from(_roots.values())[0] as any).store.getState(), terrain = s.scene.getObjectByName("terrain"), ocean = s.scene.getObjectByName("ocean");
    const hashes: string[] = [];
    for (const a of [terrain.geometry.attributes.color.array, terrain.geometry.attributes.position.array]) {
      const d = await crypto.subtle.digest("SHA-256", new Float32Array(a).buffer);
      hashes.push(Array.from(new Uint8Array(d)).map(v => v.toString(16).padStart(2, "0")).join(""));
    }
    return { colors: hashes[0], heights: hashes[1], roughness: terrain.material.roughness, waterVertices: ocean.geometry.attributes.position.count, shader: ocean.material.userData.surfaceKind };
  }, fiber);
  await page.getByRole("button", { name: "Matériaux et lumière", exact: true }).click();
  await expect(page.getByRole("complementary", { name: "Atelier de matériaux" })).toBeVisible();
  await page.getByLabel("Matité du sol", { exact: true }).press("Home");
  await page.getByLabel("Présence des textures", { exact: true }).press("End");
  await expect.poll(async () => (await state()).roughness).toBe(.4);
  const actorCheck = await page.evaluate(async url => {
    const { _roots } = await import(url), s = (Array.from(_roots.values())[0] as any).store.getState();
    return { houses: !!s.scene.getObjectByName("settlement-bodies"), removed: !!s.scene.getObjectByName("asset:broadleaf-wide") || !!s.scene.getObjectByName("asset:broadleaf-wide-b"), accents: ["shrub", "grass", "rock"].every(id => !!s.scene.getObjectByName("asset:" + id)) };
  }, fiber);
  expect(actorCheck).toEqual({ houses: false, removed: false, accents: true });
  const changed = await state();
  expect(changed.waterVertices).toBe(4); expect(changed.shader).toBe("continuous-water-v1");
  await page.screenshot({ path: `${dir}/workshop.png` });
  const wait = page.waitForEvent("download");
  await page.getByRole("button", { name: "Sauvegarder", exact: true }).click();
  await (await wait).saveAs(`${dir}/workshop.azd`);
  const project = JSON.parse(await readFile(`${dir}/workshop.azd`, "utf8"));
  expect(project.parameters.forestStyle).toBe("compact"); expect(project.parameters.treeScale).toBe(.25); expect(project.parameters.settlementStyle).toBe("none");
  expect(project.parameters.surface.artStyle).toBe("storybook-v1");
  expect(project.parameters.surface.roughness).toBe(.4); expect(project.parameters.surface.detail).toBe(1);
  await page.locator('input[accept=".json,.azd,.zip"]').setInputFiles(`${dir}/workshop.azd`);
  await expect(page.locator(".loading-overlay")).toBeHidden({ timeout: 120000 });
  await expect.poll(state, { timeout: 30000 }).toEqual(changed);
  await page.getByRole("button", { name: "Fermer les matériaux", exact: true }).click();
  await page.getByRole("button", { name: "Éditer", exact: true }).click();
  await page.getByRole("button", { name: "Sol", exact: true }).click();
  await page.getByRole("button", { name: "Terre ocre", exact: true }).click();
  const p = await page.evaluate(async ({ url, point }) => {
    const { _roots } = await import(url), s = (Array.from(_roots.values())[0] as any).store.getState(), v = s.camera.position.clone().set(...point).project(s.camera); return { x: v.x, y: v.y };
  }, { url: fiber, point: [(uv.u - .5) * t.width, heightAt(t, uv.u, uv.v), (uv.v - .5) * t.depth] });
  const b = (await page.locator("canvas").boundingBox())!, x = b.x + (p.x + 1) * b.width / 2, y = b.y + (1 - p.y) * b.height / 2;
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 45, y + 12, { steps: 5 }); await page.mouse.up();
  await expect(page.locator(".panel-heading")).toContainText("1 retouche");
  await expect.poll(async () => (await state()).colors).not.toBe(changed.colors);
  const painted = await state(); expect(painted.heights).toBe(changed.heights);
  await page.keyboard.press("Control+z"); await expect.poll(state).toEqual(changed);
  await page.keyboard.press("Control+Shift+z"); await expect.poll(state).toEqual(painted);
  await page.screenshot({ path: `${dir}/workshop-painted.png` });
  const exporting = page.waitForEvent("download"); await page.getByRole("button", { name: "Exporter la scène", exact: true }).click();
  await (await exporting).saveAs(`${dir}/workshop.scene.zip`);
  const loaded = importSceneBundle(new Uint8Array(await readFile(`${dir}/workshop.scene.zip`))).scene;
  expect(loaded.manifest.style?.surface).toEqual(project.parameters.surface);
  expect(loaded.regions).toEqual(scene.regions);
  await page.close();
  const reader = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), requests: string[] = [];
  let readerFiber = "";
  reader.on("request", r => { requests.push(r.url()); if (r.url().includes("@react-three_fiber.js")) readerFiber = r.url(); }); reader.on("pageerror", e => errors.push(e.message));
  reader.on("console", m => { if (m.type() === "error" && /Shader|WebGL|THREE|ERROR: 0:/.test(m.text())) errors.push(m.text()); });
  await reader.goto("http://127.0.0.1:5175"); await reader.getByLabel("Ouvrir SceneBundle").setInputFiles(`${dir}/workshop.scene.zip`);
  await reader.locator("canvas").waitFor({ state: "visible" }); await reader.waitForTimeout(1500);
  await reader.mouse.move(700, 500); await reader.mouse.wheel(0, -150); await reader.waitForTimeout(600);
  await reader.screenshot({ path: `${dir}/workshop-reader.png` });
  const accentIds = new Set(loaded.manifest.assets.filter(a => ["grass", "bush", "rock"].includes(a.category ?? "")).map(a => a.id)),
    accents = loaded.props.filter(p => accentIds.has(p.assetId));
  const target = [...accents].sort((a, b) => accents.filter(p => Math.hypot(p.position[0] - b.position[0], p.position[2] - b.position[2]) < 2).length - accents.filter(p => Math.hypot(p.position[0] - a.position[0], p.position[2] - a.position[2]) < 2).length)[0].position;
  await reader.evaluate(async ({url, target}) => {
    const { _roots } = await import(url), s = (Array.from(_roots.values())[0] as any).store.getState();
    s.camera.position.set(target[0] + 2.5, target[1] + 3.5, target[2] + 4.5); s.controls.target.set(...target); s.controls.update(); s.invalidate();
  }, {url: readerFiber, target});
  await reader.waitForTimeout(1200); await reader.screenshot({path: `${dir}/accents-close.png`});
  if (requests.some(u => /sample-source|azgaar\/parser|generation\/|editor\//.test(u))) throw new Error("Reader depends on source/editor");
  if (errors.length) throw new Error(errors.join("\n").slice(0, 2000));
  await writeFile(`${dir}/workshop-checks.json`, JSON.stringify({ status: "pass", actorCheck, changed, painted, errors, checks: ["live controls", "recipe saved and reloaded exactly", "ground stroke", "Undo/Redo", "baked geography unchanged", "independent reader shaders and navigation"] }, null, 2));
  console.log("Material workshop: live settings, project reload, brush/history and independent reader passed");
} finally { await browser.close(); }

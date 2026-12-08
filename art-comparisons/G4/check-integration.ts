import { chromium, expect } from "@playwright/test";
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { importSceneBundle } from "../../src/export/bundle";
import { RegionIndex, heightAt } from "../../src/viewer/spatial";

const { scene } = importSceneBundle(new Uint8Array(await readFile("examples/mundokai3.scene.zip"))),
  t = scene.terrain, regions = new RegionIndex(scene.regions),
  expectedWater = createHash("sha256").update(new Uint8Array(Float32Array.from(t.oceanColors!).buffer)).digest("hex");
let uv: { u: number; v: number } | undefined;
for (let z = Math.floor(t.nz * .56); z < t.nz * .8 && !uv; z++)
  for (let x = Math.floor(t.nx * .57); x < t.nx * .75; x++) {
    const i = z * t.nx + x, point = { u: x / (t.nx - 1), v: z / (t.nz - 1) };
    if (regions.find(point.u, point.v)?.sourceId !== "0" && [i, i - 2, i + 2, i - t.nx * 2, i + t.nx * 2].every(j => t.land[j])) { uv = point; break; }
  }
if (!uv) throw new Error("No inland brush target");
const browser = await chromium.launch({ channel: "chromium", headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), errors: string[] = [];
  let fiber = "";
  page.on("request", r => { if (r.url().includes("@react-three_fiber.js")) fiber = r.url(); });
  page.on("pageerror", e => errors.push(e.message));
  await page.goto("http://127.0.0.1:5173");
  await expect(page.locator(".loading-overlay")).toBeHidden({ timeout: 120000 });
  await expect(page.locator("canvas")).toBeVisible();
  await expect(page.locator(".scene-stats")).toContainText(/\d+k triangles/);
  await page.getByRole("button", { name: "Éditer", exact: true }).click();
  await page.getByRole("button", { name: "Sol", exact: true }).click();
  await page.getByRole("button", { name: "Terre ocre", exact: true }).click();
  const snapshot = () => page.evaluate(async url => {
    const { _roots } = await import(url), s = (Array.from(_roots.values())[0] as any).store.getState(),
      terrain = s.scene.getObjectByName("terrain"), water = s.scene.getObjectByName("ocean");
    const hashes: string[] = [];
    for (const array of [terrain.geometry.attributes.color.array, terrain.geometry.attributes.position.array, water.geometry.attributes.color.array]) {
      const digest = await crypto.subtle.digest("SHA-256", new Float32Array(array).buffer);
      hashes.push(Array.from(new Uint8Array(digest)).map(v => v.toString(16).padStart(2, "0")).join(""));
    }
    return { colors: hashes[0], heights: hashes[1], water: hashes[2], roughness: water.material.roughness };
  }, fiber);
  const before = await snapshot();
  expect(before.water).toBe(expectedWater); expect(before.roughness).toBe(.38);
  const p = await page.evaluate(async ({ url, point }) => {
    const { _roots } = await import(url), s = (Array.from(_roots.values())[0] as any).store.getState(), v = s.camera.position.clone().set(...point).project(s.camera);
    return { x: v.x, y: v.y };
  }, { url: fiber, point: [(uv.u - .5) * t.width, heightAt(t, uv.u, uv.v), (uv.v - .5) * t.depth] });
  const bounds = (await page.locator("canvas").boundingBox())!, x = bounds.x + (p.x + 1) * bounds.width / 2, y = bounds.y + (1 - p.y) * bounds.height / 2;
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 45, y + 12, { steps: 5 }); await page.mouse.up();
  await expect(page.locator(".panel-heading")).toContainText("1 retouche");
  await expect.poll(async () => (await snapshot()).colors).not.toBe(before.colors);
  const painted = await snapshot();
  expect(painted.heights).toBe(before.heights); expect(painted.water).toBe(before.water);
  await page.keyboard.press("Control+z");
  await expect.poll(snapshot).toEqual(before);
  await page.keyboard.press("Control+Shift+z");
  await expect.poll(snapshot).toEqual(painted);
  await page.keyboard.down("Space"); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 40, y, { steps: 3 }); await page.mouse.up(); await page.keyboard.up("Space");
  await expect(page.locator(".panel-heading")).toContainText("1 retouche");
  await page.getByRole("button", { name: "Vue globale", exact: true }).click();
  await page.screenshot({ path: "art-comparisons/G4/integration-studio.png" });
  await expect(page.getByRole("alert")).toHaveCount(0);
  if (errors.length) throw new Error(errors.join("\n"));
  await writeFile("art-comparisons/G4/integration-check.json", JSON.stringify({ status: "pass", before, painted, checks: ["default water matches accepted baked colors", "satin material", "ground stroke", "Undo/Redo exact buffers", "water and heights preserved", "Space pan does not paint"], errors }, null, 2));
  console.log("G4 default, brush, Undo/Redo and navigation passed");
} finally { await browser.close(); }

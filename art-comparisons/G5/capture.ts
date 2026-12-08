import { readFile, writeFile, mkdir } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";
import { chromium, expect } from "@playwright/test";
import { importSceneBundle, exportSceneBundle } from "../../src/export/bundle";

const choice = process.argv[2]?.toLowerCase();
if (choice !== "a" && choice !== "b" && choice !== "symbols") throw new Error("Passer le choix G4 explicite A/B, ou symbols pour le contrôle technique sur G3 sans choisir G4.");
const dir = choice === "symbols" ? "art-comparisons/G5/symbols-check" : "art-comparisons/G5";
await mkdir(dir, { recursive: true });
const input = choice === "symbols" ? "art-comparisons/G3/variant-b.scene.zip" : `art-comparisons/G4/variant-${choice}.scene.zip`;
const { scene: base, files } = importSceneBundle(new Uint8Array(await readFile(input))),
  scene = structuredClone(base);
scene.manifest.style = { ...scene.manifest.style!, settlementStyle: "cartographic" };
const zip = exportSceneBundle(scene, files), loaded = importSceneBundle(zip).scene;
for (const key of ["terrain", "props", "regions", "locations", "lines"] as const)
  if (!isDeepStrictEqual(loaded[key], base[key])) throw new Error("Canonical/baked data changed: " + key);
await writeFile(`${dir}/review.scene.zip`, zip);
const previous = JSON.parse(await readFile("art-comparisons/G4/cameras.json", "utf8")),
  center = previous.detail.target,
  capital = scene.locations.filter(p => p.sourceKind === "burg" && p.capital && p.position[1] > .5)
    .sort((a, b) => Math.hypot(a.position[0] - center[0], a.position[2] - center[2]) - Math.hypot(b.position[0] - center[0], b.position[2] - center[2]))[0];
if (!capital) throw new Error("Pas de capitale source pour la vérification de clic");
const [x, y, z] = capital.position,
  cameras: Record<string, { position: [number, number, number]; target: [number, number, number] }> = { ...previous, settlement: { position: [x + 1.8, y + 2.4, z + 3.4], target: [x, y, z] } };
await writeFile(`${dir}/cameras.json`, JSON.stringify(cameras, null, 2));
const browser = await chromium.launch({ channel: "chromium", headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), errors: string[] = [], requests: string[] = [], metrics = [];
  let fiber = "";
  page.on("request", r => { requests.push(r.url()); if (r.url().includes("@react-three_fiber.js")) fiber = r.url(); });
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(process.env.READER_URL ?? "http://127.0.0.1:5175");
  await page.getByLabel("Ouvrir SceneBundle").setInputFiles(`${dir}/review.scene.zip`);
  await page.locator("canvas").waitFor({ state: "visible" }); await page.waitForTimeout(2200);
  let represented = 0;
  for (const [view, camera] of Object.entries(cameras)) {
    const stats = await page.evaluate(async ({ url, camera }) => {
      const { _roots } = await import(url), s = (Array.from(_roots.values())[0] as any).store.getState(),
        bodies = s.scene.getObjectByName("settlement-bodies"), roofs = s.scene.getObjectByName("settlement-roofs");
      if (!bodies?.count || roofs?.count !== bodies.count) throw new Error("Instances urbaines manquantes");
      s.camera.position.set(...camera.position); s.controls.target.set(...camera.target); s.controls.update(); s.invalidate();
      return { bodies: bodies.count, roofs: roofs.count };
    }, { url: fiber, camera });
    represented = stats.bodies;
    await page.waitForTimeout(1200); await page.screenshot({ path: `${dir}/${view}.png` });
    metrics.push({ view, ...stats });
  }
  // Project a real house from the source capital, then click its rendered glyph.
  const projected = await page.evaluate(async ({ url, id }) => {
    const { _roots } = await import(url), s = (Array.from(_roots.values())[0] as any).store.getState(),
      bodies = s.scene.getObjectByName("settlement-bodies"), index = bodies.userData.sourceIds.indexOf(id),
      a = bodies.instanceMatrix.array,
      p = s.camera.position.clone().set(a[index * 16 + 12], a[index * 16 + 13], a[index * 16 + 14]).project(s.camera);
    if (index < 0) throw new Error("Capitale absente des glyphes terrestres");
    return { x: p.x, y: p.y, calls: s.gl.info.render.calls, triangles: s.gl.info.render.triangles };
  }, { url: fiber, id: capital.sourceId });
  const bounds = (await page.locator("canvas").boundingBox())!;
  await page.mouse.click(bounds.x + (projected.x + 1) * bounds.width / 2, bounds.y + (1 - projected.y) * bounds.height / 2);
  await expect(page.getByTestId("region-status")).toContainText(`POI ${capital.sourceId}`);
  await page.screenshot({ path: `${dir}/settlement-selected.png` });
  if (requests.some(url => /sample-source|azgaar\/parser|generation\/|editor\//.test(url))) throw new Error("Reader depends on studio/generation/source");
  if (errors.length) throw new Error(errors.join("\n"));
  await writeFile(`${dir}/checks.json`, JSON.stringify({ waterChoice: choice === "symbols" ? null : choice, input, status: choice === "symbols" ? "Contrôle technique des symboles sur G3 ; aucun choix G4/G5" : "Revue G5 en attente", canonicalUnchanged: true, clicked: { sourceId: capital.sourceId, sourceKind: capital.sourceKind, name: capital.label }, metrics, rendering: projected, errors, note: "Glyphes procéduraux, pas des assets urbains détaillés ; SwiftShader, aucun FPS matériel." }, null, 2));
  console.log(JSON.stringify({ represented, clicked: capital.sourceId, errors }));
} finally { await browser.close(); }

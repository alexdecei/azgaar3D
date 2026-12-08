import { chromium, expect, type Page } from "@playwright/test";
import { readFile, writeFile } from "node:fs/promises";
import { importSceneBundle } from "../../src/export/bundle";
import { coastalSampler } from "../../src/viewer/coastalGeometry";
import { RegionIndex, heightAt } from "../../src/viewer/spatial";
const dir = "art-comparisons/M5", { scene } = importSceneBundle(new Uint8Array(await readFile("examples/mundokai3.scene.zip"))), t = scene.terrain;
const regions = new RegionIndex(scene.regions);
let uv: { u: number; v: number } | undefined;
for (let z = Math.floor(t.nz * .6); z < t.nz * .8 && !uv; z++) for (let x = Math.floor(t.nx * .25); x < t.nx * .38; x++) {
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
  await expect(page.getByRole("button", {name:"Continent ouest",exact:true})).toBeVisible();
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
  for(const [label,value] of [["Présence des textures",.73],["Échelle des textures",1.05],["Relief de surface",.11],["Adoucissement du shading",.12],["Matité du sol",.71],["Relief des vaguelettes",.64],["Échelle des vaguelettes",1.55],["Matité de l’eau",.3],["Exposition",1.04],["Intensité du soleil",2.35],["Nuances du feuillage",.38],["Ombres des sous-bois",.8],["Matité des assets",.72]] as const) await expect(page.getByLabel(label,{exact:true})).toHaveValue(String(value));
  await expect(page.getByLabel("Teinte de l’eau",{exact:true})).toHaveValue("#19789f");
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
  expect(project.parameters.forestStyle).toBe("compact"); expect(project.parameters.treeScale).toBe(.25); expect(project.parameters.settlementStyle).toBe("medieval"); expect(project.parameters.biomeStyle).toBe("state-zones-v1");
  expect(project.parameters.landscapeStyle).toBe("western-continent-v1");expect(project.parameters.settlementFocus).toBe("west");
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
  expect(loaded.manifest.style?.biomeZones).toEqual(scene.manifest.style?.biomeZones);
  expect(loaded.terrain.visualBiomes).toEqual(scene.terrain.visualBiomes);expect(loaded.terrain.denseForest).toEqual(scene.terrain.denseForest);
  expect(loaded.manifest.style?.landscapeReports).toEqual(scene.manifest.style?.landscapeReports);expect(loaded.manifest.cameraFocus).toEqual(scene.manifest.cameraFocus);
  const counts=Object.fromEntries(["capital","city","village"].map(role=>[role,loaded.props.filter(p=>loaded.manifest.assets.find(a=>a.id===p.assetId)?.role===role).length]));
  expect(counts).toEqual({capital:3,city:8,village:12});
  await page.close();
  const reader = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), requests: string[] = [];
  let readerFiber = "";
  reader.on("request", r => { requests.push(r.url()); if (r.url().includes("@react-three_fiber.js")) readerFiber = r.url(); }); reader.on("pageerror", e => errors.push(e.message));
  reader.on("console", m => { if (m.type() === "error" && /Shader|WebGL|THREE|ERROR: 0:/.test(m.text())) errors.push(m.text()); });
  await reader.goto("http://127.0.0.1:5175"); await reader.getByLabel("Ouvrir SceneBundle").setInputFiles(`${dir}/workshop.scene.zip`);
  await reader.locator("canvas").waitFor({ state: "visible" }); await reader.waitForTimeout(1500);
  const camera=()=>reader.evaluate(async url=>{const {_roots}=await import(url),s=(Array.from(_roots.values())[0] as any).store.getState();return{position:s.camera.position.toArray(),target:s.controls.target.toArray()};},readerFiber);
  const near=(actual:any,expected:any)=>actual.position.every((n:number,i:number)=>Math.abs(n-expected.position[i])<.001)&&actual.target.every((n:number,i:number)=>Math.abs(n-expected.target[i])<.001);
  await expect.poll(async()=>near(await camera(),loaded.manifest.cameraFocus!),{timeout:30000}).toBe(true);
  await reader.getByRole("button",{name:"Vue mondiale",exact:true}).click();
  await expect.poll(async()=>near(await camera(),loaded.manifest.cameraDefaults),{timeout:30000}).toBe(true);
  await reader.getByRole("button",{name:"Continent ouest",exact:true}).click();
  await expect.poll(async()=>near(await camera(),loaded.manifest.cameraFocus!),{timeout:30000}).toBe(true);
  await reader.mouse.move(700, 500); await reader.mouse.wheel(0, -150); await reader.waitForTimeout(600);
  await reader.screenshot({ path: `${dir}/workshop-reader.png` });
  // Verify the exact political overlay and both name states with real pointer input.
  const ri=new RegionIndex(loaded.regions), sample=coastalSampler(loaded,ri);
  const pointFor=(id:string)=>loaded.regions.filter(r=>r.sourceId===id).map(r=>{
    const u=r.points.reduce((n,p)=>n+p[0],0)/r.points.length,v=r.points.reduce((n,p)=>n+p[1],0)/r.points.length;
    return {u,v,d:(u-.27)**2+(v-.4)**2};
  }).filter(p=>!loaded.props.some(q=>q.locationId&&Math.hypot(q.position[0]-(p.u-.5)*t.width,q.position[2]-(p.v-.5)*t.depth)<.8)).sort((a,b)=>a.d-b.d)[0];
  await reader.getByRole("button",{name:"Continent ouest",exact:true}).click();
  const ids=["15","13"], chosen=ids[0];
  const screen=async(id:string)=>{
    const p=pointFor(id),world=[(p.u-.5)*t.width,sample(p.u,p.v),(p.v-.5)*t.depth];
    const v=await reader.evaluate(async({url,world})=>{const {_roots}=await import(url),s=(Array.from(_roots.values())[0] as any).store.getState(),v=s.camera.position.clone().set(...world).project(s.camera);return{x:v.x,y:v.y};},{url:readerFiber,world});
    const b=(await reader.locator("canvas").boundingBox())!;return{x:b.x+(v.x+1)*b.width/2,y:b.y+(1-v.y)*b.height/2};
  };
  const first=await screen(chosen),name=loaded.manifest.regionCatalog.find(r=>r.sourceId===chosen)!.label;
  await reader.mouse.move(first.x,first.y);await expect(reader.getByTestId("state-hover-name")).toContainText(name,{timeout:30000});
  await reader.screenshot({path:`${dir}/state-hover.png`});
  await reader.mouse.click(first.x,first.y);await expect(reader.getByTestId("state-selection")).toContainText(name,{timeout:30000});
  await expect(reader.getByTestId("state-selection")).toContainText("Amazonie dense");
  const second=await screen(ids[1]);await reader.mouse.move(second.x,second.y);
  await expect(reader.getByTestId("state-hover-name")).toContainText(loaded.manifest.regionCatalog.find(r=>r.sourceId===ids[1])!.label,{timeout:30000});
  await expect(reader.getByTestId("state-selection")).toContainText(name);
  const overlay=await reader.evaluate(async url=>{const {_roots}=await import(url),s=(Array.from(_roots.values())[0] as any).store.getState();return{selected:s.scene.getObjectByName("state-selected")?.userData.sourceId,hovered:s.scene.getObjectByName("state-hovered")?.userData.sourceId};},readerFiber);
  expect(overlay).toEqual({selected:chosen,hovered:ids[1]});
  await reader.screenshot({path:`${dir}/state-selected.png`});
  if (requests.some(u => /sample-source|azgaar\/parser|generation\/|editor\//.test(u))) throw new Error("Reader depends on source/editor");
  if (errors.length) throw new Error(errors.join("\n").slice(0, 2000));
  await writeFile(`${dir}/workshop-checks.json`, JSON.stringify({ status: "pass", actorCheck, counts, overlay, changed, painted, errors, checks: ["live controls", "recipe saved and reloaded exactly", "ground stroke", "Undo/Redo", "baked geography unchanged", "independent reader shaders and navigation", "hover overlay/name", "persistent selected state/name", "3/8/12 authored buildings", "all exact author material controls", "western focus / global camera bookmarks", "western landscape recipe saved in project", "visual masks / reports / focus survive SceneBundle export", "selected Yultoch Amazon summary"] }, null, 2));
  console.log("Material workshop: live settings, project reload, brush/history and independent reader passed");
} finally { await browser.close(); }

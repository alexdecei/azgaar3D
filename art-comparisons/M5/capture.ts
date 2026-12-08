import { readFile, writeFile, mkdir } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";
import { RegionIndex } from "../../src/viewer/spatial";
import { coastalSampler } from "../../src/viewer/coastalGeometry";
import { chromium, expect } from "@playwright/test";
import { DEFAULT_SURFACE } from "../../src/model";
import { exportSceneBundle, importSceneBundle } from "../../src/export/bundle";
const dir = "art-comparisons/M5";
await mkdir(dir, { recursive: true });
const paths = { before: `${dir}/before.scene.zip`, after: "examples/mundokai3.scene.zip" },
  before = importSceneBundle(new Uint8Array(await readFile(paths.before))).scene,
  after = importSceneBundle(new Uint8Array(await readFile(paths.after))).scene;
for (const key of ["regions", "locations", "lines"] as const)
  if (!isDeepStrictEqual(before[key], after[key])) throw new Error("Material pass moved baked/canonical data: " + key);
for(const key of ["heights","land","biomes","regionMask","waterPatches","oceanColors"] as const)
  if(!isDeepStrictEqual(before.terrain[key],after.terrain[key]))throw Error("Canonical terrain changed: "+key);
const oldCameras=JSON.parse(await readFile("art-comparisons/G5/cameras.json","utf8")),ri=new RegionIndex(after.regions),ground=coastalSampler(after,ri);
const canopies=after.props.filter(p=>after.manifest.assets.find(a=>a.id===p.assetId)?.purpose==="amazon-canopy");
const dense=canopies.map(p=>({p,n:canopies.filter(q=>(q.position[0]-p.position[0])**2+(q.position[2]-p.position[2])**2<1.44).length})).sort((a,b)=>b.n-a.n)[0].p.position;
const ice=after.manifest.style!.landscapeReports!.find(r=>r.kind==="ice-retreat")!;
const east=after.regions.filter(r=>r.stateId===ice.stateId).map(r=>{const u=r.points.reduce((s,p)=>s+p[0],0)/r.points.length,v=r.points.reduce((s,p)=>s+p[1],0)/r.points.length;return{u,v,d:(u-.35)**2+(v-.3)**2};}).filter(p=>p.u>ice.cutoffU!+.02&&p.u<.5).sort((a,b)=>a.d-b.d)[0];
const ep=[(east.u-.5)*after.terrain.width,ground(east.u,east.v),(east.v-.5)*after.terrain.depth];
const cameras={world:oldCameras.global,west:after.manifest.cameraFocus!,amazon:{position:[dense[0]+4,dense[1]+7,dense[2]+9],target:dense},ulagonEast:{position:[ep[0]+3,ep[1]+5,ep[2]+7],target:ep},mountains:oldCameras.mountain};
await writeFile(`${dir}/cameras.json`,JSON.stringify(cameras,null,2));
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
  await writeFile(`${dir}/checks.json`, JSON.stringify({ canonicalUnchanged: true,  placementsChanged: true, settings: after.manifest.style?.surface, zones: after.manifest.style?.biomeZones,reports:after.manifest.style?.landscapeReports, metrics, errors, note: "Same source/seed/camera. SwiftShader; no hardware FPS claim." }, null, 2));
  if (errors.length) throw new Error(errors.join("\n").slice(0, 2200));
  console.log(JSON.stringify(metrics));
} finally { await browser.close(); }

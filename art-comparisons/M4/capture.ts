import { readFile, writeFile, mkdir } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";
import { RegionIndex } from "../../src/viewer/spatial";
import { coastalSampler } from "../../src/viewer/coastalGeometry";
import { chromium, expect } from "@playwright/test";
import { DEFAULT_SURFACE } from "../../src/model";
import { exportSceneBundle, importSceneBundle } from "../../src/export/bundle";
const dir = "art-comparisons/M4";
await mkdir(dir, { recursive: true });
const paths = { before: `${dir}/before.scene.zip`, after: "examples/mundokai3.scene.zip" },
  before = importSceneBundle(new Uint8Array(await readFile(paths.before))).scene,
  after = importSceneBundle(new Uint8Array(await readFile(paths.after))).scene;
for (const key of ["regions", "locations", "lines"] as const)
  if (!isDeepStrictEqual(before[key], after[key])) throw new Error("Material pass moved baked/canonical data: " + key);
for(const key of ["heights","land","biomes","regionMask","waterPatches","oceanColors"] as const)
  if(!isDeepStrictEqual(before.terrain[key],after.terrain[key]))throw Error("Canonical terrain changed: "+key);
const cameras = JSON.parse(await readFile("art-comparisons/G5/cameras.json", "utf8"));
const accentIds = new Set(after.manifest.assets.filter(a => ["grass", "bush", "rock"].includes(a.category ?? "")).map(a => a.id)), accents = after.props.filter(p => accentIds.has(p.assetId));
const target = [...accents].sort((a, b) => accents.filter(p => Math.hypot(p.position[0]-b.position[0],p.position[2]-b.position[2])<2).length - accents.filter(p => Math.hypot(p.position[0]-a.position[0],p.position[2]-a.position[2])<2).length)[0].position;
cameras.accents = {position:[target[0]+2.5,target[1]+3.5,target[2]+4.5],target};
const zoneIndex=new RegionIndex(after.regions), ground=coastalSampler(after,zoneIndex),natureIds=new Set(after.manifest.assets.filter(a=>a.role==="nature").map(a=>a.id)),zoneCameras:Record<string,{position:number[];target:number[]}>= {};
for(const biome of new Set(after.manifest.style!.biomeZones!.map(z=>z.biome))){
 const zone=after.manifest.style!.biomeZones!.find(z=>z.biome===biome)!, nearby=after.props.filter(p=>natureIds.has(p.assetId)&&zoneIndex.find(p.position[0]/after.terrain.width+.5,p.position[2]/after.terrain.depth+.5)?.stateId===zone.stateId).sort((a,b)=>Math.hypot(a.position[0]-(zone.uv.u-.5)*after.terrain.width,a.position[2]-(zone.uv.v-.5)*after.terrain.depth)-Math.hypot(b.position[0]-(zone.uv.u-.5)*after.terrain.width,b.position[2]-(zone.uv.v-.5)*after.terrain.depth));
 const p=nearby[0]?.position;if(!p)continue;
 const y=ground(p[0]/after.terrain.width+.5,p[2]/after.terrain.depth+.5);
 zoneCameras["zone-"+biome]={position:[p[0]+(zone.uv.u>.8?-3:3),y+4.2,p[2]+(zone.uv.v>.7?-5:5)],target:[p[0],y,p[2]]};
}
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
    for (const [view, camera] of Object.entries(label === "after" ? {...cameras,...zoneCameras} : cameras)) {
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
  await page.evaluate(async({url,c})=>{const{_roots}=await import(url),s=(Array.from(_roots.values())[0] as any).store.getState();s.camera.position.set(...c.position);s.controls.target.set(...c.target);s.controls.update();s.invalidate();},{url:fiber,c:cameras.global});
  const state=after.manifest.style!.biomeZones!.find(z=>z.biome==="temperate")!;
  const cells=after.regions.filter(r=>r.sourceId===state.stateId).map(r=>{const u=r.points.reduce((n,p)=>n+p[0],0)/r.points.length,v=r.points.reduce((n,p)=>n+p[1],0)/r.points.length;return{u,v,d:(u-.55)**2+(v-.52)**2};}).filter(p=>!after.props.some(q=>q.locationId&&Math.hypot(q.position[0]-(p.u-.5)*after.terrain.width,q.position[2]-(p.v-.5)*after.terrain.depth)<.8)).sort((a,b)=>a.d-b.d),p=cells[0];
  const ndc=await page.evaluate(async({url,world})=>{const{_roots}=await import(url),s=(Array.from(_roots.values())[0] as any).store.getState(),v=s.camera.position.clone().set(...world).project(s.camera);return{x:v.x,y:v.y};},{url:fiber,world:[(p.u-.5)*after.terrain.width,ground(p.u,p.v),(p.v-.5)*after.terrain.depth]});
  const rect=(await page.locator("canvas").boundingBox())!,sx=rect.x+(ndc.x+1)*rect.width/2,sy=rect.y+(1-ndc.y)*rect.height/2;
  await page.mouse.move(sx,sy);await expect(page.getByTestId("state-hover-name")).toContainText(state.label,{timeout:30000});await page.screenshot({path:`${dir}/default-hover.png`});
  await page.mouse.click(sx,sy);await expect(page.getByTestId("state-selection")).toContainText(state.label,{timeout:30000});await page.screenshot({path:`${dir}/default-selected.png`});
  await writeFile(`${dir}/checks.json`, JSON.stringify({ canonicalUnchanged: true, defaultHoverAndSelection:true, placementsChanged: true, settings: after.manifest.style?.surface, zones: after.manifest.style?.biomeZones, metrics, errors, note: "Same source/seed/camera. SwiftShader; no hardware FPS claim." }, null, 2));
  if (errors.length) throw new Error(errors.join("\n").slice(0, 2200));
  console.log(JSON.stringify(metrics));
} finally { await browser.close(); }

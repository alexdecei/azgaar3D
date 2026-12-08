import {readFile,readdir,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium} from '@playwright/test';
import {Color} from 'three';
import {parseAzgaar} from '../../src/azgaar/parser';
import {generateScene} from '../../src/generation/generate';
import {DEFAULT_ASSETS} from '../../src/assets/registry';
import {DEFAULT_PARAMETERS,type SceneBundle} from '../../src/model';
import {heightAt} from '../../src/viewer/spatial';
import {exportSceneBundle} from '../../src/export/bundle';

const dir='art-comparisons/G1';await mkdir(dir,{recursive:true});
const sourceFile=(await readdir('reference')).find(f=>f.endsWith('.json'))!;
const source=await readFile('reference/'+sourceFile,'utf8'),sha=createHash('sha256').update(source).digest('hex');
const map=parseAzgaar(source),base=generateScene(map,{...DEFAULT_PARAMETERS,preset:'pastoral-v1',treeScale:1,forestStyle:undefined,materialStyle:undefined,waterStyle:undefined,settlementStyle:undefined},sha,DEFAULT_ASSETS);
const files=Object.fromEntries(await Promise.all(DEFAULT_ASSETS.map(async a=>[a.path,new Uint8Array(await readFile('public/'+a.path))])));
const common={source:sourceFile,sourceSha256:sha,seed:DEFAULT_PARAMETERS.seed,resolution:DEFAULT_PARAMETERS.resolution,verticalScale:DEFAULT_PARAMETERS.verticalScale,mountainStart:1.4,mountainFull:2.8,snowStart:4.2,snowFull:5.8,northernSnowV:.22,flatShading:true,exposure:1.02};
const presets=[{...common,id:'A',label:'Crêtes fines',controlGridStride:3,ridgeAmplitude:.34},{...common,id:'B',label:'Grandes facettes',controlGridStride:8,ridgeAmplitude:0}];
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
function coarse(scene:SceneBundle,x:number,z:number,stride:number){const t=scene.terrain,x0=Math.floor(x/stride)*stride,z0=Math.floor(z/stride)*stride,x1=Math.min(t.nx-1,x0+stride),z1=Math.min(t.nz-1,z0+stride),u=(x-x0)/Math.max(1,x1-x0),v=(z-z0)/Math.max(1,z1-z0),h00=t.heights[z0*t.nx+x0],h10=t.heights[z0*t.nx+x1],h01=t.heights[z1*t.nx+x0],h11=t.heights[z1*t.nx+x1];return u+v<=1?h00+(h10-h00)*u+(h01-h00)*v:h11+(h01-h11)*(1-u)+(h10-h11)*(1-v);}
const scenes=presets.map(p=>{const s=structuredClone(base),t=s.terrain,snow=new Color('#edf1eb'),stone=new Color('#898e91');
 for(let z=0;z<t.nz;z++)for(let x=0;x<t.nx;x++){const i=z*t.nx+x;if(!t.land[i])continue;const original=base.terrain.heights[i],w=clamp((original-p.mountainStart)/(p.mountainFull-p.mountainStart));
  const ridge=Math.abs(Math.sin(x*.69+z*.31))*Math.sin(x*.23-z*.71)*p.ridgeAmplitude;
  t.heights[i]=original*(1-w)+(coarse(base,x,z,p.controlGridStride)+ridge)*w;
  // Common prerequisite in both prototypes, not the A/B decision: snowy north
  // and clearly snow-covered summits. No source biome or political field changes.
  const north=clamp((p.northernSnowV-z/(t.nz-1))/.065),summit=clamp((original-p.snowStart)/(p.snowFull-p.snowStart));
  const c=new Color().fromArray(base.terrain.colors,i*3);c.lerp(stone,w*.42);c.lerp(snow,Math.max(north,summit)*.98);c.toArray(t.colors,i*3);
 }
 // Normalize peak amplitude, keeping the same overall vertical range.
 const maxBase=Math.max(...base.terrain.heights),max=Math.max(...t.heights);
 for(let i=0;i<t.heights.length;i++){const h=base.terrain.heights[i],w=clamp((h-p.mountainStart)/(p.mountainFull-p.mountainStart));if(t.land[i])t.heights[i]*=1+w*(maxBase/max-1);}
 if(t.heights.some((h,i)=>!Number.isFinite(h)||((!t.land[i]||base.terrain.heights[i]<=p.mountainStart)&&h!==base.terrain.heights[i])))throw new Error('Invalid height or lowland/water change');
 if(Math.abs(Math.max(...t.heights)-maxBase)>1e-8)throw new Error('Peak amplitudes differ');
 for(const prop of s.props){const u=prop.position[0]/t.width+.5,v=prop.position[2]/t.depth+.5;prop.position[1]+=heightAt(t,u,v)-heightAt(base.terrain,u,v);}
 for(const loc of s.locations){const u=loc.position[0]/t.width+.5,v=loc.position[2]/t.depth+.5;loc.position[1]+=heightAt(t,u,v)-heightAt(base.terrain,u,v);}
 for(const line of s.lines)for(const point of line.points){const u=point[0]/t.width+.5,v=point[2]/t.depth+.5;point[1]+=heightAt(t,u,v)-heightAt(base.terrain,u,v);}
 if(JSON.stringify(s.regions)!==JSON.stringify(base.regions)||JSON.stringify(t.land)!==JSON.stringify(base.terrain.land)||JSON.stringify(t.waterPatches)!==JSON.stringify(base.terrain.waterPatches)||s.props.some((prop,i)=>prop.position[0]!==base.props[i].position[0]||prop.position[2]!==base.props[i].position[2])||s.locations.some((loc,i)=>loc.position[0]!==base.locations[i].position[0]||loc.position[2]!==base.locations[i].position[2]))throw new Error('Canonical geometry changed');
 return s;
});
for(let i=0;i<2;i++){await writeFile(`${dir}/variant-${i?'b':'a'}.json`,JSON.stringify(presets[i],null,2)+'\n');await writeFile(`${dir}/variant-${i?'b':'a'}.scene.zip`,exportSceneBundle(scenes[i],files));}
const peak=base.terrain.heights.indexOf(Math.max(...base.terrain.heights));const tx=(peak%base.terrain.nx/(base.terrain.nx-1)-.5)*base.terrain.width,tz=(Math.floor(peak/base.terrain.nx)/(base.terrain.nz-1)-.5)*base.terrain.depth,ty=base.terrain.heights[peak]*.45;
const cameras={global:base.manifest.cameraDefaults,detail:{position:[tx+13,ty+16,tz+20],target:[tx,ty,tz]}};
await writeFile(`${dir}/cameras.json`,JSON.stringify(cameras,null,2));
const browser=await chromium.launch({channel:'chromium',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://127.0.0.1:5174');
const moduleURL=(await (await page.request.get('http://127.0.0.1:5173/src/viewer/WorldDioramaViewer.tsx')).text()).match(/from "([^"]*@react-three_fiber[^"\n]*)"/)?.[1];
// Reader's optimized deps have their own root path. Discover its actual R3F URL.
let readerFiber='';page.on('request',r=>{if(r.url().includes('@react-three_fiber.js'))readerFiber=r.url();});
const metrics=[];
for(let i=0;i<2;i++){
 const letter=i?'b':'a';await page.getByLabel('Ouvrir SceneBundle').setInputFiles(`${dir}/variant-${letter}.scene.zip`);await page.locator('canvas').waitFor({state:'visible'});
 await page.waitForTimeout(1800);
 if(!readerFiber){const response=await page.request.get('http://127.0.0.1:5174/@fs/'+process.cwd().replaceAll('\\','/')+'/src/viewer/WorldDioramaViewer.tsx');const text=await response.text();readerFiber=new URL(text.match(/from "([^"]*@react-three_fiber[^"\n]*)"/)?.[1]??moduleURL!,'http://127.0.0.1:5174').href;}
 for(const [view,camera] of Object.entries(cameras)){
  await page.evaluate(async({url,camera})=>{const {_roots}=await import(url);const state=(Array.from(_roots.values())[0] as any).store.getState();state.scene.traverse((o:any)=>{if(o.name==='terrain'){o.material.flatShading=true;o.material.needsUpdate=true;}});state.camera.position.set(...camera.position);state.controls.target.set(...camera.target);state.controls.update();state.invalidate();},{url:readerFiber,camera});
  await page.waitForTimeout(900);await page.screenshot({path:`${dir}/${letter}-${view}.png`});
 }
 metrics.push(await page.evaluate(async url=>{const {_roots}=await import(url);const s=(Array.from(_roots.values())[0] as any).store.getState();return {calls:s.gl.info.render.calls,triangles:s.gl.info.render.triangles};},readerFiber));
}
await browser.close();if(errors.length)throw new Error(errors.join('\n'));
await writeFile(`${dir}/metrics.json`,JSON.stringify({cameras,metrics,errors,note:'Same renderer/source/seed/camera/exposure. Flat shading and north/summit snow common to both. Software SwiftShader: no hardware FPS claim.'},null,2));
await writeFile(`${dir}/comparison.html`,`<!doctype html><meta charset="utf-8"><title>G1 — Montagnes A/B</title><style>body{font:16px system-ui;background:#eef0e8;color:#283b2d;margin:24px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}img{width:100%}h2{font-size:18px}</style><h1>G1 — Morphologie des montagnes · En attente du choix de l'auteur</h1><p><a href="../../reference/style_target_review.png">Référence récente de l’auteur</a></p><div class="grid"><section><h2>A — Crêtes fines</h2><img src="a-detail.png"><img src="a-global.png"></section><section><h2>B — Grandes facettes</h2><img src="b-detail.png"><img src="b-global.png"></section></div><p>Même Mundokaï3, seed, caméra, exposition, neige nord/sommets. Les forêts et l'eau restent ceux du POC en attente des gates suivantes.</p>`);
console.log('G1 captured',metrics);

import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {chromium} from '@playwright/test';
import {importSceneBundle,exportSceneBundle} from '../../src/export/bundle';
import {heightAt} from '../../src/viewer/spatial';

const dir='art-comparisons/G1/a-lowered';await mkdir(dir,{recursive:true});
const {scene:before,files}=importSceneBundle(new Uint8Array(await readFile('art-comparisons/G1/variant-a.scene.zip')));
const after=structuredClone(before),foot=1.4,factor=.45;
after.terrain.heights=before.terrain.heights.map((h,i)=>before.terrain.land[i]&&h>foot?foot+(h-foot)*factor:h);
for(const positions of [after.props.map(p=>p.position),after.locations.map(p=>p.position),after.lines.flatMap(l=>l.points)])for(const p of positions){const u=p[0]/after.terrain.width+.5,v=p[2]/after.terrain.depth+.5;p[1]+=heightAt(after.terrain,u,v)-heightAt(before.terrain,u,v);}
for(let i=0;i<before.terrain.heights.length;i++){const h=after.terrain.heights[i];if(!Number.isFinite(h)||h>before.terrain.heights[i]+1e-10||((!before.terrain.land[i]||before.terrain.heights[i]<=foot)&&h!==before.terrain.heights[i]))throw new Error('Height/coast invariant');}
for(const key of ['land','regionMask','colors','waterPatches'] as const)if(JSON.stringify(after.terrain[key])!==JSON.stringify(before.terrain[key]))throw new Error('Non-height layer changed');
if(JSON.stringify(after.regions)!==JSON.stringify(before.regions))throw new Error('Regions changed');
await writeFile(`${dir}/scene.zip`,exportSceneBundle(after,files));
const preset={...JSON.parse(await readFile('art-comparisons/G1/variant-a.json','utf8')),selectedBy:'auteur',heightCalibrationBy:'Codex',heightCalibrationStatus:'Présenté ; pourcentage non fixé par auteur',mountainFootHeight:foot,mountainReliefFactor:factor,oldMaximum:Math.max(...before.terrain.heights),newMaximum:Math.max(...after.terrain.heights),note:'Réduction du relief au-dessus du pied montagneux ; neige, couleurs, plaines, côtes, caméra et échelles des arbres inchangées.'};
await writeFile(`${dir}/preset.json`,JSON.stringify(preset,null,2));
const cameras=JSON.parse(await readFile('art-comparisons/G1/cameras.json','utf8'));
const browser=await chromium.launch({channel:'chromium',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}});const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));let fiber='';page.on('request',r=>{if(r.url().includes('@react-three_fiber.js'))fiber=r.url();});await page.goto('http://127.0.0.1:5174');
 for(const [label,path] of [['before','art-comparisons/G1/variant-a.scene.zip'],['after',`${dir}/scene.zip`]]){
  await page.getByLabel('Ouvrir SceneBundle').setInputFiles(path);await page.locator('canvas').waitFor({state:'visible'});await page.waitForTimeout(2000);
  for(const [view,camera] of Object.entries(cameras)){
   await page.evaluate(async({url,camera})=>{const {_roots}=await import(url);const s=(Array.from(_roots.values())[0] as any).store.getState();s.scene.traverse((o:any)=>{if(o.name==='terrain'){o.material.flatShading=true;o.material.needsUpdate=true;}});s.camera.position.set(...(camera as any).position);s.controls.target.set(...(camera as any).target);s.controls.update();s.invalidate();},{url:fiber,camera});await page.waitForTimeout(900);await page.screenshot({path:`${dir}/${label}-${view}.png`});
  }
 }
 if(errors.length)throw new Error(errors.join('\n'));
 console.log(JSON.stringify(preset,null,2));
}finally{await browser.close();}

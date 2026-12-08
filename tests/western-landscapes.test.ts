import { beforeAll,it,expect } from "vitest";
import { readFileSync,readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { parseAzgaar,type NormalizedMap } from "../src/azgaar/parser";
import { generateScene } from "../src/generation/generate";
import { terrainSlope,westernMainland } from "../src/generation/landscapes";
import { DEFAULT_PARAMETERS,type SceneBundle } from "../src/model";
import { DEFAULT_ASSETS } from "../src/assets/registry";
import { visualBiomeCode } from "../src/biomes";
import { RegionIndex,heightAt } from "../src/viewer/spatial";
import { applyStrokes } from "../src/editor/engine";
import { importSceneBundle,exportSceneBundle } from "../src/export/bundle";
let map:NormalizedMap,scene:SceneBundle,before:SceneBundle,sha:string;
const assets=new Map(DEFAULT_ASSETS.map(a=>[a.id,a]));
beforeAll(()=>{
  const text=readFileSync("reference/"+readdirSync("reference").find(f=>f.endsWith(".json")),"utf8");
  sha=createHash("sha256").update(text).digest("hex");map=parseAzgaar(text);
  before=importSceneBundle(new Uint8Array(readFileSync("art-comparisons/M5/before.scene.zip"))).scene;
  scene=generateScene(map,DEFAULT_PARAMETERS,sha,DEFAULT_ASSETS);
});
it("converts80% of Yultoch's eligible surface to rainforest and protects its mountains",()=>{
  const r=scene.manifest.style!.landscapeReports!.find(r=>r.kind==="amazon")!,t=scene.terrain,index=new RegionIndex(scene.regions);
  let eligible=0,forest=0,protectedSamples=0;
  for(let z=0;z<t.nz;z++)for(let x=0;x<t.nx;x++){
    const i=z*t.nx+x;if(!t.land[i]||index.find(x/(t.nx-1),z/(t.nz-1))?.stateId!==r.stateId)continue;
    if(t.heights[i]>=r.mountainHeight!||terrainSlope(t,i)>r.mountainSlope!){expect(t.denseForest![i]).toBe(0);protectedSamples++;}
    else{eligible++;if(t.denseForest![i]){forest++;expect(t.visualBiomes![i]).toBe(visualBiomeCode("tropical"));}else expect(t.visualBiomes![i]).toBe(visualBiomeCode("savanna"));}
  }
  expect(forest).toBe(Math.round(eligible*.8));expect(forest/eligible).toBeCloseTo(.8,3);
  expect([eligible,forest,protectedSamples]).toEqual([r.eligibleSamples,r.affectedSamples,r.protectedSamples]);
  const trees=scene.props.filter(p=>["conifer","broadleaf"].includes(assets.get(p.assetId)?.category??"")&&index.find(p.position[0]/t.width+.5,p.position[2]/t.depth+.5)?.stateId===r.stateId),
    old=before.props.filter(p=>["conifer","broadleaf"].includes(assets.get(p.assetId)?.category??"")&&index.find(p.position[0]/t.width+.5,p.position[2]/t.depth+.5)?.stateId===r.stateId);
  expect(trees.length).toBeGreaterThan(old.length*2);
  expect(trees.filter(p=>assets.get(p.assetId)?.purpose==="amazon-canopy").length).toBeGreaterThan(1500);
  for(const p of trees){const u=p.position[0]/t.width+.5,v=p.position[2]/t.depth+.5,i=Math.round(v*(t.nz-1))*t.nx+Math.round(u*(t.nx-1));expect(heightAt(t,u,v)).toBeLessThan(r.mountainHeight!);expect(terrainSlope(t,i)).toBeLessThanOrEqual(r.mountainSlope!);}
});
it("removes ice and snowy props from eastern Ulagon while preserving its western ice",()=>{
  const r=scene.manifest.style!.landscapeReports!.find(r=>r.kind==="ice-retreat")!,t=scene.terrain,index=new RegionIndex(scene.regions);let east=0,west=0;
  expect(r.cutoffU).toBeLessThan(.4);expect(r.coverage).toBeGreaterThan(.3);
  for(let z=0;z<t.nz;z++)for(let x=0;x<t.nx;x++){
    const i=z*t.nx+x,u=x/(t.nx-1);if(!t.land[i]||index.find(u,z/(t.nz-1))?.stateId!==r.stateId)continue;
    if(u>=r.cutoffU!){east++;expect(t.visualBiomes![i]).toBe(visualBiomeCode("taiga"));expect(Math.min(...t.colors.slice(i*3,i*3+3))).toBeLessThan(.49);}
    else {west++;expect(t.visualBiomes![i]).toBe(visualBiomeCode("ice"));}
  }
  expect(east).toBe(r.affectedSamples);expect(west).toBeGreaterThan(east);
  for(const p of scene.props){const u=p.position[0]/t.width+.5,v=p.position[2]/t.depth+.5;if(u>=r.cutoffU!&&index.find(u,v)?.stateId===r.stateId)expect(p.assetId).not.toMatch(/^snow-/);}
});
it("chooses3/8/12 real western-mainland places and keeps global and western cameras",()=>{
  const t=scene.terrain,index=new RegionIndex(scene.regions),cells=new Map(map.cells.map(c=>[c.i,c])),feature=westernMainland(map);
  for(const [role,count]of [["capital",3],["city",8],["village",12]] as const){
    const props=scene.props.filter(p=>assets.get(p.assetId)?.role===role);expect(props.length).toBe(count);
    for(const p of props){const cell=index.find(p.position[0]/t.width+.5,p.position[2]/t.depth+.5)!;expect(cells.get(cell.cellId)!.f).toBe(feature);expect(scene.locations.some(l=>l.sourceId===p.locationId&&l.sourceKind==="burg")).toBe(true);}
  }
  expect(scene.manifest.cameraDefaults).toEqual(before.manifest.cameraDefaults);
  expect(scene.manifest.cameraFocus!.target[0]).toBeLessThan(0);
});
it("keeps calibration, geography, IDs and source biomes while round-tripping the visual masks",()=>{
  expect(scene.manifest.style!.surface).toEqual(before.manifest.style!.surface);
  for(const k of ["heights","land","biomes","regionMask","waterPatches","oceanColors"] as const)expect(isDeepStrictEqual(scene.terrain[k],before.terrain[k]),k).toBe(true);
  for(const k of ["regions","locations","lines"] as const)expect(isDeepStrictEqual(scene[k],before[k]),k).toBe(true);
  let cost=0;for(const p of scene.props)if(assets.get(p.assetId)?.role==="nature")cost+=assets.get(p.assetId)!.triangles!;
  expect(cost).toBeLessThanOrEqual(3_200_000);
  const files=Object.fromEntries(DEFAULT_ASSETS.map(a=>[a.path,new Uint8Array(readFileSync("public/"+a.path))])),loaded=importSceneBundle(exportSceneBundle(scene,files)).scene;
  expect(loaded.terrain).toEqual(scene.terrain);expect(loaded.props).toEqual(scene.props);expect(loaded.manifest.style).toEqual(scene.manifest.style);expect(loaded.manifest.cameraFocus).toEqual(scene.manifest.cameraFocus);
});
it("replays exactly and preserves forest candidates and buildings through relief reset",()=>{
  const again=generateScene(map,DEFAULT_PARAMETERS,sha,DEFAULT_ASSETS);expect(isDeepStrictEqual(again,scene)).toBe(true);
  const t=scene.terrain,tree=scene.props.find(p=>assets.get(p.assetId)?.purpose==="amazon-canopy")!,point={u:tree.position[0]/t.width+.5,v:tree.position[2]/t.depth+.5},
    reset=applyStrokes(scene,[{id:"western-reset",tool:"height",action:"erase",points:[point],radiusUV:.3,hardness:1,strength:1,seed:7}]);
  expect(reset.props.map(p=>p.id).sort()).toEqual(scene.props.map(p=>p.id).sort());
  const old=generateScene(map,{...DEFAULT_PARAMETERS,landscapeStyle:undefined,settlementFocus:undefined},sha,DEFAULT_ASSETS);
  expect(old.terrain.visualBiomes).toBeUndefined();expect(old.manifest.cameraFocus).toBeUndefined();
  expect(isDeepStrictEqual(old.props,before.props)).toBe(true);expect(old.terrain.colors).toEqual(before.terrain.colors);
});

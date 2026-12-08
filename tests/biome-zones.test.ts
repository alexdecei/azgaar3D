import { beforeAll, expect, it } from "vitest";
import { readFileSync,readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { DEFAULT_ASSETS } from "../src/assets/registry";
import { DEFAULT_PARAMETERS, type SceneBundle } from "../src/model";
import { parseAzgaar,type NormalizedMap } from "../src/azgaar/parser";
import { generateScene } from "../src/generation/generate";
import { exportSceneBundle,importSceneBundle } from "../src/export/bundle";
import { validateGlb } from "../src/export/assets";
import { applyStrokes } from "../src/editor/engine";
import { RegionIndex } from "../src/viewer/spatial";
const M4_PARAMETERS={...DEFAULT_PARAMETERS,landscapeStyle:undefined,settlementFocus:undefined};
let scene:SceneBundle,map:NormalizedMap,sha:string;
const files=Object.fromEntries(DEFAULT_ASSETS.map(a=>[a.path,new Uint8Array(readFileSync("public/"+a.path))]));
beforeAll(()=>{
  const text=readFileSync("reference/"+readdirSync("reference").find(f=>f.endsWith(".json")),"utf8");
  sha=createHash("sha256").update(text).digest("hex");map=parseAzgaar(text);
  scene=generateScene(map,M4_PARAMETERS,sha,DEFAULT_ASSETS);
});
it("gives every terrestrial state one reproducible identity without changing canonical geography",()=>{
  const before=importSceneBundle(new Uint8Array(readFileSync("art-comparisons/M4/before.scene.zip"))).scene,
    zones=scene.manifest.style!.biomeZones!;
  expect(new Set(zones.map(z=>z.stateId))).toEqual(new Set(scene.regions.map(r=>r.stateId)));
  expect(new Set(zones.map(z=>z.biome)).size).toBeGreaterThanOrEqual(8);
  expect(scene.manifest.distance).toEqual({unit:"km",unitsPerPixel:4});
  expect(scene.manifest.bounds.sourceWidth*scene.manifest.distance!.unitsPerPixel).toBe(10240);
  for(const k of ["heights","land","biomes","regionMask","waterPatches","oceanColors"] as const)expect(isDeepStrictEqual(scene.terrain[k],before.terrain[k]),k).toBe(true);
  for(const k of ["regions","locations","lines"] as const)expect(isDeepStrictEqual(scene[k],before[k]),k).toBe(true);
  expect(isDeepStrictEqual(scene.terrain.colors,before.terrain.colors)).toBe(false);
  const again=generateScene(map,M4_PARAMETERS,sha,DEFAULT_ASSETS);
  expect(isDeepStrictEqual(again,scene)).toBe(true);
});
it("places only endemic source models in each zone within a bounded geometry budget",()=>{
  const zones=new Map(scene.manifest.style!.biomeZones!.map(z=>[z.stateId,z])),index=new RegionIndex(scene.regions),assets=new Map(DEFAULT_ASSETS.map(a=>[a.id,a]));
  let triangles=0;
  for(const p of scene.props){
    const a=assets.get(p.assetId)!;if(a.role!=="nature")continue;
    const cell=index.find(p.position[0]/scene.terrain.width+.5,p.position[2]/scene.terrain.depth+.5)!;
    expect(cell).toBeDefined();expect(a.biomes).toContain(zones.get(cell.stateId)!.biome);
    triangles+=a.triangles!;
  }
  expect(triangles).toBeLessThanOrEqual(3_200_000);
  expect(scene.props.length).toBeLessThanOrEqual(7023);
});
it("uses the requested red building models for at most 3/8/12 actual Azgaar places",()=>{
  const assets=new Map(DEFAULT_ASSETS.map(a=>[a.id,a])),seen=new Set<string>();
  for(const [role,max,source]of [["capital",3,"castle_red"],["city",8,"archeryrange_red"],["village",12,"home_"]] as const){
    const props=scene.props.filter(p=>assets.get(p.assetId)?.role===role);
    expect(props.length).toBe(max);
    for(const p of props){
      expect(assets.get(p.assetId)!.sourceFile).toContain(source);
      const l=scene.locations.find(l=>l.sourceKind==="burg"&&l.sourceId===p.locationId)!;
      expect(l).toBeDefined();expect(l.capital).toBe(role==="capital");
      expect(seen.has(l.sourceId)).toBe(false);seen.add(l.sourceId);
    }
  }
});
it("ships embedded CC0 replacements and round-trips zones, buildings and baked colors",()=>{
  for(const a of DEFAULT_ASSETS){
    expect(a.license).toBe("CC0-1.0");expect(a.licenseText).toMatch(/CC0/i);
    expect(()=>validateGlb(files[a.path])).not.toThrow();
    expect(a.normalization!.scale*a.normalization!.sourceHeight).toBeCloseTo(a.height,8);
    if(a.role==="nature")expect(a.path).toContain("assets/quaternius/");
  }
  const loaded=importSceneBundle(exportSceneBundle(scene,files)).scene;
  for(const k of ["props","terrain","locations"] as const)expect(isDeepStrictEqual(loaded[k],scene[k]),k).toBe(true);
  expect(loaded.manifest.style).toEqual(scene.manifest.style);
  const bad=structuredClone(scene),capital=bad.props.find(p=>p.assetId==="medieval-capital")!;
  bad.props.push({...capital,id:"over-limit"});expect(()=>exportSceneBundle(bad,files)).toThrow(/plafond/);
  const invalid=structuredClone(scene);invalid.manifest.style!.biomeZones![0].stateId="not-a-state";
  expect(()=>exportSceneBundle(invalid,files)).toThrow(/canonique/);
});
it("keeps buildings outside vegetation edits and preserves placements on a relief reset",()=>{
  const fixed=scene.props.filter(p=>p.locationId),p=fixed[0],t=scene.terrain,
    point={u:p.position[0]/t.width+.5,v:p.position[2]/t.depth+.5},
    erased=applyStrokes(scene,[{id:"clear",tool:"vegetation",action:"paint",family:"grass",density:0,radiusUV:.2,hardness:1,strength:1,points:[point],seed:7}]);
  expect(erased.props.filter(p=>p.locationId).map(p=>p.id).sort()).toEqual(fixed.map(p=>p.id).sort());
  const reset=applyStrokes(scene,[{id:"reset",tool:"height",action:"erase",radiusUV:.3,hardness:1,strength:1,points:[point],seed:7}]);
  expect(reset.props.map(p=>p.id).sort()).toEqual(scene.props.map(p=>p.id).sort());
});
it("persists explicit zone overrides as interpretation without altering source biome codes",()=>{
  const stateId=scene.manifest.style!.biomeZones!.find(z=>z.biome==="tropical")!.stateId,
    changed=generateScene(map,{...M4_PARAMETERS,biomeOverrides:{[stateId]:"desert"}},sha,DEFAULT_ASSETS);
  expect(changed.manifest.style!.biomeZones!.find(z=>z.stateId===stateId)!.biome).toBe("desert");
  expect(changed.terrain.biomes).toEqual(scene.terrain.biomes);
  expect(changed.regions).toEqual(scene.regions);
});

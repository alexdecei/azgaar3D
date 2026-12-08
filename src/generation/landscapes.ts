import type { NormalizedMap } from "../azgaar/parser";
import type { BiomeZone, SceneBundle } from "../model";
import { visualBiomeCode } from "../biomes";
import { RegionIndex } from "../viewer/spatial";

export const AMAZON_HEIGHT=1.4, AMAZON_SLOPE=.75;
const hash=(x:number,z:number,seed:number)=>{let n=Math.imul(x,374761393)^Math.imul(z,668265263)^seed;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296;};
function noise(x:number,z:number,seed:number){
  const ix=Math.floor(x),iz=Math.floor(z),f=(a:number)=>a*a*(3-2*a),u=f(x-ix),v=f(z-iz);
  return (hash(ix,iz,seed)*(1-u)+hash(ix+1,iz,seed)*u)*(1-v)+(hash(ix,iz+1,seed)*(1-u)+hash(ix+1,iz+1,seed)*u)*v;
}
export function terrainSlope(t:SceneBundle["terrain"],i:number):number{
  const x=i%t.nx,z=Math.floor(i/t.nx),left=z*t.nx+Math.max(0,x-1),right=z*t.nx+Math.min(t.nx-1,x+1),
    up=Math.max(0,z-1)*t.nx+x,down=Math.min(t.nz-1,z+1)*t.nx+x;
  return Math.hypot((t.heights[right]-t.heights[left])/(Math.max(1,right-left)*t.width/(t.nx-1)),(t.heights[down]-t.heights[up])/(Math.max(1,(down-up)/t.nx)*t.depth/(t.nz-1)));
}
/** Named author refinements, gated by an explicit versioned interpretation profile. */
export function buildWesternLandscapes(scene:SceneBundle,zones:BiomeZone[]):Uint8Array{
  const t=scene.terrain,n=t.nx*t.nz,index=new RegionIndex(scene.regions),byState=new Map(zones.map(z=>[z.stateId,z])),
    stateIds=new Array<string|undefined>(n),noIce=new Uint8Array(n),reports:NonNullable<NonNullable<SceneBundle["manifest"]["style"]>["landscapeReports"]>=[];
  t.visualBiomes=Array(n).fill(0);t.denseForest=Array(n).fill(0);
  for(let z=0;z<t.nz;z++)for(let x=0;x<t.nx;x++){
    const i=z*t.nx+x;if(!t.land[i])continue;
    const state=index.find(x/(t.nx-1),z/(t.nz-1))?.stateId;stateIds[i]=state;
    t.visualBiomes[i]=visualBiomeCode(byState.get(state??"")?.biome??"temperate");
  }
  const yultoch=zones.find(z=>/\byultoch\b/i.test(z.label));
  if(yultoch){
    const eligible:{i:number;score:number}[]=[];let protectedSamples=0;
    for(let i=0;i<n;i++)if(stateIds[i]===yultoch.stateId){
      // The remaining20% and the mountains retain the savanna/rock interpretation.
      t.visualBiomes[i]=visualBiomeCode("savanna");
      if(t.heights[i]>=AMAZON_HEIGHT||terrainSlope(t,i)>AMAZON_SLOPE){protectedSamples++;continue;}
      const x=(i%t.nx)/(t.nx-1)*t.width,z=Math.floor(i/t.nx)/(t.nz-1)*t.depth;
      eligible.push({i,score:noise(x*.22,z*.22,scene.manifest.generationSeed)*.78+noise(x*.53,z*.53,scene.manifest.generationSeed^0x671)*.22});
    }
    eligible.sort((a,b)=>b.score-a.score||a.i-b.i);
    const count=Math.round(eligible.length*.8);
    for(const {i}of eligible.slice(0,count)){t.visualBiomes[i]=visualBiomeCode("tropical");t.denseForest[i]=1;}
    yultoch.summary="Amazonie dense · savanes et massifs préservés";
    reports.push({kind:"amazon",stateId:yultoch.stateId,eligibleSamples:eligible.length,affectedSamples:count,protectedSamples,coverage:count/Math.max(1,eligible.length),mountainHeight:AMAZON_HEIGHT,mountainSlope:AMAZON_SLOPE});
  }
  const ulagon=zones.find(z=>/\bulagon\b/i.test(z.label));
  if(ulagon){
    const cells=stateIds.map((id,i)=>id===ulagon.stateId?i:-1).filter(i=>i>=0),western=cells.filter(i=>(i%t.nx)/(t.nx-1)<.5),
      xs=(western.length?western:cells).map(i=>(i%t.nx)/(t.nx-1)).sort((a,b)=>a-b);
    if(!xs.length)return noIce;
    const cutoff=xs[Math.floor((xs.length-1)*.6)];let count=0;
    for(const i of cells)if((i%t.nx)/(t.nx-1)>=cutoff){t.visualBiomes[i]=visualBiomeCode("taiga");noIce[i]=1;count++;}
    ulagon.summary="Ouest glaciaire · est boréal sans glace";
    reports.push({kind:"ice-retreat",stateId:ulagon.stateId,eligibleSamples:cells.length,affectedSamples:count,protectedSamples:cells.length-count,coverage:count/Math.max(1,cells.length),cutoffU:cutoff});
  }
  scene.manifest.style={...scene.manifest.style!,landscapeStyle:"western-continent-v1",landscapeReports:reports};
  return noIce;
}

/** Resolve the actual main land feature, rather than relocating source places. */
export function westernMainland(map:NormalizedMap):number|undefined{
  const features=new Map<number,{n:number;x:number}>();
  for(const c of map.cells)if(c.h>=20){const f=features.get(c.f)??{n:0,x:0};f.n++;f.x+=c.p[0];features.set(c.f,f);}
  return [...features].filter(([,f])=>f.x/f.n<map.width*.5).sort((a,b)=>b[1].n-a[1].n||a[0]-b[0])[0]?.[0];
}

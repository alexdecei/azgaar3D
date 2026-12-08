import { Color } from "three";
import type { NormalizedMap } from "../azgaar/parser";
import type { BiomeKey, BiomeZone, GenerationParameters, SceneBundle } from "../model";
import { buildWesternLandscapes, terrainSlope } from "./landscapes";
import { BIOMES, visualBiomeKey } from "../biomes";
import { RegionIndex, heightAt } from "../viewer/spatial";

const hash = (x:number,z:number,seed:number) => { let n=Math.imul(x,374761393)^Math.imul(z,668265263)^seed; n=Math.imul(n^(n>>>13),1274126177); return ((n^(n>>>16))>>>0)/4294967296; };
/** Regional identities are an explicit artistic interpretation, never source biome edits. */
export function inferBiomeZones(map: NormalizedMap, overrides: GenerationParameters["biomeOverrides"] = {}): BiomeZone[] {
  const stats=map.states.map(state=>{
    const cells=map.cells.filter(c=>c.h>=20&&c.state===state.i), n=cells.length;
    return {state, cells,n, temp:cells.reduce((v,c)=>v+(c.gridTemperature??12),0)/n,
      h:cells.reduce((v,c)=>v+c.h,0)/n,
      dry:cells.filter(c=>[1,2,3].includes(c.biome)).length/n,
      wet:cells.filter(c=>c.biome===12).length/n,
      forest:cells.filter(c=>[5,6,7,8,9].includes(c.biome)).length/n};
  }).filter(s=>s.n>0);
  const assigned=new Map<string,BiomeKey>();
  const choose=(biome:BiomeKey, score:(s:typeof stats[number])=>number)=>{
    const next=[...stats].filter(s=>!assigned.has(String(s.state.i))).sort((a,b)=>score(b)-score(a)||a.state.i-b.state.i)[0];
    if(next)assigned.set(String(next.state.i),biome);
  };
  // On a continent, provide distinct ecological anchors ranked by real climate,
  // aridity, elevation and forest/wetland coverage. Small maps use inference only.
  if(stats.length>=10){
    choose("ice",s=>-s.temp); choose("taiga",s=>-s.temp);
    choose("desert",s=>s.dry*40+s.temp*.5);
    choose("canyon",s=>s.dry*35+s.h*.12);
    choose("tropical",s=>s.temp+s.forest*8);
    choose("wetland",s=>s.wet*100+s.temp*.15);
    choose("crimson",s=>s.forest*20-Math.abs(s.temp-15)*.5-Math.log(s.n)*.8);
    choose("wasteland",s=>s.h*.6+s.dry*8-Math.log(s.n)*5);
  }
  return stats.map(s=>{
    const biome=overrides[String(s.state.i)]??assigned.get(String(s.state.i))??
      (s.temp<2?"ice":s.temp<11?"taiga":s.dry>.5?"desert":s.temp>24?"tropical":s.temp>20?"savanna":"temperate");
    return {stateId:String(s.state.i),label:s.state.name,biome,
      uv:{u:s.cells.reduce((n,c)=>n+c.p[0],0)/s.n/map.width,v:s.cells.reduce((n,c)=>n+c.p[1],0)/s.n/map.height}};
  });
}

export function applyBiomeZones(scene:SceneBundle,map:NormalizedMap,parameters:GenerationParameters):void {
  const zones=inferBiomeZones(map,parameters.biomeOverrides), byState=new Map(zones.map(z=>[z.stateId,z])), t=scene.terrain,
    regions=new RegionIndex(scene.regions), old=t.colors.slice(), palettes=new Map(Object.entries(BIOMES).map(([key,b])=>[key,{ground:new Color(b.ground),forest:new Color(b.forest),stone:new Color(b.stone)}]));
  const noIce=parameters.landscapeStyle ? buildWesternLandscapes(scene,zones) : undefined;
  for(let z=0;z<t.nz;z++)for(let x=0;x<t.nx;x++){
    const i=z*t.nx+x;if(!t.land[i])continue;
    const poly=regions.find(x/(t.nx-1),z/(t.nz-1)), zone=poly&&byState.get(poly.stateId), key=visualBiomeKey(t.visualBiomes?.[i]??0)??zone?.biome, p=key&&palettes.get(key);
    if(!zone||!p)continue;
    const slope=Math.hypot((t.heights[i]-t.heights[z*t.nx+Math.max(0,x-1)])/(t.width/(t.nx-1)),(t.heights[i]-t.heights[Math.max(0,z-1)*t.nx+x])/(t.depth/(t.nz-1))),
      forest=t.denseForest?.[i] ? .88 : [5,6,7,8,9,12].includes(t.biomes[i])?.52:.12,
      c=p.ground.clone().lerp(p.forest,forest).lerp(p.stone,Math.min(.75,Math.max(0,(slope-.45)*.5))),
      snow=noIce?.[i] ? 0 : Math.max(0,Math.min(1,(Math.min(old[i*3],old[i*3+1],old[i*3+2])-.42)/.38));
    c.multiplyScalar(.95+hash(x>>2,z>>2,parameters.seed)*.1);
    // Climate snow remains a minimum even where a whole state has another identity.
    c.lerp(new Color("#dfe9e9"),snow*.96).toArray(t.colors,i*3);
  }
  // A short ecotone softens color joins, without moving a political boundary or mask.
  const colored=t.colors.slice();
  for(let z=1;z<t.nz-1;z++)for(let x=1;x<t.nx-1;x++){
    const i=z*t.nx+x;if(!t.land[i])continue;
    const neighbors=[i-1,i+1,i-t.nx,i+t.nx].filter(j=>t.land[j]);
    for(let c=0;c<3;c++)t.colors[i*3+c]=colored[i*3+c]*.72+neighbors.reduce((v,j)=>v+colored[j*3+c],0)/Math.max(1,neighbors.length)*.28;
  }
  scene.manifest.style={...scene.manifest.style!,biomeStyle:"state-zones-v1",biomeZones:zones};
}

export function populateBiomeProps(scene:SceneBundle,parameters:GenerationParameters):void {
  const t=scene.terrain, regions=new RegionIndex(scene.regions), zones=new Map(scene.manifest.style!.biomeZones!.map(z=>[z.stateId,z])), assets=scene.manifest.assets,
    western=!!parameters.landscapeStyle, amazon=scene.manifest.style?.landscapeReports?.find(r=>r.kind==="amazon"),ice=scene.manifest.style?.landscapeReports?.find(r=>r.kind==="ice-retreat"),
    candidates:{prop:SceneBundle["props"][number];cost:number;rank:number;group:number;stateId:string}[]=[],
    obstacles=new Map<string,[number,number,number][]>(), bucket=(x:number,z:number)=>`${Math.floor(x)},${Math.floor(z)}`;
  const block=(x:number,z:number,r:number)=>{const k=bucket(x,z),a=obstacles.get(k)??[];a.push([x,z,r]);obstacles.set(k,a);};
  for(const l of scene.locations)block(l.position[0],l.position[2],l.capital?.4:.2);
  for(const line of scene.lines)for(let i=1;i<line.points.length;i++){
    const a=line.points[i-1],b=line.points[i],steps=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/.2);
    for(let j=0;j<=steps;j++)block(a[0]+(b[0]-a[0])*j/steps,a[2]+(b[2]-a[2])*j/steps,line.kind==="river"?.12:.08);
  }
  const blocked=(x:number,z:number)=>{for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)if(obstacles.get(bucket(x+dx,z+dz))?.some(([a,b,r])=>Math.hypot(x-a,z-b)<r))return true;return false;};
  const cache=new Map<string,typeof assets>();
  for(const biome of Object.keys(BIOMES) as BiomeKey[])for(const category of ["trees","accents"]){
    cache.set(biome+category,assets.filter(a=>!a.purpose&&a.role==="nature"&&a.biomes?.includes(biome)&&
      (category==="trees"?(a.category==="conifer"||a.category==="broadleaf"):["grass","bush","rock"].includes(a.category??""))));
  }
  const canopy=assets.filter(a=>a.purpose==="amazon-canopy");
  const densePool=canopy.length?canopy:assets.filter(a=>a.familyId==="deciduous");
  const generate=(spacing:number,densePass:boolean)=>{
    for(let row=1;row<t.depth/spacing-1;row++)for(let col=1;col<t.width/spacing-1;col++){
      const r=hash(col,row,parameters.seed^(densePass?0x851:0)),r2=hash(col,row,parameters.seed^0x5172),
        x=-t.width/2+(col+(row%2)*.5+(r-.5)*.45)*spacing,z=-t.depth/2+(row+(r2-.5)*.45)*spacing,
        u=x/t.width+.5,v=z/t.depth+.5,ix=Math.round(u*(t.nx-1)),iz=Math.round(v*(t.nz-1)),i=iz*t.nx+ix;
      if(ix<1||iz<1||ix>=t.nx-1||iz>=t.nz-1||!t.land[i]||!t.land[i-1]||!t.land[i+1]||!t.land[i-t.nx]||!t.land[i+t.nx])continue;
      if(densePass&&!t.denseForest?.[i])continue;
      const p=regions.find(u,v),zone=p&&zones.get(p.stateId);if(!zone||blocked(x,z))continue;
      const dense=!!(t.denseForest?.[i]&&p.stateId===amazon?.stateId);
      if(densePass!==dense)continue;
      const slope=Math.hypot((t.heights[i+1]-t.heights[i-1])/(2*t.width/(t.nx-1)),(t.heights[i+t.nx]-t.heights[i-t.nx])/(2*t.depth/(t.nz-1))),h=heightAt(t,u,v);
      if(slope>1.1||t.heights[i]>3.5)continue;
      const mountain=p.stateId===amazon?.stateId&&(h>=(amazon.mountainHeight??1.4)||slope>(amazon.mountainSlope??.75));
      const owner=scene.manifest.regionLayer==="state" ? scene.manifest.regionCatalog.find(r=>r.maskIndex===t.regionMask[i])?.sourceId : regions.find(ix/(t.nx-1),iz/(t.nz-1))?.stateId,
        sampled=owner===p.stateId?visualBiomeKey(t.visualBiomes?.[i]??0):undefined,biome=p.stateId===ice?.stateId&&u>=(ice.cutoffU??1)?"taiga":sampled??zone.biome,look=BIOMES[biome],
        cluster=hash(Math.floor(x*.7),Math.floor(z*.7),parameters.seed^0x71),
        tree=!mountain&&parameters.treeDensity>0&&(dense?r<.96&&parameters.treeDensity>0:r<look.density*parameters.treeDensity*1.15&&cluster>.22),
        accent=!tree&&r2<(dense?.16:.055);
      if(!tree&&!accent)continue;
      let pool=dense&&tree?(r2<.88?densePool:(cache.get("tropicaltrees")??densePool)):(cache.get(biome+(tree?"trees":"accents"))??[]);
      if(p.stateId===ice?.stateId&&biome!=="ice")pool=pool.filter(a=>!a.id.startsWith("snow-"));
      if(mountain)pool=pool.filter(a=>a.category==="rock");
      const asset=pool[Math.floor(hash(col,row,parameters.seed^0x821)*pool.length)];if(!asset)continue;
      const scale=tree?parameters.treeScale*(.82+hash(col,row,parameters.seed^0x91)*.3):asset.id==="canyon-rock"?.45:asset.category==="rock"?.55:asset.category==="grass"?.85:.4;
      const prop={id:`${densePass?"amazon":"zone"}-${row}-${col}`,assetId:asset.id,position:[x,h+(asset.groundOffset??0)*scale,z] as [number,number,number],rotation:r2*Math.PI*2,scale};
      candidates.push({prop,cost:asset.triangles??1000,rank:hash(col,row,parameters.seed^0x9777),group:dense?0:x<0?1:2,stateId:p.stateId});
    }
  };
  generate(.25,false);if(western&&amazon)generate(.18,true);
  const ranked=candidates.sort((a,b)=>a.rank-b.rank),accepted=new Set<typeof candidates[number]>();let triangles=0;
  if(western){
    for(const id of zones.keys())for(const c of ranked.filter(c=>c.stateId===id).slice(0,4)){accepted.add(c);triangles+=c.cost;}
    for(const [group,quota]of [[0,1_800_000],[1,900_000],[2,500_000]]){
      let spent=[...accepted].filter(c=>c.group===group).reduce((n,c)=>n+c.cost,0);for(const c of ranked)if(c.group===group&&!accepted.has(c)&&spent+c.cost<=quota){accepted.add(c);spent+=c.cost;triangles+=c.cost;}
    }
  }
  for(const c of (western?[...ranked].sort((a,b)=>a.group-b.group||a.rank-b.rank):ranked))if(!accepted.has(c)&&triangles+c.cost<=3_200_000){accepted.add(c);triangles+=c.cost;}
  scene.props=[...accepted].slice(0,western?8000:7000).map(c=>c.prop).sort((a,b)=>a.id.localeCompare(b.id));
  scene.manifest.style={...scene.manifest.style!,treeScale:parameters.treeScale,treeSpacing:.25};
}

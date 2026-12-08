import type { NormalizedMap } from "../azgaar/parser";
import { westernMainland } from "./landscapes";
import type { GenerationParameters, SceneBundle } from "../model";
import { heightAt, RegionIndex } from "../viewer/spatial";

/** Limited symbolic display of real Azgaar burgs, with their original identities. */
export function populateMedievalSettlements(scene:SceneBundle,map:NormalizedMap,parameters?:GenerationParameters):void {
  const t=scene.terrain,index=new RegionIndex(scene.regions),pop=new Map(map.pois.map(p=>[p.id,p.population??0]));
  const feature=parameters?.settlementFocus === "west" ? westernMainland(map) : undefined,
    cells=new Map(map.cells.map(c=>[c.i,c]));
  if(feature!==undefined){
    let xmin=Infinity,xmax=-Infinity,zmin=Infinity,zmax=-Infinity;
    for(const c of map.cells)if(c.h>=20&&c.f===feature)for(const [x,y]of c.polygon){xmin=Math.min(xmin,x/map.width*t.width-t.width/2);xmax=Math.max(xmax,x/map.width*t.width-t.width/2);zmin=Math.min(zmin,y/map.height*t.depth-t.depth/2);zmax=Math.max(zmax,y/map.height*t.depth-t.depth/2);}
    const cx=(xmin+xmax)/2,cz=(zmin+zmax)/2,span=Math.max(xmax-xmin,zmax-zmin);
    scene.manifest.cameraFocus={label:"Continent ouest",target:[cx,0,cz],position:[cx,span*.95,cz+span*.95]};
    scene.manifest.style={...scene.manifest.style!,settlementFocus:"west"};
  }
  const valid=scene.locations.filter(l=>l.sourceKind==="burg"&&(()=>{const cell=index.find(l.position[0]/t.width+.5,l.position[2]/t.depth+.5);return !!cell&&(feature===undefined||cells.get(cell.cellId)?.f===feature);})());
  const chosen:typeof valid=[];
  const place=(role:"capital"|"city"|"village",pool:typeof valid,count:number,gap:number)=>{
    const asset=scene.manifest.assets.find(a=>a.role===role);if(!asset)return;
    for(const l of pool){
      if(count<=0)break;
      if(chosen.some(p=>Math.hypot(p.position[0]-l.position[0],p.position[2]-l.position[2])<gap))continue;
      const [x,,z]=l.position,scale=role==="capital"?.7:role==="city"?.52:.4;
      // Keep the placement at its source XY; footprints remain cartographic symbols.
      scene.props.push({id:`settlement-${role}-${l.sourceId}`,assetId:asset.id,locationId:l.sourceId,
        position:[x,heightAt(t,x/t.width+.5,z/t.depth+.5),z],rotation:Math.PI/4,scale});
      chosen.push(l);count--;
    }
  };
  const descending=[...valid].sort((a,b)=>(pop.get(b.sourceId)??0)-(pop.get(a.sourceId)??0)||a.sourceId.localeCompare(b.sourceId));
  place("capital",descending.filter(l=>l.capital),3,8);
  place("city",descending.filter(l=>!l.capital),8,4);
  const used=new Set(chosen.map(l=>l.sourceId));
  place("village",descending.filter(l=>!l.capital&&!used.has(l.sourceId)).reverse(),12,2.5);
}

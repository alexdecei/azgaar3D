import { useEffect, useMemo } from "react";
import { BufferGeometry, Float32BufferAttribute, DoubleSide } from "three";
import type { SceneBundle } from "../model";
import { coastEdges, coastalSampler } from "./coastalGeometry";
import { heightAt, RegionIndex } from "./spatial";

/** Exact source polygon overlay; hover/select never recolor baked terrain data. */
function RegionShape({scene,id,selected,revision}:{scene:SceneBundle;id:string;selected:boolean;revision:number}){
  const [fill,border]=useMemo(()=>{
    const t=scene.terrain, cells=scene.regions.filter(p=>p.sourceId===id), index=new RegionIndex(scene.regions),
      ground=scene.manifest.style?.surface?.artStyle?coastalSampler(scene,index):(u:number,v:number)=>heightAt(t,u,v),
      xyz=(p:[number,number],lift:number)=>[(p[0]-.5)*t.width,ground(p[0],p[1])+lift,(p[1]-.5)*t.depth],
      positions:number[]=[],lines:number[]=[];
    for(const cell of cells){
      const ps=cell.points,c:[number,number]=[ps.reduce((n,p)=>n+p[0],0)/ps.length,ps.reduce((n,p)=>n+p[1],0)/ps.length];
      for(let i=0;i<ps.length;i++)positions.push(...xyz(c,.018),...xyz(ps[i],.018),...xyz(ps[(i+1)%ps.length],.018));
    }
    for(const [a,b] of coastEdges(cells))lines.push(...xyz(a,.032),...xyz(b,.032));
    const a=new BufferGeometry(),b=new BufferGeometry();
    a.setAttribute("position",new Float32BufferAttribute(positions,3));b.setAttribute("position",new Float32BufferAttribute(lines,3));
    return [a,b];
  },[scene.regions,scene.terrain,id,scene.manifest.style?.surface?.artStyle,revision]);
  useEffect(()=>()=>{fill.dispose();border.dispose();},[fill,border]);
  return <group name={selected?"state-selected":"state-hovered"} userData={{sourceId:id}}>
    <mesh geometry={fill} renderOrder={4} raycast={()=>null}>
      <meshBasicMaterial color={selected?"#ffdf97":"#fff3ce"} transparent opacity={selected?.15:.065} depthWrite={false} side={DoubleSide} polygonOffset polygonOffsetFactor={-2}/>
    </mesh>
    <lineSegments geometry={border} renderOrder={5} raycast={()=>null}>
      <lineBasicMaterial color={selected?"#e9d398":"#fbf4d9"} transparent opacity={selected?.6:.28} depthWrite={false}/>
    </lineSegments>
  </group>;
}
export function RegionOverlay({scene,hovered,selected,revision}:{scene:SceneBundle;hovered?:string|null;selected?:string|null;revision:number}){
  return <>{hovered&&hovered!==selected&&<RegionShape scene={scene} id={hovered} selected={false} revision={revision}/>}
    {selected&&<RegionShape scene={scene} id={selected} selected revision={revision}/>}</>;
}

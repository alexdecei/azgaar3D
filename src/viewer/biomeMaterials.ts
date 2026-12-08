import { MeshStandardMaterial } from "three";
const decorated=new WeakSet<MeshStandardMaterial>();
/** Preserve the MegaKit leaf alpha/normal maps; change only its leaf RGB, not bark. */
export function crimsonLeaves(material:MeshStandardMaterial):void{
  if(decorated.has(material)||!/leaves/i.test(material.name))return;
  decorated.add(material);
  const original=material.onBeforeCompile,key=material.customProgramCacheKey;
  material.onBeforeCompile=(shader,renderer)=>{
    original.call(material,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
      float redLeafShade=clamp(dot(diffuseColor.rgb,vec3(.2126,.7152,.0722))*2.8,.0,1.0);
      diffuseColor.rgb=mix(vec3(.105,.012,.028),vec3(.48,.065,.105),redLeafShade);`);
  };
  material.customProgramCacheKey=()=>key.call(material)+"-crimson-leaves-v1";material.needsUpdate=true;
}

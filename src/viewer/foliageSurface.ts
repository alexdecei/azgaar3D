import { MeshStandardMaterial } from "three";
const originals = new WeakMap<MeshStandardMaterial, {
  hook: MeshStandardMaterial["onBeforeCompile"]; key: MeshStandardMaterial["customProgramCacheKey"]; amount: { value: number }; style: { value: number }; native: {value:number};
}>();
export function foliageSurface(material: MeshStandardMaterial, amount: number | undefined, height: number, storybook = false, native = false): void {
  let saved = originals.get(material);
  if (amount === undefined) {
    if (saved) { material.onBeforeCompile = saved.hook; material.customProgramCacheKey = saved.key; originals.delete(material); material.needsUpdate = true; }
    return;
  }
  if (saved) { saved.amount.value = amount; saved.style.value = +storybook; saved.native.value = +native; return; }
  saved = { hook: material.onBeforeCompile, key: material.customProgramCacheKey, amount: { value: amount }, style: { value: +storybook }, native: {value:+native} };
  originals.set(material, saved);
  const original = saved;
  material.onBeforeCompile = (shader, renderer) => {
    original.hook.call(material, shader, renderer);
    shader.uniforms.uArtLeaves = original.amount;
    shader.uniforms.uArtLeafStyle = original.style;
    shader.uniforms.uArtLeafNative = original.native;
    shader.vertexShader = "varying vec2 vArtLeaves;\n" + shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
float artInstance=0.5;
#ifdef USE_INSTANCING
artInstance=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);
#endif
vArtLeaves=vec2(clamp(transformed.y/${height.toFixed(6)},0.0,1.0),artInstance);`);
    shader.fragmentShader = "varying vec2 vArtLeaves;\nuniform float uArtLeaves;\nuniform float uArtLeafStyle;\nuniform float uArtLeafNative;\n" + shader.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
float artLeafMask=smoothstep(.01,.06,diffuseColor.g-max(diffuseColor.r,diffuseColor.b)*1.15);
float artLeafShade=1.0+uArtLeaves*((vArtLeaves.y-.5)*.65+(vArtLeaves.x-.6)*.55);
diffuseColor.rgb*=mix(1.0,artLeafShade,artLeafMask);`).replace("#include <color_fragment>", `#include <color_fragment>
if(uArtLeafNative>.5) {
  float nativeGreen=smoothstep(.01,.06,diffuseColor.g-max(diffuseColor.r,diffuseColor.b)*1.15);
  diffuseColor.rgb*=1.0+nativeGreen*uArtLeaves*((vArtLeaves.y-.5)*.25+(vArtLeaves.x-.6)*.12);
}
if(uArtLeafStyle>.5) {
  float artWoodLuma=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
  vec3 artWood=mix(diffuseColor.rgb,artWoodLuma*vec3(1.12,.98,.8),.8)*.82;
  diffuseColor.rgb=mix(diffuseColor.rgb,artWood,(1.0-artLeafMask)*.85);
  vec3 artLow=vec3(.012,.055,.032), artHigh=vec3(.07,.27,.09);
  float artCrown=clamp(vArtLeaves.x*.85+vArtLeaves.y*.18,0.0,1.0);
  vec3 artLeafPalette=mix(artLow,artHigh,artCrown)*( .9+.2*vArtLeaves.y );
  diffuseColor.rgb=mix(diffuseColor.rgb,artLeafPalette,artLeafMask*.88);
}`).replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
if(uArtLeafStyle>.5) roughnessFactor=mix(.9,roughnessFactor,artLeafMask);`);
  };
  material.customProgramCacheKey = () => original.key.call(material) + "-foliage-surface-v3";
  material.needsUpdate = true;
}

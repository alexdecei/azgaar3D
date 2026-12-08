import { useContext, useEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { Color, DoubleSide, FrontSide, MeshPhysicalMaterial, MeshStandardMaterial, Vector2 } from "three";
import type { SceneBundle, SurfaceSettings } from "../model";
import { fieldTexture, fillField, grainTexture } from "./surfaceTextures";
import { ArtMapContext } from "./ArtMaps";

const common = /* glsl */`
varying vec3 vArtWorld;
varying vec3 vArtNormal;
uniform sampler2D uArtField;
uniform sampler2D uArtGrain;
uniform sampler2D uArtMap;
uniform vec2 uArtSize;
uniform vec2 uArtBounds;
uniform float uArtDetail, uArtScale, uArtBump, uArtSmooth, uArtWaterDetail;
uniform vec3 uArtWaterColor;
uniform float uArtStyle, uArtContact, uArtZones;
float artHash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
vec2 artGradient(vec2 p) { float a=artHash(p)*6.2831853; return vec2(cos(a),sin(a)); }
float artNoise(vec2 p) {
  vec2 i=floor(p), f=fract(p), s=f*f*f*(f*(f*6.0-15.0)+10.0);
  return .5+.7*mix(mix(dot(artGradient(i),f),dot(artGradient(i+vec2(1,0)),f-vec2(1,0)),s.x),mix(dot(artGradient(i+vec2(0,1)),f-vec2(0,1)),dot(artGradient(i+vec2(1,1)),f-vec2(1,1)),s.x),s.y);
}
float artFbm(vec2 p) { mat2 r=mat2(.8,-.6,.6,.8); return artNoise(p)*.57+artNoise(r*p*2.03+17.3)*.28+artNoise(r*r*p*4.07-9.1)*.15; }
vec3 artField(vec2 uv) {
  vec2 p=clamp(uv,0.0,1.0)*(uArtSize-1.0), f=fract(p);
  f=f*f*(3.0-2.0*f);
  return texture2D(uArtField,(floor(p)+f+.5)/uArtSize).rgb;
}
`;
const terrainColor = /* glsl */`
vec3 artBase=artField(vArtWorld.xz/uArtBounds+.5);
vec3 artN=abs(normalize(vArtNormal));
vec3 artWeights=pow(artN,vec3(4.0)); artWeights/=max(.0001,artWeights.x+artWeights.y+artWeights.z);
vec3 artP=vArtWorld*uArtScale;
vec3 artGround=texture2D(uArtGrain,artP.xz*.95).rgb;
float artStone=texture2D(uArtGrain,artP.yz*1.5).g*artWeights.x+texture2D(uArtGrain,artP.xz*1.5).g*artWeights.y+texture2D(uArtGrain,artP.xy*1.5).g*artWeights.z;
float artSnow=smoothstep(.50,.79,min(artBase.r,min(artBase.g,artBase.b)));
float artRock=smoothstep(.18,.62,1.0-artN.y)*(1.0-artSnow);
if(uArtStyle>.5) artRock*=smoothstep(1.15,2.4,vArtWorld.y);
float artGrain=mix(artGround.r,artStone,artRock); artGrain=mix(artGrain,artGround.b,artSnow);
float artMacro=artFbm(vArtWorld.xz*.62);
float artRelief=(artGrain-.5)*mix(.055,.15,artRock)*(1.0-artSnow*.6);
diffuseColor.rgb=artBase*(1.0+uArtDetail*((artGrain-.5)*.52+(artMacro-.5)*.22));
if(uArtStyle>.5) {
  vec2 artUV=vArtWorld.xz/uArtBounds+.5;
  vec4 artMap=texture2D(uArtMap,artUV);
  vec3 artMeadow=mix(vec3(.16,.285,.05),vec3(.34,.43,.105),artFbm(vArtWorld.xz*.22));
  vec3 artSlate=mix(vec3(.15,.20,.25),vec3(.32,.35,.33),artN.y);
  vec3 artPalette=mix(artMeadow,artSlate,artRock);
  float artDry=smoothstep(.0,.10,artBase.r-artBase.g*1.07)*(1.0-artRock);
  artPalette=mix(artPalette,vec3(.45,.39,.18),artDry);
  artPalette=mix(artPalette,vec3(.83,.88,.89),artSnow);
  if(uArtZones>.5) artPalette=artBase*(.97+(artMacro-.5)*.08);
  float artBeach=(1.0-smoothstep(.06,.55,artMap.g))*(1.0-artSnow);
  artPalette=mix(artPalette,vec3(.70,.57,.34),artBeach);
  float artForest=smoothstep(.08,.55,artMap.r)*(1.0-artSnow)*(1.0-artBeach);
  artPalette=mix(artPalette,uArtZones>.5?artPalette*.7:vec3(.075,.16,.045),artForest*.55);
  diffuseColor.rgb=mix(artBase,artPalette,.88)*(1.0+uArtDetail*(artGrain-.5)*.25);
  diffuseColor.rgb*=1.0-artMap.r*uArtContact*.85;
}
`;
const waterColor = /* glsl */`
vec2 artP=vArtWorld.xz*uArtScale;
float artDepth=artField(vArtWorld.xz/uArtBounds+.5).r;
float artCloud=artFbm(artP*.22);
vec3 artShallow=mix(uArtWaterColor,vec3(.12,.34,.35),.42);
diffuseColor.rgb=mix(artShallow,uArtWaterColor,smoothstep(.02,.85,artDepth))*(.97+(artCloud-.5)*.10*uArtWaterDetail);
float artWave=sin(artP.x*1.3+artP.y*.8+artNoise(artP*.3)*3.0)+.42*sin(artP.y*2.4-artP.x*.72);
float artRelief=artWave*.018*uArtWaterDetail;
if(uArtStyle>.5) {
  float artShore=texture2D(uArtMap,vArtWorld.xz/uArtBounds+.5).g;
  vec3 artLagoon=vec3(.065,.32,.31);
  diffuseColor.rgb=mix(artLagoon,uArtWaterColor,smoothstep(.015,.38,artShore));
  float artFoam=(1.0-smoothstep(.005,.07,artShore))*smoothstep(.2,.7,artNoise(artP*12.0));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.73,.85,.76),artFoam*.5);
  float artFineWave=sin(artP.x*4.0+artP.y*2.0+artNoise(artP*.7)*6.0)+.35*sin(artP.y*6.0-artP.x*1.5+artNoise(artP*.9+3.0)*3.0);
  artRelief=artFineWave*.018*uArtWaterDetail;
}
`;
const bump = /* glsl */`
vec3 artFace=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
normal=normalize(mix(artFace,normal,uArtSmooth));
vec3 artDx=dFdx(-vViewPosition), artDy=dFdy(-vViewPosition);
vec3 artR1=cross(artDy,normal), artR2=cross(normal,artDx);
float artDet=dot(artDx,artR1);
vec3 artGrad=sign(artDet)*(dFdx(artRelief)*artR1+dFdy(artRelief)*artR2);
normal=normalize(abs(artDet)*normal-uArtBump*artGrad);
`;

export function SurfaceMaterial({ scene, settings, revision = 0, selectedRegionId, water = false, doubleSided = false }: {
  scene: SceneBundle; settings: SurfaceSettings; revision?: number; selectedRegionId?: string | null; water?: boolean; doubleSided?: boolean;
}) {
  const t = scene.terrain, invalidate = useThree(s => s.invalidate), artMap = useContext(ArtMapContext);
  const resources = useMemo(() => {
    const field = fieldTexture(t), grain = grainTexture(), material = water ? new MeshPhysicalMaterial({ roughness: .32, metalness: 0, side: doubleSided ? DoubleSide : FrontSide }) : new MeshStandardMaterial({ roughness: .93, metalness: 0 }),
      uniforms = { uArtField: { value: field }, uArtGrain: { value: grain }, uArtSize: { value: new Vector2(t.nx, t.nz) },
        uArtBounds: { value: new Vector2(t.width, t.depth) }, uArtDetail: { value: .5 }, uArtScale: { value: 1 },
        uArtBump: { value: .15 }, uArtSmooth: { value: 1 }, uArtWaterDetail: { value: .4 }, uArtWaterColor: { value: new Color() },
        uArtMap: { value: field }, uArtStyle: { value: 0 }, uArtContact: { value: .8 }, uArtZones: { value: 0 } };
    material.userData.surfaceKind = water ? "continuous-water-v1" : "triplanar-terrain-v1";
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = "varying vec3 vArtWorld;\nvarying vec3 vArtNormal;\n" + shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
vec4 artWorld=vec4(transformed,1.0);
#ifdef USE_INSTANCING
artWorld=instanceMatrix*artWorld;
#endif
vArtWorld=(modelMatrix*artWorld).xyz;
vArtNormal=normalize(mat3(modelMatrix)*normal);`);
      shader.fragmentShader = common + shader.fragmentShader
        .replace("#include <color_fragment>", water ? waterColor : terrainColor)
        .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n" + bump)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*(.92+.16*artNoise(vArtWorld.xz*2.0)),.12,1.0);" +
          (water ? "" : "\nif(uArtStyle>.5) roughnessFactor=mix(roughnessFactor,.45,artRock*.6+artSnow*.75);"));
    };
    material.customProgramCacheKey = () => water ? "continuous-water-v2" : "triplanar-terrain-v2";
    return { field, grain, material, uniforms };
  }, [t.nx, t.nz, t.width, t.depth, water, doubleSided]);
  useEffect(() => {
    const mask = scene.manifest.regionCatalog.find(r => r.sourceId === selectedRegionId)?.maskIndex;
    fillField(resources.field, t, water, mask); invalidate();
  }, [resources, t, revision, selectedRegionId, scene.manifest.regionCatalog, water, invalidate]);
  useEffect(() => {
    const u = resources.uniforms;
    u.uArtDetail.value = settings.detail; u.uArtScale.value = water ? settings.waterScale : settings.scale;
    u.uArtBump.value = water ? .5 : settings.bump; u.uArtSmooth.value = water ? 1 : settings.smoothness;
    u.uArtWaterDetail.value = settings.waterDetail; u.uArtWaterColor.value.set(settings.waterColor);
    u.uArtStyle.value = artMap && settings.artStyle ? 1 : 0; u.uArtMap.value = artMap ?? resources.field;
    u.uArtContact.value = settings.contact ?? .8;
    u.uArtZones.value = scene.manifest.style?.biomeStyle ? 1 : 0;
    resources.material.roughness = water ? settings.waterRoughness : settings.roughness;
    if (resources.material instanceof MeshPhysicalMaterial) {
      resources.material.clearcoat = settings.artStyle ? .22 : 0;
      resources.material.clearcoatRoughness = .25; resources.material.ior = 1.333;
    }
    invalidate();
  }, [settings, resources, artMap, water, invalidate, scene.manifest.style?.biomeStyle]);
  useEffect(() => () => { resources.field.dispose(); resources.grain.dispose(); resources.material.dispose(); }, [resources]);
  return <primitive object={resources.material} attach="material" />;
}

// Official FREE downloads only. --fetch acquires/extracts; --convert runs Blender.
// Running without flags packages already converted models and regenerates metadata.
import { readFile, writeFile, mkdir, access } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { NodeIO, getBounds } from "@gltf-transform/core";
import { unzipSync } from "fflate";
import path from "node:path";
const cache=".tmp/biomes";
const exists=async p=>{try{await access(p);return true;}catch{return false;}};
const packs=[
  {key:"nature",url:"https://quaternius.itch.io/150-lowpoly-nature-models",id:1588309},
  {key:"medieval",url:"https://kaylousberg.itch.io/kaykit-medieval-hexagon",id:10278234},
  {key:"megakit",url:"https://quaternius.itch.io/stylized-nature-megakit",id:11055123},
];
if(process.argv.includes("--fetch"))for(const pack of packs){
  await mkdir(cache,{recursive:true});
  const target=`${cache}/${pack.key}.zip`;
  if(!await exists(target)){
    const response=await fetch(pack.url+"/purchase"),html=await response.text(),
      token=html.match(/<meta[^>]+name="csrf_token"[^>]+content="([^"]+)"/)?.[1]??html.match(/<meta[^>]+name="csrf_token"[^>]+value="([^"]+)"/)?.[1];
    if(!token)throw Error("Free download token missing: "+pack.key);
    const result=await fetch(`${pack.url}/file/${pack.id}?source=view_game&as_props=1`,{method:"POST",headers:{
      "Content-Type":"application/x-www-form-urlencoded",Cookie:response.headers.getSetCookie().map(c=>c.split(";")[0]).join("; "),
      Referer:pack.url+"/purchase","X-Requested-With":"XMLHttpRequest"},body:new URLSearchParams({csrf_token:token})});
    const {url}=await result.json();if(!url)throw Error("Free upload unavailable: "+pack.key);
    const bytes=await fetch(url);if(!bytes.ok)throw Error("Download failed: "+pack.key);
    await writeFile(target,new Uint8Array(await bytes.arrayBuffer()));
  }
  const archive=unzipSync(new Uint8Array(await readFile(target))),root=path.resolve(cache,pack.key);
  for(const [name,bytes]of Object.entries(archive)){
    if(name.endsWith("/"))continue;
    const dest=path.resolve(root,name);
    if(!dest.startsWith(root+path.sep))throw Error("Unsafe archive path");
    await mkdir(path.dirname(dest),{recursive:true});await writeFile(dest,bytes);
  }
  console.log("Official free pack ready:",pack.key);
}
if(process.argv.includes("--convert")){
  const blender=process.env.AZGAAR_BLENDER??"C:/Program Files/Blender Foundation/Blender 3.6/blender.exe";
  const result=spawnSync(blender,["--factory-startup","--background","--python","scripts/convert-biome-nature.py"],{stdio:"inherit",windowsHide:true});
  if(result.status!==0)throw Error("Blender conversion failed");
}
const io=new NodeIO(),catalog=[],licenseNature=await readFile(`${cache}/nature/License.txt`,"utf8"),
  medievalRoot=`${cache}/medieval/KayKit_Medieval_Hexagon_Pack_1.0_FREE`,
  licenseMedieval=await readFile(`${medievalRoot}/License.txt`,"utf8"),licenseMega=await readFile(`${cache}/megakit/License_Standard.txt`,"utf8");
await mkdir("public/licenses",{recursive:true});await mkdir("public/assets/medieval",{recursive:true});
for(const [name,text]of [["quaternius-nature",licenseNature],["quaternius-megakit",licenseMega],["kaykit-medieval",licenseMedieval]])await writeFile(`public/licenses/${name}.txt`,text);
const measure=doc=>{
  const b=getBounds(doc.getRoot().listScenes()[0]);let triangles=0;
  for(const mesh of doc.getRoot().listMeshes())for(const p of mesh.listPrimitives())triangles+=(p.getIndices()?.getCount()??p.getAttribute("POSITION").getCount())/3;
  return {triangles,sourceHeight:b.max[1]-b.min[1],sourcePivot:[(b.min[0]+b.max[0])/2,b.min[1],(b.min[2]+b.max[2])/2],volume:(b.max[0]-b.min[0])*(b.max[1]-b.min[1])*(b.max[2]-b.min[2])};
};
const add=async(entry,file,licenseText,author,source,pack)=>{
  const doc=await io.read(file),m=measure(doc);
  if(!Number.isFinite(m.sourceHeight)||m.sourceHeight<=0)throw Error("Invalid bounds: "+file);
  catalog.push({...entry,author,source,license:"CC0-1.0",licenseText,pack:{name:pack,version:pack.startsWith("KayKit")?"1.0":"download-2026-11-13",tier:"FREE",date:"2026-11-13"},
    triangles:m.triangles,groundOffset:entry.category==="rock"?-entry.height*.2:0,
    normalization:{pivot:"bottom-center",upAxis:"Y",sourceHeight:m.sourceHeight,sourcePivot:m.sourcePivot,scale:entry.height/m.sourceHeight}});
};
const selection=JSON.parse(await readFile("scripts/biome-selection.json","utf8"));
for(const {name,tint,triangleBudget,...entry}of selection)await add({...entry,path:`assets/quaternius/${entry.id}.glb`,sourceFile:`${name}.blend`,...(tint?{restrictions:"CC0 sandstone color variant derived from the source model."}:{})},`public/assets/quaternius/${entry.id}.glb`,licenseNature,"Quaternius",packs[0].url,"Ultimate Nature Pack");
for(const [id,name]of [["crimson-tree","CommonTree_1"],["crimson-tree-b","TwistedTree_1"]])await add({id,label:"Arbres pourpres",category:"broadleaf",familyId:"crimson-tree",role:"nature",biomes:["crimson"],height:1.3,path:`assets/quaternius/${id}.glb`,sourceFile:`${name}.gltf`,restrictions:"MegaKit Standard only. Leaf RGB interpreted as crimson by the portable viewer; alpha/normal maps and bark preserved."},`public/assets/quaternius/${id}.glb`,licenseMega,"Quaternius",packs[2].url,"Stylized Nature MegaKit Standard");
const buildingDir=`${medievalRoot}/Assets/gltf/buildings/red`,homes=[];
for(const n of ["A","B"]){const d=await io.read(`${buildingDir}/building_home_${n}_red.gltf`);homes.push({name:`building_home_${n}_red`,volume:measure(d).volume});}
homes.sort((a,b)=>a.volume-b.volume);
for(const [role,name,height,label]of [["capital","building_castle_red",.9,"Capitale · château rouge"],["city","building_archeryrange_red",.6,"Ville · tir à l’arc rouge"],["village",homes[0].name,.35,"Village · petite maison rouge"]]){
  const d=await io.read(`${buildingDir}/${name}.gltf`),dest=`public/assets/medieval/${name}.glb`;await writeFile(dest,await io.writeBinary(d));
  await add({id:`medieval-${role}`,label,category:"custom",familyId:`medieval-${role}`,role,height,path:`assets/medieval/${name}.glb`,sourceFile:name+".gltf"},dest,licenseMedieval,"Kay Lousberg",packs[1].url,"KayKit Medieval Hexagon Pack FREE");
}
await writeFile("src/assets/biome-catalog.json",JSON.stringify(catalog,null,2)+"\n");
await writeFile("public/licenses/biome-provenance.txt","Official FREE CC0 packs only. Quaternius nature replaces current KayKit nature. 28 nature + 2 MegaKit trees + 3 red medieval buildings. Blender conversion: bottom-center, one unit height, material colors baked as vertex colors; nature trees capped at700 triangles, accents250. MegaKit bark simplified, leaf cards retained and textures resized256px. No Draco/Meshopt/KTX2.\n"+packs.map(p=>p.url).join("\n"));
console.log(JSON.stringify(catalog.map(a=>({id:a.id,triangles:a.triangles,height:a.height})),null,2));

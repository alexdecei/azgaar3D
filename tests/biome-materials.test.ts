import { it,expect } from "vitest";
import { MeshStandardMaterial } from "three";
import { crimsonLeaves } from "../src/viewer/biomeMaterials";
import { foliageSurface } from "../src/viewer/foliageSurface";
it("keeps crimson leaves and alpha handling through workshop toggles without tinting bark",()=>{
  const bark=new MeshStandardMaterial();bark.name="Bark_NormalTree";const original=bark.onBeforeCompile;
  crimsonLeaves(bark);expect(bark.onBeforeCompile).toBe(original);
  const leaf=new MeshStandardMaterial();leaf.name="Leaves_NormalTree";crimsonLeaves(leaf);
  const compile=()=>{
    const s={uniforms:{},vertexShader:"#include <begin_vertex>",fragmentShader:"#include <map_fragment>\n#include <color_fragment>\n#include <alphatest_fragment>\n#include <roughnessmap_fragment>"};
    leaf.onBeforeCompile(s as never,{} as never);return s;
  };
  foliageSurface(leaf,.38,1.3,false,true);
  const first=compile();expect(first.fragmentShader).toContain("redLeafShade");expect(first.fragmentShader).toContain("nativeGreen");
  expect(first.fragmentShader).toContain("#include <alphatest_fragment>");
  foliageSurface(leaf,undefined,1.3);expect(compile().fragmentShader).toContain("redLeafShade");
  foliageSurface(leaf,.2,1.3,false,true);expect(compile().fragmentShader).toContain("nativeGreen");
  leaf.dispose();bark.dispose();
});

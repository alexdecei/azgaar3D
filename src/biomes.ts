import type { BiomeKey } from "./model";

/** Art interpretation only. Canonical Azgaar biome codes remain in terrain.biomes. */
export const BIOMES: Record<BiomeKey, { label: string; ground: string; forest: string; stone: string; density: number; families: string[] }> = {
  ice: { label:"Glaces et toundra", ground:"#d2e0df", forest:"#aebfb7", stone:"#8c9da3", density:.22, families:["snow-pine","snow-birch"] },
  taiga: { label:"Taïga boréale", ground:"#78917b", forest:"#4c6b59", stone:"#7e8a89", density:.8, families:["conifer","snow-pine","birch"] },
  temperate: { label:"Forêt tempérée", ground:"#a0ac69", forest:"#5e7c4d", stone:"#929080", density:.9, families:["deciduous","conifer","birch"] },
  tropical: { label:"Jungle tropicale", ground:"#60985e", forest:"#306e4e", stone:"#7a8c77", density:1, families:["palm","deciduous"] },
  savanna: { label:"Savane dorée", ground:"#bca767", forest:"#8d954d", stone:"#aa9b75", density:.3, families:["deciduous"] },
  desert: { label:"Désert et oasis", ground:"#d0b378", forest:"#b1a768", stone:"#c3a570", density:.1, families:["cactus"] },
  canyon: { label:"Canyons de grès", ground:"#b67a4e", forest:"#a88b55", stone:"#9b603e", density:.14, families:["cactus","dead-tree"] },
  wetland: { label:"Marais et mangroves", ground:"#7da28b", forest:"#467e6b", stone:"#849c8c", density:.8, families:["willow","palm"] },
  crimson: { label:"Forêt pourpre", ground:"#a49a75", forest:"#7b8060", stone:"#9a8b7e", density:.8, families:["crimson-tree"] },
  wasteland: { label:"Terres dévastées", ground:"#777973", forest:"#656c61", stone:"#585e5e", density:.18, families:["dead-tree"] },
};

/** Stable visual-biome codes:0 ocean,1..10 in this exact order. Source codes stay separate. */
export const VISUAL_BIOMES: readonly BiomeKey[] = ["ice","taiga","temperate","tropical","savanna","desert","canyon","wetland","crimson","wasteland"];
export const visualBiomeCode=(key:BiomeKey)=>VISUAL_BIOMES.indexOf(key)+1;
export const visualBiomeKey=(code:number):BiomeKey|undefined=>VISUAL_BIOMES[code-1];

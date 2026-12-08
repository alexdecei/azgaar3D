import { assetSchema, type AssetEntry, type AssetFiles } from "../model";
import catalog from "./kaykit-catalog.json";
import biomeCatalog from "./biome-catalog.json";
// Keep the archived catalog/files for old projects, but do not offer Tree_3 in new casting.
export const LEGACY_ASSETS: AssetEntry[] = assetSchema.array().parse(catalog).filter(a => !/Tree_3_/i.test(a.path));
export const DEFAULT_ASSETS: AssetEntry[] = assetSchema.array().parse(biomeCatalog);
export const ASSET_FAMILIES = DEFAULT_ASSETS.filter(
  (a) => a.id === a.familyId && a.category !== "rock" && (!a.role || a.role === "nature"),
);
export async function loadDefaultAssets(): Promise<AssetFiles> {
  const pairs = await Promise.all(
    DEFAULT_ASSETS.map(async (a) => {
      const res = await fetch("/" + a.path);
      if (!res.ok) throw new Error(`Modèle absent : ${a.label}`);
      return [a.path, new Uint8Array(await res.arrayBuffer())] as const;
    }),
  );
  return Object.fromEntries(pairs);
}
export function bytesToBase64(bytes: Uint8Array): string {
  let result = "";
  for (let i = 0; i < bytes.length; i += 8192)
    result += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(result);
}
export function base64ToBytes(data: string): Uint8Array {
  return Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
}

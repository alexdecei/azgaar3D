import { zipSync, unzipSync, strToU8, strFromU8, type Zippable } from "fflate";
import { encode, decode } from "fast-png";
import {
  manifestSchema,
  safePath,
  sceneSchema,
  type AssetFiles,
  type SceneBundle,
} from "../model";
import { validateGlb } from "./assets";

const MAX_ARCHIVE = 100_000_000;
const MAX_UNPACKED = 250_000_000;
const MAX_FILES = 4096;
const RESERVED = [
  "manifest.json",
  "licenses/assets.json",
  "licenses/README.txt",
];

function validateScene(scene: SceneBundle, files: AssetFiles): void {
  const { manifest, terrain } = scene;
  if (
    terrain.width !== manifest.bounds.width ||
    terrain.depth !== manifest.bounds.height
  )
    throw new Error(
      "SceneBundle : dimensions terrain et manifest incohérentes.",
    );
  const paths = Object.values(manifest.paths);
  if (new Set([...paths, ...RESERVED]).size !== paths.length + RESERVED.length)
    throw new Error("SceneBundle : chemins de données en doublon ou réservés.");
  const assetIds = new Set<string>();
  const assetPaths = new Set<string>();
  for (const asset of manifest.assets) {
    if (
      assetIds.has(asset.id) ||
      assetPaths.has(asset.path) ||
      paths.includes(asset.path) ||
      RESERVED.includes(asset.path)
    )
      throw new Error(
        "SceneBundle : référence asset en doublon ou chemin réservé.",
      );
    assetIds.add(asset.id);
    assetPaths.add(asset.path);
    if (!files[asset.path])
      throw new Error(`SceneBundle : asset absent (${asset.path}).`);
    validateGlb(files[asset.path]);
  }
  const props = new Set<string>();
  for (const prop of scene.props) {
    if (!assetIds.has(prop.assetId))
      throw new Error(
        `SceneBundle : famille végétale inconnue (${prop.assetId}).`,
      );
    if (props.has(prop.id))
      throw new Error("SceneBundle : identifiant de placement en doublon.");
    props.add(prop.id);
  }
  const stateIds = new Set(scene.regions.map(r=>r.stateId)), zoneIds = new Set<string>();
  for(const zone of manifest.style?.biomeZones ?? []) {
    if(!stateIds.has(zone.stateId)||zoneIds.has(zone.stateId)) throw new Error("SceneBundle : zone biome sans État canonique ou en doublon.");
    zoneIds.add(zone.stateId);
  }
  for(const report of manifest.style?.landscapeReports??[])if(!stateIds.has(report.stateId)||report.affectedSamples>report.eligibleSamples)throw new Error("SceneBundle : retouche paysagère incompatible avec les États canoniques.");
  if(manifest.style?.settlementStyle === "medieval") {
    const roles = new Map(manifest.assets.map(a=>[a.id,a.role])), count={capital:0,city:0,village:0},burgs=new Map(scene.locations.filter(l=>l.sourceKind==="burg").map(l=>[l.sourceId,l]));
    for(const prop of scene.props) {
      const role=roles.get(prop.assetId);
      if(role!=="capital"&&role!=="city"&&role!=="village")continue;
      const location=prop.locationId&&burgs.get(prop.locationId);
      if(!location || (role==="capital")!==location.capital)throw new Error("SceneBundle : implantation sans lieu Azgaar compatible.");
      count[role]++;
    }
    if(count.capital>3||count.city>8||count.village>12)throw new Error("SceneBundle : plafond 3 capitales / 8 villes / 12 villages dépassé.");
  }
  const masks = new Set<number>([0]);
  const regions = new Set<string>(["0"]);
  const catalogIds = new Set<string>();
  for (const region of manifest.regionCatalog) {
    if (
      catalogIds.has(region.sourceId) ||
      (region.maskIndex !== 0 && masks.has(region.maskIndex))
    )
      throw new Error("SceneBundle : catalogue de régions en doublon.");
    if (region.maskIndex > 0xffffff)
      throw new Error("SceneBundle : index de région au-delà de 24 bits.");
    if (region.maskIndex === 0 && region.sourceId !== "0")
      throw new Error("SceneBundle : index zéro réservé aux zones neutres.");
    if (region.sourceKind !== manifest.regionLayer)
      throw new Error("SceneBundle : catégorie de région incohérente.");
    catalogIds.add(region.sourceId);
    regions.add(region.sourceId);
    masks.add(region.maskIndex);
  }
  for (const mask of terrain.regionMask)
    if (!masks.has(mask))
      throw new Error("SceneBundle : masque référençant une région inconnue.");
  for (const polygon of scene.regions)
    if (!regions.has(polygon.sourceId))
      throw new Error(
        "SceneBundle : polygone référençant une région inconnue.",
      );
  for (const asset of manifest.assets)
    if (asset.data !== undefined)
      throw new Error(
        "SceneBundle : les assets doivent être séparés du manifest.",
      );
}

function checkedScene(raw: unknown, files: AssetFiles): SceneBundle {
  const result = sceneSchema.safeParse(raw);
  if (!result.success)
    throw new Error(
      `SceneBundle incompatible : ${result.error.issues
        .slice(0, 3)
        .map((i) => `${i.path.join(".")} ${i.message}`)
        .join(" ; ")}`,
    );
  validateScene(result.data, files);
  return result.data;
}

export function exportSceneBundle(
  scene: SceneBundle,
  files: AssetFiles,
): Uint8Array {
  // Editable asset payloads are never part of the display-only manifest.
  const usedAssets = new Set(scene.props.map((p) => p.assetId));
  const manifest = {
    ...scene.manifest,
    assets: scene.manifest.assets
      .filter((a) => usedAssets.has(a.id))
      .map(({ data: _data, ...asset }) => asset),
  };
  const clean = checkedScene({ ...scene, manifest }, files);
  const entries: Zippable = {};
  const addJson = (path: string, value: unknown) => {
    entries[path] = strToU8(JSON.stringify(value));
  };
  addJson("manifest.json", clean.manifest);
  addJson(manifest.paths.terrain, clean.terrain);
  addJson(manifest.paths.props, clean.props);
  addJson(manifest.paths.regions, clean.regions);
  addJson(manifest.paths.locations, clean.locations);
  addJson(manifest.paths.lines, clean.lines);
  const rgba = new Uint8Array(clean.terrain.nx * clean.terrain.nz * 4);
  clean.terrain.regionMask.forEach((value, index) => {
    rgba[index * 4] = value & 255;
    rgba[index * 4 + 1] = (value >>> 8) & 255;
    rgba[index * 4 + 2] = (value >>> 16) & 255;
    rgba[index * 4 + 3] = 255;
  });
  entries[manifest.paths.regionMask] = encode({
    width: clean.terrain.nx,
    height: clean.terrain.nz,
    data: rgba,
    channels: 4,
    depth: 8,
  });
  for (const asset of manifest.assets) entries[asset.path] = files[asset.path];
  addJson(
    "licenses/assets.json",
    manifest.assets.map(({ id, label, author, source, license, path }) => ({
      id,
      label,
      author,
      source,
      license,
      path,
    })),
  );
  entries["licenses/README.txt"] = strToU8(
    "Asset provenance and redistribution terms are recorded in assets.json. Each asset retains its original author and license. No Azgaar source JSON or editable strokes are included in this display-only SceneBundle.\n\n" +
      manifest.assets
        .map(
          (a) =>
            `${a.label}\nAuthor: ${a.author}\nSource: ${a.source}\nLicense: ${a.license}\n${a.licenseText ?? "License declaration supplied by asset provider."}\n`,
        )
        .join("\n"),
  );
  // ZIP timestamps use local DOS date fields; construct in local time for cross-timezone stability.
  return zipSync(entries, { level: 6, mtime: new Date(1980, 0, 1, 0, 0, 0) });
}

export function importSceneBundle(bytes: Uint8Array): {
  scene: SceneBundle;
  files: AssetFiles;
} {
  if (bytes.byteLength > MAX_ARCHIVE)
    throw new Error("SceneBundle : ZIP trop volumineux (100 Mo maximum).");
  let total = 0;
  let count = 0;
  const names = new Set<string>();
  let entries: AssetFiles;
  try {
    entries = unzipSync(bytes, {
      filter: (entry) => {
        if (++count > MAX_FILES)
          throw new Error("Trop de fichiers dans le ZIP.");
        if (!safePath.safeParse(entry.name).success)
          throw new Error("Chemin de fichier dangereux dans le ZIP.");
        if (names.has(entry.name))
          throw new Error("Fichier en doublon dans le ZIP.");
        names.add(entry.name);
        total += entry.originalSize;
        if (entry.originalSize > MAX_UNPACKED || total > MAX_UNPACKED)
          throw new Error("ZIP décompressé trop volumineux (250 Mo maximum).");
        return !entry.name.endsWith("/");
      },
    });
  } catch (error) {
    throw new Error(
      `SceneBundle : ZIP invalide. ${error instanceof Error ? error.message : ""}`,
    );
  }
  const json = (path: string): unknown => {
    if (!entries[path])
      throw new Error(`SceneBundle : fichier absent (${path}).`);
    try {
      return JSON.parse(strFromU8(entries[path]));
    } catch {
      throw new Error(`SceneBundle : JSON illisible (${path}).`);
    }
  };
  const parsed = manifestSchema.safeParse(json("manifest.json"));
  if (!parsed.success)
    throw new Error(
      `SceneBundle : manifest incompatible (${parsed.error.issues[0]?.path.join(".")}).`,
    );
  const manifest = parsed.data;
  const files: AssetFiles = {};
  for (const asset of manifest.assets)
    if (entries[asset.path]) files[asset.path] = entries[asset.path];
  const scene = checkedScene(
    {
      manifest,
      terrain: json(manifest.paths.terrain),
      props: json(manifest.paths.props),
      regions: json(manifest.paths.regions),
      locations: json(manifest.paths.locations),
      lines: json(manifest.paths.lines),
    },
    files,
  );
  if (!entries[manifest.paths.regionMask])
    throw new Error("SceneBundle : masque de régions absent.");
  const maskBytes = entries[manifest.paths.regionMask];
  if (maskBytes.byteLength < 33)
    throw new Error("SceneBundle : masque PNG illisible.");
  const header = new DataView(
    maskBytes.buffer,
    maskBytes.byteOffset,
    maskBytes.byteLength,
  );
  if (header.getUint32(0) !== 0x89504e47 || header.getUint32(4) !== 0x0d0a1a0a)
    throw new Error("SceneBundle : masque PNG illisible.");
  // Check dimensions before decoding, so a tiny hostile PNG cannot allocate a huge raster.
  if (
    header.getUint32(16) !== scene.terrain.nx ||
    header.getUint32(20) !== scene.terrain.nz
  )
    throw new Error("SceneBundle : dimensions du masque régional incorrectes.");
  let mask: ReturnType<typeof decode>;
  try {
    mask = decode(maskBytes);
  } catch {
    throw new Error("SceneBundle : masque PNG illisible.");
  }
  if (
    mask.width !== scene.terrain.nx ||
    mask.height !== scene.terrain.nz ||
    mask.depth !== 8 ||
    mask.channels !== 4
  )
    throw new Error(
      "SceneBundle : dimensions ou encodage du masque régional incorrects.",
    );
  for (let i = 0; i < scene.terrain.regionMask.length; i++) {
    const index =
      mask.data[i * 4] |
      (mask.data[i * 4 + 1] << 8) |
      (mask.data[i * 4 + 2] << 16);
    if (index !== scene.terrain.regionMask[i] || mask.data[i * 4 + 3] !== 255)
      throw new Error("SceneBundle : masque PNG et terrain incohérents.");
  }
  if (!entries["licenses/assets.json"])
    throw new Error("SceneBundle : provenance des assets absente.");
  return { scene, files };
}

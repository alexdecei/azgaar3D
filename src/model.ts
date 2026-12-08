import { z } from "zod";
export const number = z.number().finite();
export const uvSchema = z.object({
  u: number.min(0).max(1),
  v: number.min(0).max(1),
});
export type UV = z.infer<typeof uvSchema>;
export const vec3 = z.tuple([number, number, number]);
export const safePath = z
  .string()
  .regex(/^(?!\/)(?!.*(?:\.\.|:|\\))[a-zA-Z0-9_./-]+$/);
export const biomeKeySchema = z.enum(["ice", "taiga", "temperate", "tropical", "savanna", "desert", "canyon", "wetland", "crimson", "wasteland"]);
export type BiomeKey = z.infer<typeof biomeKeySchema>;
export const biomeZoneSchema = z.object({stateId:z.string(), label:z.string(), biome:biomeKeySchema, uv:uvSchema, summary:z.string().optional()});
export type BiomeZone = z.infer<typeof biomeZoneSchema>;
export const assetSchema = z.object({
  id: z.string().min(1),
  label: z.string(),
  path: safePath,
  license: z.string().min(1),
  licenseText: z.string().optional(),
  author: z.string(),
  source: z.string(),
  height: number.positive(),
  groundOffset: number.min(-10).max(10).optional(),
  category: z
    .enum(["conifer", "broadleaf", "bush", "grass", "rock", "custom"])
    .optional(),
  familyId: z.string().optional(),
  sourceFile: z.string().optional(),
  variant: z.string().optional(),
  pack: z
    .object({
      name: z.string(),
      version: z.string(),
      tier: z.enum(["FREE", "EXTRA", "SOURCE", "CUSTOM"]),
      date: z.string(),
    })
    .optional(),
  normalization: z
    .object({
      pivot: z.literal("bottom-center"),
      upAxis: z.literal("Y"),
      sourceHeight: number.positive(),
      sourcePivot: vec3,
      scale: number.positive(),
    })
    .optional(),
  purpose: z.literal("amazon-canopy").optional(),
  biomes: z.array(biomeKeySchema).optional(),
  role: z.enum(["nature", "capital", "city", "village"]).optional(),
  triangles: z.number().int().nonnegative().optional(),
  restrictions: z.string().optional(),
  foliage: z
    .object({
      saturation: number.min(0).max(1),
      brightness: number.min(0.1).max(2),
    })
    .optional(),
  materials: z
    .record(z.string(), z.string().regex(/^#[0-9a-f]{6}$/i))
    .optional(),
  saturation: number.min(0).max(1).optional(),
  data: z.string().optional(),
});
export type AssetEntry = z.infer<typeof assetSchema>;
export const surfaceSchema = z.object({
  version: z.literal(1),
  artStyle: z.literal("storybook-v1").optional(),
  contact: number.min(0).max(1).optional(),
  assetRoughness: number.min(.25).max(1).optional(),
  detail: number.min(0).max(1),
  scale: number.min(.25).max(3),
  bump: number.min(0).max(.5),
  smoothness: number.min(0).max(1),
  roughness: number.min(.4).max(1),
  waterDetail: number.min(0).max(1),
  waterScale: number.min(.25).max(3),
  waterRoughness: number.min(.12).max(1),
  waterColor: z.string().regex(/^#[0-9a-f]{6}$/i),
  exposure: number.min(.6).max(1.4),
  sunlight: number.min(.5).max(3.2),
  foliage: number.min(0).max(.5),
});
export type SurfaceSettings = z.infer<typeof surfaceSchema>;
export const DEFAULT_SURFACE: SurfaceSettings = {
  version: 1, detail: .5, scale: 1, bump: .08, smoothness: .96, roughness: .93,
  waterDetail: .4, waterScale: 1, waterRoughness: .32, waterColor: "#245e7d",
  exposure: .96, sunlight: 1.55, foliage: .25,
};
export const STORYBOOK_SURFACE: SurfaceSettings = {
  ...DEFAULT_SURFACE, artStyle: "storybook-v1", contact: .8, assetRoughness: .72,
  detail: .73, scale: 1.05, bump: .11, smoothness: .12, roughness: .71,
  waterDetail: .64, waterScale: 1.55, waterRoughness: .30, waterColor: "#19789f",
  exposure: 1.04, sunlight: 2.35, foliage: .38,
};
export const parametersSchema = z.object({
  seed: z.number().int(),
  resolution: z.number().int().min(48).max(512),
  verticalScale: number.min(4).max(50),
  treeDensity: number.min(0).max(1),
  treeScale: number.min(0.2).max(2),
  regionLayer: z.enum(["state", "province"]),
  preset: z.enum(["pastoral-v1", "diorama-v2"]),
  landscapeStyle: z.literal("western-continent-v1").optional(),
  settlementFocus: z.literal("west").optional(),
  biomeStyle: z.literal("state-zones-v1").optional(),
  biomeOverrides: z.record(z.string(), biomeKeySchema).optional(),
  forestStyle: z.enum(["continuous", "compact"]).optional(),
  materialStyle: z.literal("olive-climate").optional(),
  waterStyle: z.enum(["matte", "satin"]).optional(),
  settlementStyle: z.enum(["cartographic", "none", "medieval"]).optional(),
  surface: surfaceSchema.optional(),
});
export type GenerationParameters = z.infer<typeof parametersSchema>;
export const DEFAULT_PARAMETERS: GenerationParameters = {
  seed: 509389235,
  resolution: 320,
  verticalScale: 8,
  treeDensity: 0.58,
  treeScale: .25,
  regionLayer: "state",
  preset: "diorama-v2",
  landscapeStyle: "western-continent-v1",
  settlementFocus: "west",
  biomeStyle: "state-zones-v1",
  forestStyle: "compact",
  materialStyle: "olive-climate",
  waterStyle: "satin",
  settlementStyle: "medieval",
  surface: STORYBOOK_SURFACE,
};
export const strokeSchema = z.object({
  id: z.string(),
  tool: z.enum(["ground", "vegetation", "height"]),
  action: z.enum(["paint", "erase", "raise", "lower", "smooth", "flatten"]),
  points: z.array(uvSchema).min(1).max(10000),
  radiusUV: number.min(0.001).max(0.3),
  hardness: number.min(0).max(1),
  strength: number.min(0).max(1),
  color: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i)
    .optional(),
  family: z.string().optional(),
  density: number.min(0).max(1).optional(),
  targetHeight: number.min(0).max(50).optional(),
  seed: z.number().int(),
});
export type PaintStroke = z.infer<typeof strokeSchema>;
export const projectSchema = z
  .object({
    format: z.literal("azgaar-diorama-project"),
    version: z.literal(1),
    source: z.object({
      type: z.literal("azgaar-full-json"),
      sha256: z.string().regex(/^[a-f0-9]{64}$/),
      json: z.string(),
      name: z.string(),
    }),
    parameters: parametersSchema,
    assets: z.array(assetSchema),
    strokes: z.array(strokeSchema),
    historyCursor: z.number().int().nonnegative(),
  })
  .refine((p) => p.historyCursor <= p.strokes.length, "Historique invalide");
export type DioramaProject = z.infer<typeof projectSchema>;
export const terrainSchema = z
  .object({
    nx: z.number().int().min(2).max(513),
    nz: z.number().int().min(2).max(513),
    width: number.positive(),
    depth: number.positive(),
    heights: z.array(number),
    colors: z.array(number.min(0).max(1)),
    oceanColors: z.array(number.min(0).max(1)).optional(),
    land: z.array(z.number().int().min(0).max(1)),
    visualBiomes: z.array(z.number().int().min(0).max(10)).optional(),
    denseForest: z.array(z.number().int().min(0).max(1)).optional(),
    biomes: z.array(z.number().int().nonnegative()),
    regionMask: z.array(z.number().int().nonnegative()),
    waterPatches: z
      .array(z.object({ sourceId: z.string(), points: z.array(vec3).min(3) }))
      .optional(),
  })
  .superRefine((t, ctx) => {
    const n = t.nx * t.nz;
    for(const key of ["visualBiomes","denseForest"] as const) if(t[key] && t[key].length !== n) ctx.addIssue({code:"custom",message:key+": longueur attendue "+n});
    if (t.oceanColors && t.oceanColors.length !== n * 3)
      ctx.addIssue({ code: "custom", message: "oceanColors: longueur attendue " + n * 3 });
    for (const [key, length] of [
      ["heights", n],
      ["colors", n * 3],
      ["land", n],
      ["biomes", n],
      ["regionMask", n],
    ] as const)
      if (t[key].length !== length)
        ctx.addIssue({
          code: "custom",
          message: `${key}: longueur attendue ${length}`,
        });
  });
export type TerrainData = z.infer<typeof terrainSchema>;
export const regionSchema = z.object({
  sourceId: z.string(),
  label: z.string(),
  maskIndex: z.number().int().nonnegative(),
  sourceKind: z.enum(["state", "province"]),
});
export type Region = z.infer<typeof regionSchema>;
export const polygonSchema = z.object({
  cellId: z.number().int().nonnegative(),
  sourceId: z.string(),
  stateId: z.string(),
  provinceId: z.string(),
  points: z.array(z.tuple([number, number])).min(3),
});
export type RegionPolygon = z.infer<typeof polygonSchema>;
export const propSchema = z.object({
  locationId: z.string().optional(),
  id: z.string(),
  assetId: z.string(),
  position: vec3,
  rotation: number,
  scale: number.positive(),
});
export type Prop = z.infer<typeof propSchema>;
export const locationSchema = z.object({
  sourceId: z.string(),
  sourceKind: z.enum(["burg", "marker"]),
  label: z.string(),
  position: vec3,
  capital: z.boolean(),
});
export type Location = z.infer<typeof locationSchema>;
export const lineSchema = z.object({
  sourceId: z.string(),
  points: z.array(vec3),
  width: number.positive(),
  kind: z.enum(["river", "road"]),
});
export type SceneLine = z.infer<typeof lineSchema>;
export const manifestSchema = z.object({
  format: z.literal("azgaar-scene-bundle"),
  formatVersion: z.literal(1),
  generator: z.object({
    name: z.literal("atlas-diorama"),
    version: z.literal("0.1.0"),
  }),
  name: z.string(),
  source: z.object({
    kind: z.literal("azgaar"),
    sha256: z.string().regex(/^[a-f0-9]{64}$/),
    originalVersion: z.string(),
  }),
  bounds: z.object({
    width: number.positive(),
    height: number.positive(),
    verticalScale: number.positive(),
    sourceWidth: number.positive(),
    sourceHeight: number.positive(),
  }),
  coordinateTransform: z.object({
    origin: z.literal("top-left"),
    axes: z.literal("azgaar-xy-to-three-xz"),
    invertY: z.literal(false),
  }),
  distance: z.object({unit:z.string(),unitsPerPixel:number.positive()}).optional(),
  regionLayer: z.enum(["state", "province"]),
  regionCatalog: z.array(regionSchema),
  assets: z.array(assetSchema),
  paths: z.object({
    terrain: safePath,
    props: safePath,
    regions: safePath,
    locations: safePath,
    lines: safePath,
    regionMask: safePath,
  }),
  cameraDefaults: z.object({ position: vec3, target: vec3 }),
  cameraFocus: z.object({ position:vec3,target:vec3,label:z.string() }).optional(),
  generationSeed: z.number().int(),
  style: z
    .object({
      preset: z.enum(["pastoral-v1", "diorama-v2"]),
      treeScale: number.min(0.2).max(2),
      flatShading: z.boolean().optional(),
      landscapeStyle: z.literal("western-continent-v1").optional(),
      settlementFocus: z.literal("west").optional(),
      landscapeReports: z.array(z.object({kind:z.enum(["amazon","ice-retreat"]),stateId:z.string(),eligibleSamples:z.number().int().nonnegative(),affectedSamples:z.number().int().nonnegative(),protectedSamples:z.number().int().nonnegative(),coverage:number.min(0).max(1),cutoffU:number.optional(),mountainHeight:number.optional(),mountainSlope:number.optional()})).optional(),
      biomeStyle: z.literal("state-zones-v1").optional(),
      biomeZones: z.array(biomeZoneSchema).optional(),
      forestStyle: z.enum(["continuous", "compact"]).optional(),
      treeSpacing: number.min(.1).max(10).optional(),
      materialStyle: z.literal("olive-climate").optional(),
      water: z.object({
        roughness: number.min(.1).max(1),
        lakeColor: z.string().regex(/^#[0-9a-f]{6}$/i),
        riverColor: z.string().regex(/^#[0-9a-f]{6}$/i),
      }).optional(),
      settlementStyle: z.enum(["cartographic", "none", "medieval"]).optional(),
      surface: surfaceSchema.optional(),
    })
    .optional(),
});
export type SceneManifest = z.infer<typeof manifestSchema>;
export const sceneSchema = z.object({
  manifest: manifestSchema,
  terrain: terrainSchema,
  props: z.array(propSchema),
  regions: z.array(polygonSchema),
  locations: z.array(locationSchema),
  lines: z.array(lineSchema),
});
export type SceneBundle = z.infer<typeof sceneSchema>;
export type AssetFiles = Record<string, Uint8Array>;
export const GROUND_PALETTE = [
  { id: "meadow", label: "Prairie", color: "#91aa67" },
  { id: "sage", label: "Sauge", color: "#759477" },
  { id: "ochre", label: "Terre ocre", color: "#c0a16c" },
  { id: "rock", label: "Roche", color: "#93938a" },
  { id: "snow", label: "Neige", color: "#e5e6dd" },
  { id: "earth", label: "Sous-bois", color: "#6c7956" },
];

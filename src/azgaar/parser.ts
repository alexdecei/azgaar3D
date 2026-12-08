import { z } from "zod";
export type Point = [number, number];
const point = z.tuple([z.number().finite(), z.number().finite()]);
const cell = z.object({
  i: z.number().int().nonnegative(),
  p: point,
  g: z.number().int().nonnegative(),
  h: z.number().finite().min(0).max(100),
  v: z.array(z.number().int().nonnegative()).min(3),
  c: z.array(z.number().int()).default([]),
  biome: z.number().int().nonnegative(),
  state: z.number().int().nonnegative().default(0),
  province: z.number().int().nonnegative().default(0),
  f: z.number().int().default(0),
});
const gridCell = z.object({
  i: z.number().int().nonnegative(),
  h: z.number().finite().min(0).max(100),
  temp: z.number().finite().optional().catch(undefined),
});
const named = z
  .object({
    i: z.number().int().nonnegative(),
    name: z.string().default(""),
    fullName: z.string().optional(),
    removed: z.boolean().optional(),
  })
  .passthrough();
const nonzero = <T>(a: (T | number)[]) =>
  a.filter((v): v is T => typeof v === "object" && v !== null);
const rawSchema = z.object({
  settings: z.object({distanceUnit:z.string().min(1).max(24).optional().catch(undefined),distanceScale:z.number().finite().positive().optional().catch(undefined)}).optional().catch(undefined),
  info: z.object({
    version: z.string(),
    mapName: z.string().default("Monde sans nom"),
    width: z.number().positive().max(100000),
    height: z.number().positive().max(100000),
    seed: z.union([z.string(), z.number()]).optional(),
  }),
  grid: z.object({
    cells: z.array(gridCell).min(3),
    points: z.array(point).min(3),
  }),
  pack: z.object({
    cells: z.array(cell).min(3),
    vertices: z.array(z.object({ p: point })),
    states: z.array(z.union([named, z.number()])),
    provinces: z.array(z.union([named, z.number()])).default([]),
    burgs: z.array(z.unknown()).default([]),
    markers: z.array(z.unknown()).default([]),
    rivers: z.array(z.unknown()).default([]),
    routes: z.array(z.unknown()).default([]),
  }),
});
export type MapCell = z.infer<typeof cell> & {
  polygon: Point[];
  gridHeight: number;
  gridTemperature?: number;
};
export interface NormalizedMap {
  distance?: {unit:string;unitsPerPixel:number};
  name: string;
  version: string;
  width: number;
  height: number;
  cells: MapCell[];
  gridPoints: Point[];
  gridHeights: number[];
  states: { i: number; name: string }[];
  provinces: { i: number; name: string }[];
  pois: {
    id: string;
    kind: "burg" | "marker";
    name: string;
    x: number;
    y: number;
    capital: boolean;
    population?: number;
  }[];
  lines: {
    id: string;
    kind: "river" | "road";
    width: number;
    points: Point[];
  }[];
  waterFeatures?: Record<number, { height: number; type: string }>;
  warnings: string[];
}

// Some Azgaar versions use structure-of-arrays; normalize those before validation.
function records(value: unknown): unknown {
  if (Array.isArray(value)) return value;
  if (!value || typeof value !== "object") return value;
  const cols = value as Record<string, unknown[]>;
  const ids = cols.i;
  if (!Array.isArray(ids)) return value;
  return ids.map((_, i) =>
    Object.fromEntries(
      Object.entries(cols)
        .filter(([, v]) => Array.isArray(v))
        .map(([k, v]) => [k, v[i]]),
    ),
  );
}
export function parseAzgaar(text: string): NormalizedMap {
  let input: Record<string, unknown>;
  try {
    input = JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Error(
      "JSON illisible. Choisissez Export → JSON → Full dans Azgaar.",
    );
  }
  if (!input || typeof input !== "object" || !input.pack || !input.grid)
    throw new Error(
      "Export Azgaar Full requis : données pack et grid absentes. Un fichier .map ne convient pas.",
    );
  const p = input.pack as Record<string, unknown>,
    g = input.grid as Record<string, unknown>;
  const result = rawSchema.safeParse({
    ...input,
    pack: { ...p, cells: records(p.cells), vertices: records(p.vertices) },
    grid: { ...g, cells: records(g.cells) },
  });
  if (!result.success) {
    const e = result.error.issues[0];
    throw new Error(
      `Export Full incompatible : ${e.path.join(".")} — ${e.message}`,
    );
  }
  const raw = result.data;
  if (raw.grid.cells.length !== raw.grid.points.length)
    throw new Error("Grid : nombre de points différent du nombre de cellules.");
  const gridById = new Map(
    raw.grid.cells.map((c, i) => [c.i, { h: c.h, temp: c.temp, p: raw.grid.points[i] }]),
  );
  const warnings: string[] = [];
  const cells = raw.pack.cells.map((c) => {
    const grid = gridById.get(c.g);
    if (!grid)
      throw new Error(`Cellule pack ${c.i} : index grid ${c.g} introuvable.`);
    const polygon = c.v.map((v) => {
      const pt = raw.pack.vertices[v]?.p;
      if (!pt)
        throw new Error(`Cellule pack ${c.i} : sommet ${v} introuvable.`);
      return pt;
    });
    return { ...c, polygon, gridHeight: grid.h, ...(grid.temp !== undefined ? { gridTemperature: grid.temp } : {}) };
  });
  if (new Set(cells.map((c) => c.i)).size !== cells.length)
    throw new Error("IDs pack dupliqués.");
  const byId = new Map(cells.map((c) => [c.i, c]));
  const poiSchema = z.object({
    i: z.number().int().nonnegative(),
    name: z.string().optional(),
    x: z.number().finite(),
    y: z.number().finite(),
    capital: z.union([z.number(), z.boolean()]).optional(),
    population: z.number().finite().nonnegative().optional().catch(undefined),
    removed: z.boolean().optional(),
  });
  const pois: NormalizedMap["pois"] = [];
  for (const [kind, items] of [
    ["burg", raw.pack.burgs],
    ["marker", raw.pack.markers],
  ] as const) {
    for (const item of items) {
      if (typeof item === "number") continue;
      const r = poiSchema.safeParse(item);
      if (!r.success) {
        warnings.push(`Un ${kind} sans coordonnées a été ignoré.`);
        continue;
      }
      if (r.data.removed) continue;
      pois.push({
        id: String(r.data.i),
        kind,
        name: r.data.name || `${kind} ${r.data.i}`,
        x: r.data.x,
        y: r.data.y,
        capital: !!r.data.capital,
        ...(r.data.population !== undefined ? { population: r.data.population } : {}),
      });
    }
  }
  const lines: NormalizedMap["lines"] = [];
  const riverSchema = z.object({
    i: z.number().int(),
    cells: z.array(z.number().int()).optional(),
    points: z.array(z.array(z.number())).optional(),
    width: z.number().optional(),
  });
  for (const item of raw.pack.rivers) {
    const r = riverSchema.safeParse(item);
    if (!r.success) {
      warnings.push("Une rivière incompatible a été ignorée.");
      continue;
    }
    const d = r.data;
    const pts: Point[] =
      d.points?.filter((p) => p.length >= 2).map((p) => [p[0], p[1]]) ??
      (d.cells ?? []).flatMap((id) => (byId.has(id) ? [byId.get(id)!.p] : []));
    if (pts.length >= 2)
      lines.push({
        id: String(d.i),
        kind: "river",
        width: Math.max(0.035, Math.min(0.16, (d.width ?? 0.1) * 0.55)),
        points: pts,
      });
  }
  const routeSchema = z.object({
    i: z.number().int(),
    group: z.string().optional(),
    points: z.array(z.array(z.number())),
  });
  for (const item of raw.pack.routes) {
    const r = routeSchema.safeParse(item);
    if (!r.success || r.data.group !== "roads") continue;
    lines.push({
      id: String(r.data.i),
      kind: "road",
      width: 0.028,
      points: r.data.points
        .filter((p) => p.length >= 2)
        .map((p) => [p[0], p[1]] as Point),
    });
  }
  const featureSchema = z.object({
    i: z.number().int(),
    type: z.string(),
    height: z.number().finite(),
  });
  const waterFeatures: Record<number, { height: number; type: string }> = {};
  if (Array.isArray(p.features))
    for (const item of p.features) {
      const f = featureSchema.safeParse(item);
      if (f.success && f.data.type === "lake")
        waterFeatures[f.data.i] = { height: f.data.height, type: "lake" };
    }
  return {
    name: raw.info.mapName,
    version: raw.info.version,
    width: raw.info.width,
    height: raw.info.height,
    cells,
    gridPoints: raw.grid.points,
    gridHeights: raw.grid.cells.map((c) => c.h),
    states: nonzero(raw.pack.states)
      .filter((s) => !s.removed)
      .map((s) => ({ i: s.i, name: s.fullName || s.name })),
    provinces: nonzero(raw.pack.provinces)
      .filter((s) => !s.removed)
      .map((s) => ({ i: s.i, name: s.fullName || s.name })),
    ...(raw.settings?.distanceUnit && raw.settings.distanceScale ? {distance:{unit:raw.settings.distanceUnit,unitsPerPixel:raw.settings.distanceScale}} : {}),
    pois,
    lines,
    waterFeatures,
    warnings,
  };
}

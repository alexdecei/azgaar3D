import { readFile, readdir, mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { Delaunay } from "d3-delaunay";
import { parseAzgaar } from "../../src/azgaar/parser";
import { importSceneBundle } from "../../src/export/bundle";

// Source inspection/preparation only; no generation default or material changes.
const dir = "art-comparisons/G3";
await mkdir(dir, { recursive: true });
const filename = (await readdir("reference")).find(f => f.endsWith(".json"))!,
  text = await readFile("reference/" + filename, "utf8"), raw = JSON.parse(text),
  sha = createHash("sha256").update(text).digest("hex"), map = parseAzgaar(text),
  grid = new Map<number, number>((raw.grid.cells as { i: number; temp?: number }[])
    .filter(c => typeof c.temp === "number" && Number.isFinite(c.temp)).map(c => [c.i, c.temp!])),
  { scene } = importSceneBundle(new Uint8Array(await readFile("art-comparisons/G1/a-lowered/scene.zip"))), t = scene.terrain;
if (scene.manifest.source.sha256 !== sha) throw new Error("Climate/source provenance mismatch");
const delaunay = Delaunay.from(map.cells, c => c.p[0], c => c.p[1]),
  temperatures: (number | null)[] = [], coverage: number[] = [], sourceAltitudes: number[] = [];
let last = 0, known = 0, missing = 0;
for (let z = 0; z < t.nz; z++) for (let x = 0; x < t.nx; x++) {
  const i = z * t.nx + x, px = x / (t.nx - 1) * map.width, py = z / (t.nz - 1) * map.height;
  last = delaunay.find(px, py, last);
  let sum = 0, weight = 0, altitudeSum = 0, altitudeWeight = 0;
  for (const c of [map.cells[last], ...Array.from(delaunay.neighbors(last)).map(j => map.cells[j])]) {
    if ((c.h >= 20) !== !!t.land[i]) continue;
    const w = 1 / Math.max(1, (c.p[0] - px) ** 2 + (c.p[1] - py) ** 2);
    altitudeSum += c.h * w; altitudeWeight += w;
    const temp = grid.get(c.g);
    if (temp === undefined) continue;
    sum += temp * w; weight += w;
  }
  const temp = weight ? sum / weight : null;
  temperatures.push(temp);
  sourceAltitudes.push(altitudeWeight ? altitudeSum / altitudeWeight : map.cells[last].h);
  // Candidate, common to future A/B. It is not approved nor applied to the app.
  coverage.push(t.land[i] && temp !== null ? Math.max(0, Math.min(1, (2 - temp) / 8)) : 0);
  if (t.land[i]) { if (temp === null) missing++; else known++; }
}
if (temperatures.some(v => v !== null && !Number.isFinite(v))) throw new Error("Non-finite climate");
const report = {
  filename, sha, gridSamples: grid.size, packCells: map.cells.length,
  mapping: "pack.cells[].g → grid.cells[].i → temp ; h pack conservée pour terre/eau",
  gridRange: [...grid.values()].reduce(([lo, hi], v) => [Math.min(lo, v), Math.max(hi, v)], [Infinity, -Infinity]),
  landSamples: { known, missing },
  northernLandCold: t.land.filter((land, i) => land && Math.floor(i / t.nx) / (t.nz - 1) < .15 && (temperatures[i] ?? Infinity) < 0).length,
  candidateSnow: "coverage clamp((2-temp)/8,0,1), à comparer ; neige d’altitude à combiner, aucun seuil validé",
  status: "Préparation G3 seulement ; aucune mutation source/terrain ou intégration artistique",
};
await writeFile(`${dir}/climate-grid.json`, JSON.stringify({ nx: t.nx, nz: t.nz, temperatures, sourceAltitudes, candidateSnowCoverage: coverage }));
await writeFile(`${dir}/climate-report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));

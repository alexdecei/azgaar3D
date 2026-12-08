import { Delaunay } from "d3-delaunay";
import type { NormalizedMap } from "../azgaar/parser";
import type { TerrainData } from "../model";
import type { Climate } from "./materials";

/** Mirrors the reviewed G3 interpolation. No latitude band or extra lapse rate. */
export function sampleClimate(map: NormalizedMap, t: TerrainData): Climate {
  const delaunay = Delaunay.from(map.cells, c => c.p[0], c => c.p[1]),
    temperatures: (number | null)[] = [], sourceAltitudes: number[] = [], candidateSnowCoverage: number[] = [];
  let last = 0;
  for (let z = 0; z < t.nz; z++) for (let x = 0; x < t.nx; x++) {
    const i = z * t.nx + x, px = x / (t.nx - 1) * map.width, py = z / (t.nz - 1) * map.height;
    last = delaunay.find(px, py, last);
    let sum = 0, weight = 0, altitudeSum = 0, altitudeWeight = 0;
    for (const c of [map.cells[last], ...Array.from(delaunay.neighbors(last)).map(j => map.cells[j])]) {
      if ((c.h >= 20) !== !!t.land[i]) continue;
      const w = 1 / Math.max(1, (c.p[0] - px) ** 2 + (c.p[1] - py) ** 2);
      altitudeSum += c.h * w; altitudeWeight += w;
      if (c.gridTemperature === undefined) continue;
      sum += c.gridTemperature * w; weight += w;
    }
    const temp = weight ? sum / weight : null;
    temperatures.push(temp);
    sourceAltitudes.push(altitudeWeight ? altitudeSum / altitudeWeight : map.cells[last].h);
    // Missing climate falls back to the explicit snow biome, not an invented latitude.
    candidateSnowCoverage.push(t.land[i]
      ? temp !== null ? Math.max(0, Math.min(1, (2 - temp) / 8)) : +(t.biomes[i] === 11)
      : 0);
  }
  return { nx: t.nx, nz: t.nz, temperatures, sourceAltitudes, candidateSnowCoverage };
}

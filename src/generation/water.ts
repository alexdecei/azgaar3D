import { Color } from "three";
import type { SceneBundle } from "../model";

/** G4 candidates; selected only by an explicit generation parameter or review script. */
export function bakeWater(scene: SceneBundle, mode: "matte" | "satin"): void {
  const satin = mode === "satin", t = scene.terrain, colors: number[] = [],
    deep = new Color(satin ? "#204c68" : "#326e83"),
    shallow = new Color(satin ? "#4e92ad" : "#68a5ac"),
    variation = satin ? .085 : .045;
  for (let z = 0; z < t.nz; z++) for (let x = 0; x < t.nx; x++) {
    const i = z * t.nx + x,
      depth = Math.max(0, Math.min(1, (-t.heights[i] - .35) / .45)),
      facets = Math.sin(x * .71 + z * .39) * Math.cos(z * .91 - x * .23),
      broad = Math.sin(x * .067 + z * .091),
      c = shallow.clone().lerp(deep, depth * .85 + .05).multiplyScalar(1 + (facets * .65 + broad * .35) * variation);
    c.toArray(colors, i * 3);
  }
  t.oceanColors = colors;
  scene.manifest.style = {
    ...scene.manifest.style!,
    water: { roughness: satin ? .38 : .96, lakeColor: satin ? "#367c99" : "#619ba6", riverColor: satin ? "#62a9c5" : "#72acb9" },
  };
}

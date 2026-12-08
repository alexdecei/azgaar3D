import { createContext, useEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { DataTexture, RGBAFormat, UnsignedByteType, LinearFilter, ClampToEdgeWrapping } from "three";
import type { ReactNode } from "react";
import type { SceneBundle } from "../model";
import { coastEdges } from "./coastalGeometry";

export const ArtMapContext = createContext<DataTexture | null>(null);
/** R: canopy/contact shade; G: distance to exact source shore; B: reserved. */
export function createArtMap(scene: SceneBundle): DataTexture {
  const t = scene.terrain, nx = 1024, nz = Math.max(64, Math.round(nx * t.depth / t.width)), n = nx * nz,
    shade = new Float32Array(n), shore = new Float32Array(n).fill(1), pixels = new Uint8Array(n * 4),
    sx = (nx - 1) / t.width, sz = (nz - 1) / t.depth;
  const dab = (x: number, z: number, radius: number, opacity: number) => {
    const cx = (x / t.width + .5) * (nx - 1), cz = (z / t.depth + .5) * (nz - 1), r = Math.max(1, radius * sx);
    for (let py = Math.max(0, Math.floor(cz - r * 2)); py <= Math.min(nz - 1, cz + r * 2); py++)
      for (let px = Math.max(0, Math.floor(cx - r * 2)); px <= Math.min(nx - 1, cx + r * 2); px++) {
        const d = ((px - cx) / sx) ** 2 + ((py - cz) / sz) ** 2;
        shade[py * nx + px] += Math.exp(-d / (radius * radius)) * opacity;
      }
  };
  const assets = new Map(scene.manifest.assets.map(a => [a.id, a]));
  for (const p of scene.props) {
    const asset = assets.get(p.assetId);
    if (asset?.category === "conifer" || asset?.category === "broadleaf") dab(p.position[0], p.position[2], asset.height * p.scale * .65, .24);
  }
  for (const p of scene.locations) if (p.sourceKind === "burg") dab(p.position[0], p.position[2], p.capital ? .3 : .12, .13);
  for (const [a, b] of coastEdges(scene.regions)) {
    const ax = a[0] * (nx - 1), az = a[1] * (nz - 1), bx = b[0] * (nx - 1), bz = b[1] * (nz - 1),
      steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) * 1.3)), radius = 5;
    for (let j = 0; j <= steps; j++) {
      const x = ax + (bx - ax) * j / steps, z = az + (bz - az) * j / steps;
      for (let py = Math.max(0, Math.floor(z - radius)); py <= Math.min(nz - 1, z + radius); py++)
        for (let px = Math.max(0, Math.floor(x - radius)); px <= Math.min(nx - 1, x + radius); px++) {
          const d = Math.hypot((px - x) / sx, (py - z) / sz) / .45, i = py * nx + px;
          shore[i] = Math.min(shore[i], d);
        }
    }
  }
  for (let i = 0; i < n; i++) pixels.set([Math.round(Math.min(.7, shade[i]) * 255), Math.round(Math.min(1, shore[i]) * 255), 0, 255], i * 4);
  const texture = new DataTexture(pixels, nx, nz, RGBAFormat, UnsignedByteType);
  texture.minFilter = texture.magFilter = LinearFilter; texture.wrapS = texture.wrapT = ClampToEdgeWrapping; texture.needsUpdate = true;
  return texture;
}
export function ArtMaps({ scene, revision, children }: { scene: SceneBundle; revision: number; children: ReactNode }) {
  const enabled = !!scene.manifest.style?.surface?.artStyle, invalidate = useThree(s => s.invalidate);
  const map = useMemo(() => enabled ? createArtMap(scene) : null, [enabled, scene.props, scene.regions, scene.locations]);
  useEffect(() => { invalidate(); return () => map?.dispose(); }, [map, invalidate]);
  return <ArtMapContext.Provider value={map}>{children}</ArtMapContext.Provider>;
}

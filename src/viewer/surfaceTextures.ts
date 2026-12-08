import { DataTexture, RGBAFormat, UnsignedByteType, RepeatWrapping, LinearFilter, LinearMipmapLinearFilter, ClampToEdgeWrapping } from "three";
import type { TerrainData } from "../model";

/** Periodic, packed grass/stone/snow grain. Offline, deterministic; no external asset. */
export function grainPixels(size = 128): Uint8Array {
  const pixels = new Uint8Array(size * size * 4);
  const hash = (x: number, y: number) => {
    let h = Math.imul(x ^ 71419, 374761393) ^ Math.imul(y, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const noise = (x: number, y: number, cellsX: number, cellsY: number) => {
    const px = x / size * cellsX, py = y / size * cellsY, ix = Math.floor(px), iy = Math.floor(py),
      sx = px - ix, sy = py - iy, u = sx * sx * (3 - 2 * sx), v = sy * sy * (3 - 2 * sy),
      a = hash(ix % cellsX, iy % cellsY), b = hash((ix + 1) % cellsX, iy % cellsY),
      c = hash(ix % cellsX, (iy + 1) % cellsY), d = hash((ix + 1) % cellsX, (iy + 1) % cellsY);
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
  };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const coarse = noise(x, y, 7, 7) - .5, fine = noise(x, y, 31, 43) - .5, grain = hash(x, y) - .5,
      grass = .5 + coarse * .28 + fine * .24 + grain * .22,
      rock = .48 + (noise(x, y, 13, 13) - .5) * .55 + grain * .30,
      snow = .5 + fine * .10 + grain * .13,
      i = (y * size + x) * 4;
    pixels.set([Math.round(grass * 255), Math.round(rock * 255), Math.round(snow * 255), 255], i);
  }
  return pixels;
}
export function grainTexture(): DataTexture {
  const texture = new DataTexture(grainPixels(), 128, 128, RGBAFormat, UnsignedByteType);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter; texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true; texture.anisotropy = 4; texture.needsUpdate = true;
  return texture;
}
export function fieldTexture(t: TerrainData): DataTexture {
  const texture = new DataTexture(new Uint8Array(t.nx * t.nz * 4), t.nx, t.nz, RGBAFormat, UnsignedByteType);
  texture.wrapS = texture.wrapT = ClampToEdgeWrapping;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.generateMipmaps = false;
  return texture;
}
export function fillField(texture: DataTexture, t: TerrainData, water: boolean, selectedMask?: number): void {
  const pixels = texture.image.data as Uint8Array;
  for (let i = 0; i < t.nx * t.nz; i++) {
    for (let c = 0; c < 3; c++) pixels[i * 4 + c] = Math.round(Math.max(0, Math.min(1,
      water ? (-t.heights[i] - .3) / .6 : t.colors[i * 3 + c] * (selectedMask !== undefined && t.regionMask[i] === selectedMask ? 1.15 : 1))) * 255);
    pixels[i * 4 + 3] = 255;
  }
  if (water) {
    // Separable blur removes the grid of the coarse depth field; geography is untouched.
    let field = new Float32Array(t.nx * t.nz);
    for (let i = 0; i < field.length; i++) field[i] = pixels[i * 4];
    for (let pass = 0; pass < 4; pass++) {
      const next = new Float32Array(field.length), horizontal = pass % 2 === 0;
      for (let y = 0; y < t.nz; y++) for (let x = 0; x < t.nx; x++) {
        let sum = 0;
        for (let k = -3; k <= 3; k++) {
          const px = horizontal ? Math.max(0, Math.min(t.nx - 1, x + k)) : x,
            py = horizontal ? y : Math.max(0, Math.min(t.nz - 1, y + k));
          sum += field[py * t.nx + px];
        }
        next[y * t.nx + x] = sum / 7;
      }
      field = next;
    }
    for (let i = 0; i < field.length; i++) pixels[i * 4] = pixels[i * 4 + 1] = pixels[i * 4 + 2] = Math.round(field[i]);
  }
  texture.needsUpdate = true;
}

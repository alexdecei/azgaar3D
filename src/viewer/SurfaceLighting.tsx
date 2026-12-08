import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { DataTexture, RGBAFormat, UnsignedByteType, EquirectangularReflectionMapping, PMREMGenerator } from "three";
import type { SurfaceSettings } from "../model";

export function SurfaceLighting({ settings }: { settings: SurfaceSettings }) {
  const { gl, scene, invalidate } = useThree();
  useEffect(() => {
    const pixels = new Uint8Array(128 * 64 * 4), boost = settings.artStyle ? 1.4 : 1;
    for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++) {
      const sky = Math.max(0, 1 - y / 35), horizon = Math.exp(-(((y - 30) / 12) ** 2)),
        light = Math.exp(-(((x - 38) / 10) ** 2) - ((y - 18) / 6) ** 2), i = (y * 128 + x) * 4;
      pixels.set([Math.min(1, .13 + .35 * sky + .20 * horizon + .30 * boost * light) * 255,
        Math.min(1, .16 + .43 * sky + .18 * horizon + .27 * boost * light) * 255,
        Math.min(1, .12 + .55 * sky + .15 * horizon + .22 * boost * light) * 255, 255], i);
    }
    const map = new DataTexture(pixels, 128, 64, RGBAFormat, UnsignedByteType);
    map.mapping = EquirectangularReflectionMapping; map.needsUpdate = true;
    const generator = new PMREMGenerator(gl), target = generator.fromEquirectangular(map), previous = scene.environment;
    scene.environment = target.texture; scene.environmentIntensity = .45;
    generator.dispose(); map.dispose(); invalidate();
    return () => { scene.environment = previous; scene.environmentIntensity = 1; target.dispose(); gl.toneMappingExposure = 1.02; };
  }, [gl, scene, invalidate, settings.artStyle]);
  useEffect(() => {
    gl.toneMappingExposure = settings.exposure;
    scene.environmentIntensity = settings.artStyle ? .6 : .45;
    invalidate();
  }, [gl, scene, settings.exposure, settings.artStyle, invalidate]);
  return null;
}

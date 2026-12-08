import { useMemo, useEffect } from "react";
import {
  BufferGeometry,
  Float32BufferAttribute,
  LineBasicMaterial,
  LineLoop,
} from "three";
import { useThree } from "@react-three/fiber";
import type { TerrainData, UV } from "../model";
import { heightAt } from "../viewer/spatial";
export function BrushRing({
  terrain,
  point,
  radius,
  hardness,
  revision,
}: {
  terrain: TerrainData;
  point: UV | null;
  radius: number;
  hardness: number;
  revision: number;
}) {
  const invalidate = useThree((s) => s.invalidate);
  const lines = useMemo(() => {
    if (!point) return [];
    return [1, hardness]
      .filter((r) => r > 0.03)
      .map((factor, index) => {
        const positions: number[] = [];
        for (let i = 0; i < 96; i++) {
          const a = (i / 96) * Math.PI * 2,
            u = point.u + Math.cos(a) * radius * factor,
            v =
              point.v +
              (Math.sin(a) * radius * factor * terrain.width) / terrain.depth;
          positions.push(
            (u - 0.5) * terrain.width,
            Math.max(0.05, heightAt(terrain, u, v)) + 0.12,
            (v - 0.5) * terrain.depth,
          );
        }
        const geometry = new BufferGeometry();
        geometry.setAttribute(
          "position",
          new Float32BufferAttribute(positions, 3),
        );
        return new LineLoop(
          geometry,
          new LineBasicMaterial({
            color: "#f8efca",
            transparent: true,
            opacity: index ? 0.28 : 0.85,
            depthTest: false,
          }),
        );
      });
  }, [terrain, point, radius, hardness, revision]);
  useEffect(() => {
    invalidate();
    return () =>
      lines.forEach((l) => {
        l.geometry.dispose();
        l.material.dispose();
      });
  }, [lines, invalidate]);
  return (
    <>
      {lines.map((line, i) => (
        <primitive key={i} object={line} renderOrder={100} />
      ))}
    </>
  );
}

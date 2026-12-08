import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useThree, type ThreeEvent } from "@react-three/fiber";
import { BoxGeometry, ConeGeometry, InstancedMesh, MeshStandardMaterial, Object3D } from "three";
import type { Location, SceneBundle } from "../model";
import { heightAt, RegionIndex } from "./spatial";
import { coastalSampler } from "./coastalGeometry";

type Part = { position: [number, number, number]; scale: [number, number, number]; location: Location };
type Select = (id: string, kind: "burg" | "marker") => void;

function Glyphs({ parts, roof, onSelect }: { parts: Part[]; roof?: boolean; onSelect?: Select }) {
  const ref = useRef<InstancedMesh | null>(null), invalidate = useThree(s => s.invalidate),
    attach = useCallback((mesh: InstancedMesh | null) => { if (ref.current && ref.current !== mesh) ref.current.dispose(); ref.current = mesh; }, []),
    geometry = useMemo(() => roof ? new ConeGeometry(1, 1, 4) : new BoxGeometry(1, 1, 1), [roof]),
    material = useMemo(() => new MeshStandardMaterial({ color: roof ? "#925b43" : "#c6b693", roughness: 1, metalness: 0 }), [roof]),
    fill = useCallback((mesh: InstancedMesh) => {
      const dummy = new Object3D();
      parts.forEach((p, i) => {
        dummy.position.set(...p.position); dummy.scale.set(...p.scale);
        dummy.rotation.set(0, roof ? Math.PI / 4 : 0, 0); dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.userData.sourceIds = parts.map(p => p.location.sourceId);
      mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); invalidate();
    }, [parts, roof, invalidate]);
  useLayoutEffect(() => { if (ref.current) fill(ref.current); }, [fill]);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  const select = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 4 || e.instanceId === undefined) return;
    const location = parts[e.instanceId]?.location;
    if (location) { e.stopPropagation(); onSelect?.(location.sourceId, location.sourceKind); }
  };
  return <instancedMesh name={roof ? "settlement-roofs" : "settlement-bodies"}
    ref={attach} args={[geometry, material, parts.length]} onUpdate={fill}
    onClick={onSelect ? select : undefined} castShadow receiveShadow frustumCulled={false} dispose={null} />;
}

/** Procedural cartographic glyphs, not authored building assets. Source locations stay untouched. */
export function Settlements({ scene, revision = 0, onSelect }: { scene: SceneBundle; revision?: number; onSelect?: Select }) {
  const [bodies, roofs] = useMemo(() => {
    const bodies: Part[] = [], roofs: Part[] = [], t = scene.terrain, regions = new RegionIndex(scene.regions);
    const ground = scene.manifest.style?.surface?.artStyle ? coastalSampler(scene, regions) : (u: number, v: number) => heightAt(t, u, v);
    for (const location of scene.locations) {
      if (location.sourceKind !== "burg") continue;
      const offsets = location.capital
        ? [[-.20, -.10], [.20, -.10], [-.17, .16], [.17, .16]]
        : [[0, 0]];
      const scale = location.capital ? .8 : .65;
      for (const [dx, dz] of offsets) {
        const x = location.position[0] + dx * scale, z = location.position[2] + dz * scale,
          h = ground(x / t.width + .5, z / t.depth + .5);
        if (h < .06 || !regions.find(x / t.width + .5, z / t.depth + .5)) continue;
        bodies.push({ position: [x, h + .06 * scale, z], scale: [.16 * scale, .12 * scale, .14 * scale], location });
        roofs.push({ position: [x, h + .185 * scale, z], scale: [.13 * scale, .13 * scale, .12 * scale], location });
      }
      if (location.capital) {
        const [x, , z] = location.position, h = ground(x / t.width + .5, z / t.depth + .5);
        if (h < .06 || !regions.find(x / t.width + .5, z / t.depth + .5)) continue;
        bodies.push({ position: [x, h + .15 * scale, z], scale: [.18 * scale, .30 * scale, .18 * scale], location });
        roofs.push({ position: [x, h + .39 * scale, z], scale: [.16 * scale, .18 * scale, .16 * scale], location });
      }
    }
    return [bodies, roofs];
  }, [scene.locations, scene.terrain, scene.regions, scene.manifest.style?.surface?.artStyle, revision]);
  return <group name="settlements"><Glyphs parts={bodies} onSelect={onSelect} /><Glyphs parts={roofs} roof onSelect={onSelect} /></group>;
}

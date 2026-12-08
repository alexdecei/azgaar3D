import { Html } from "@react-three/drei";
import type { AssetEntry } from "../model";
export function castingPosition(
  index: number,
  count: number,
): [number, number, number] {
  const cols = Math.min(5, count),
    rows = Math.ceil(count / cols);
  return [
    ((index % cols) - (cols - 1) / 2) * 4.3,
    0,
    (Math.floor(index / cols) - (rows - 1) / 2) * 3.8,
  ];
}
export function AssetLabels({ assets }: { assets: AssetEntry[] }) {
  return (
    <>
      {assets.map((a, i) => {
        const p = castingPosition(i, assets.length);
        return (
          <Html
            key={a.id}
            position={[p[0], 0.04, p[2] + 1.15]}
            center
            className="asset-casting-label"
            style={{ pointerEvents: "none" }}
          >
            <b>{a.sourceFile ?? a.label}</b>
            <span>
              {a.category ?? "custom"} · {a.pack?.tier ?? "local"} ·{" "}
              {a.height.toFixed(2)}
            </span>
          </Html>
        );
      })}
    </>
  );
}

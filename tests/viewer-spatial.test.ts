import { expect, it } from "vitest";
import { detailTarget } from "../src/viewer/spatial";
import type { Prop } from "../src/model";

it("keeps the exact detail bookmark for dense groves, ties, negative coordinates and empty scenes", () => {
  const props: Prop[] = Array.from({ length: 500 }, (_, i) => ({
    id: String(i), assetId: "tree", rotation: 0, scale: .32,
    position: [Math.sin(i * 3.47) * 50, (i % 11) * .5, Math.cos(i * 6.12) * 25],
  }));
  const score = (p: Prop) => props.filter(q => Math.hypot(p.position[0] - q.position[0], p.position[2] - q.position[2]) < 6).length - p.position[1] * .5;
  expect(detailTarget(props, 4.4)).toBe(props.filter(p => p.position[1] < 4.4).sort((a, b) => score(b) - score(a))[0]);
  expect(detailTarget(props, -1)).toBe(props[0]);
  expect(detailTarget([], 4)).toBeUndefined();
  const ties: Prop[] = [0, 1].map(i => ({ ...props[i], position: [i * 20, 0, 0] }));
  expect(detailTarget(ties, 4)).toBe(ties[0]);
});

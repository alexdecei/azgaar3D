import type { PaintStroke } from "../model";

export interface StrokeHistory {
  strokes: PaintStroke[];
  historyCursor: number;
}
export type WithStrokeHistory<T> = Omit<T, keyof StrokeHistory> & StrokeHistory;

export function activeStrokes(history: StrokeHistory): PaintStroke[] {
  return history.strokes.slice(0, history.historyCursor);
}

export function commitStroke<T extends StrokeHistory>(
  history: T,
  stroke: PaintStroke,
): WithStrokeHistory<T> {
  const strokes = [
    ...history.strokes.slice(0, history.historyCursor),
    structuredClone(stroke),
  ];
  return { ...history, strokes, historyCursor: strokes.length };
}

export function undo<T extends StrokeHistory>(
  history: T,
): WithStrokeHistory<T> {
  return { ...history, historyCursor: Math.max(0, history.historyCursor - 1) };
}

export function redo<T extends StrokeHistory>(
  history: T,
): WithStrokeHistory<T> {
  return {
    ...history,
    historyCursor: Math.min(history.strokes.length, history.historyCursor + 1),
  };
}

/** A reset is a single ordinary erase transaction, so Undo also restores a reset layer. */
export function resetLayer<T extends StrokeHistory>(
  history: T,
  tool: PaintStroke["tool"],
  aspect = 1,
  seed = 0,
): WithStrokeHistory<T> {
  const points: PaintStroke["points"] = [];
  const rows = Math.max(1, Math.ceil(aspect / 0.25));
  for (let z = 0; z <= rows; z++)
    for (let x = 0; x <= 4; x++) points.push({ u: x / 4, v: z / rows });
  return commitStroke(history, {
    id: `reset-${tool}-${history.strokes.length}-${seed}`,
    tool,
    action: "erase",
    points,
    radiusUV: 0.3,
    hardness: 1,
    strength: 1,
    seed,
  });
}

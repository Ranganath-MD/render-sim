import { clamp, lerp } from "./simulationEngine";

export type Point = [number, number];

/** Position at fraction f (0..1) of a polyline, by arc length. */
export function pointAlong(points: Point[], f: number): Point {
  const lengths = points
    .slice(1)
    .map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  let d = clamp(f) * lengths.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lengths.length; i++) {
    if (d <= lengths[i] || i === lengths.length - 1) {
      const k = lengths[i] ? d / lengths[i] : 0;
      return [lerp(points[i][0], points[i + 1][0], k), lerp(points[i][1], points[i + 1][1], k)];
    }
    d -= lengths[i];
  }
  return points[0];
}

export const toPath = (points: Point[]) =>
  points.map((p, i) => `${i ? "L" : "M"}${p[0]} ${p[1]}`).join(" ");

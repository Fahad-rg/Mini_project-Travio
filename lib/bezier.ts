export interface Point2D {
  x: number;
  y: number;
}

export interface CurveSampleKeyframes {
  inputRange: number[];
  xOutput: number[];
  yOutput: number[];
  angleDegOutput: string[];
}

/**
 * Evaluates a point on a cubic Bezier curve for parameter t in [0, 1].
 */
export function evaluateCubicBezier(
  p0: Point2D,
  p1: Point2D,
  p2: Point2D,
  p3: Point2D,
  t: number
): Point2D {
  const clamped = Math.max(0, Math.min(1, t));
  const u = 1 - clamped;
  const uu = u * u;
  const uuu = uu * u;
  const tt = clamped * clamped;
  const ttt = tt * clamped;

  return {
    x:
      uuu * p0.x +
      3 * uu * clamped * p1.x +
      3 * u * tt * p2.x +
      ttt * p3.x,
    y:
      uuu * p0.y +
      3 * uu * clamped * p1.y +
      3 * u * tt * p2.y +
      ttt * p3.y,
  };
}

/**
 * Evaluates the tangent angle in degrees at parameter t along a cubic Bezier curve.
 */
export function evaluateCubicBezierAngleDeg(
  p0: Point2D,
  p1: Point2D,
  p2: Point2D,
  p3: Point2D,
  t: number
): number {
  const clamped = Math.max(0, Math.min(1, t));
  const u = 1 - clamped;

  const dx =
    3 * u * u * (p1.x - p0.x) +
    6 * u * clamped * (p2.x - p1.x) +
    3 * clamped * clamped * (p3.x - p2.x);
  const dy =
    3 * u * u * (p1.y - p0.y) +
    6 * u * clamped * (p2.y - p1.y) +
    3 * clamped * clamped * (p3.y - p2.y);

  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

/**
 * Samples a cubic Bezier curve into evenly spaced interpolation arrays
 * suitable for Animated.Value.interpolate({ inputRange, outputRange }).
 */
export function buildCubicBezierKeyframes(
  p0: Point2D,
  p1: Point2D,
  p2: Point2D,
  p3: Point2D,
  steps = 12,
  spriteOffset: Point2D = { x: 0, y: 0 },
  baseAngleDeg = 0
): CurveSampleKeyframes {
  const count = Math.max(2, steps);
  const inputRange: number[] = [];
  const xOutput: number[] = [];
  const yOutput: number[] = [];
  const angleDegOutput: string[] = [];

  for (let i = 0; i <= count; i += 1) {
    const t = i / count;
    const pt = evaluateCubicBezier(p0, p1, p2, p3, t);
    const tangent = evaluateCubicBezierAngleDeg(p0, p1, p2, p3, t);

    inputRange.push(t);
    xOutput.push(Number((pt.x + spriteOffset.x).toFixed(2)));
    yOutput.push(Number((pt.y + spriteOffset.y).toFixed(2)));
    angleDegOutput.push(`${(tangent + baseAngleDeg).toFixed(1)}deg`);
  }

  return {
    inputRange,
    xOutput,
    yOutput,
    angleDegOutput,
  };
}

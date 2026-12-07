import {
  buildCubicBezierKeyframes,
  evaluateCubicBezier,
  evaluateCubicBezierAngleDeg,
  Point2D,
} from '@/lib/bezier';

describe('Cubic Bezier animation helpers', () => {
  const p0: Point2D = { x: 40, y: 172 };
  const p1: Point2D = { x: 92, y: 204 };
  const p2: Point2D = { x: 164, y: 142 };
  const p3: Point2D = { x: 216, y: 166 };

  it('evaluates start, midpoint, and end coordinates accurately', () => {
    const start = evaluateCubicBezier(p0, p1, p2, p3, 0);
    const mid = evaluateCubicBezier(p0, p1, p2, p3, 0.5);
    const end = evaluateCubicBezier(p0, p1, p2, p3, 1);

    expect(start).toEqual(p0);
    expect(end).toEqual(p3);
    expect(mid.x).toBeCloseTo(128, 3);
    expect(mid.y).toBeCloseTo(172, 3);
  });

  it('clamps t outside [0, 1] and computes tangent angles in degrees', () => {
    expect(evaluateCubicBezier(p0, p1, p2, p3, -0.5)).toEqual(p0);
    expect(evaluateCubicBezier(p0, p1, p2, p3, 1.8)).toEqual(p3);

    const startAngle = evaluateCubicBezierAngleDeg(p0, p1, p2, p3, 0);
    const midAngle = evaluateCubicBezierAngleDeg(p0, p1, p2, p3, 0.5);
    // At t=0 curve slopes downward (+y), so angle > 0; at t=0.5 curve rises (-y), so angle < 0
    expect(startAngle).toBeGreaterThan(0);
    expect(midAngle).toBeLessThan(0);
  });

  it('builds synchronized interpolation arrays with sprite offsets', () => {
    const keyframes = buildCubicBezierKeyframes(p0, p1, p2, p3, 10, { x: -14, y: -14 }, 0);

    expect(keyframes.inputRange).toHaveLength(11);
    expect(keyframes.xOutput).toHaveLength(11);
    expect(keyframes.yOutput).toHaveLength(11);
    expect(keyframes.angleDegOutput).toHaveLength(11);
    expect(keyframes.inputRange[0]).toBe(0);
    expect(keyframes.inputRange[10]).toBe(1);
    expect(keyframes.xOutput[0]).toBeCloseTo(p0.x - 14, 1);
    expect(keyframes.xOutput[10]).toBeCloseTo(p3.x - 14, 1);
    expect(keyframes.angleDegOutput[0]).toMatch(/deg$/);
  });
});

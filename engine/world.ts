import type { Vec4 } from '#geometry';

export interface Box4 { center: Vec4; half: Vec4 }

export function overlaps(a: Box4, b: Box4): boolean {
  return a.center.every((v, i) => Math.abs(v - b.center[i]) < a.half[i] + b.half[i]);
}

// Sweep each axis from a valid, non-overlapping start. Resolve the nearest
// blocking face along that axis, permitting sliding on the remaining axes.
export function move(body: Box4, delta: Vec4, obstacles: readonly Box4[], bounds: Box4): void {
  for (let axis = 0; axis < 4; axis++) {
    const start = body.center[axis], radius = body.half[axis];
    const reach = bounds.half[axis] - radius;
    let end = Math.max(bounds.center[axis] - reach, Math.min(bounds.center[axis] + reach, start + delta[axis]));
    for (const other of obstacles) {
      if (other.center.some((v, i) => i !== axis &&
          Math.abs(v - body.center[i]) >= other.half[i] + body.half[i] - 1e-9)) continue;
      const low = other.center[axis] - other.half[axis] - radius;
      const high = other.center[axis] + other.half[axis] + radius;
      if (end > start && start <= low + 1e-9) end = Math.min(low, end);
      if (end < start && start >= high - 1e-9) end = Math.max(high, end);
    }
    body.center[axis] = end;
  }
}

export class FixedClock {
  private accumulator = 0;
  readonly step = 1 / 60;
  advance(seconds: number, update: (dt: number) => void): void {
    this.accumulator += Math.max(0, Math.min(seconds, 0.2));
    while (this.accumulator >= this.step - 1e-12) {
      update(this.step);
      this.accumulator = Math.max(0, this.accumulator - this.step);
    }
  }
}

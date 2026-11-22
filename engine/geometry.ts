export type Vec4 = [number, number, number, number];
export type Axis = 0 | 1 | 2 | 3;
export type Plane = readonly [Axis, Axis];
export type Edge = readonly [number, number];
export type Mesh4 = { vertices: Vec4[], edges: Edge[] };
export const planes: Record<string, Plane> = {
  XY: [0, 1], XZ: [0, 2], XW: [0, 3], YZ: [1, 2], YW: [1, 3], ZW: [2, 3]
};

export function rotate(point: Vec4, [a, b]: Plane, radians: number): Vec4 {
  if (a === b) throw new RangeError('Rotation requires two distinct axes');
  const result: Vec4 = [...point];
  const c = Math.cos(radians), s = Math.sin(radians);
  result[a] = point[a] * c - point[b] * s;
  result[b] = point[a] * s + point[b] * c;
  return result;
}

export function boxMesh(half: Vec4): Mesh4 {
  const vertices: Vec4[] = [], edges: Edge[] = [];
  for (let mask = 0; mask < 16; mask++) {
    vertices.push(half.map((size, i) => (mask & (1 << i)) ? size : -size) as Vec4);
    for (let axis = 0; axis < 4; axis++) {
      const neighbor = mask ^ (1 << axis);
      if (mask < neighbor) edges.push([mask, neighbor]);
    }
  }
  return {vertices, edges};
}

// Clip in 4-space before dividing by eyeW - w. A straddling edge stays visible.
export function projectEdge(a: Vec4, b: Vec4, eyeW = 9, near = 0.2): Vec4[] {
  if (!(eyeW > near && near > 0)) throw new RangeError('Expected eyeW > near > 0');
  const limit = eyeW - near;
  if (a[3] > limit && b[3] > limit) return [];
  function clip(from: Vec4, to: Vec4): Vec4 {
    if (from[3] <= limit) return from;
    const t = (limit - from[3]) / (to[3] - from[3]);
    return from.map((v, i) => v + t * (to[i] - v)) as Vec4;
  }
  return [clip(a, b), clip(b, a)].map(([x,y,z,w]) => {
    const k = eyeW / (eyeW - w);
    return [x*k, y*k, z*k, w];
  });
}

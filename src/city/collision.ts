export type CollisionPolygon = readonly (readonly [number, number])[];

function pointInPolygon(x: number, z: number, polygon: CollisionPolygon): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, zi] = polygon[i];
    const [xj, zj] = polygon[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / ((zj - zi) || 1e-9) + xi) inside = !inside;
  }
  return inside;
}

function distanceToSegmentSquared(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const dx = bx - ax;
  const dz = bz - az;
  const lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lengthSquared)) : 0;
  const closestX = ax + t * dx;
  const closestZ = az + t * dz;
  return (px - closestX) ** 2 + (pz - closestZ) ** 2;
}

/** Circle-vs-footprint test. The AABB remains the broad phase; this preserves real polygon corners. */
export function circleIntersectsFootprint(
  x: number,
  z: number,
  radius: number,
  footprint: { x: number; z: number; w: number; d: number; polygon?: CollisionPolygon; h?: number },
): boolean {
  if ((footprint.h ?? 3) <= 0.04) return false;
  if (Math.abs(x - footprint.x) >= footprint.w / 2 + radius || Math.abs(z - footprint.z) >= footprint.d / 2 + radius) return false;
  const polygon = footprint.polygon;
  if (!polygon || polygon.length < 3) return true;
  if (pointInPolygon(x, z, polygon)) return true;
  const radiusSquared = radius * radius;
  for (let i = 0; i < polygon.length; i += 1) {
    const [ax, az] = polygon[i];
    const [bx, bz] = polygon[(i + 1) % polygon.length];
    if (distanceToSegmentSquared(x, z, ax, az, bx, bz) <= radiusSquared) return true;
  }
  return false;
}

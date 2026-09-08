import contextPolygonData from './data/context-polygons.json';
import {
  CENTRAL_PARK_BOUNDS,
  CENTRAL_PARK_CORNERS,
  LANDMARK_CENTERS,
  MANHATTAN_BOUNDS,
  WORLD_BOUNDS,
  TIMES_SQUARE_CENTER,
  projectLonLat,
  type MapBounds,
  type MapPoint,
} from './geography';
import {
  MANHATTAN_FOOTPRINTS_BASE64,
  MANHATTAN_FOOTPRINT_BOUNDS,
  MANHATTAN_FOOTPRINT_COUNT,
  MANHATTAN_FOOTPRINT_SOURCE_COUNT,
} from './data/manhattan-footprints';
import { CIVIC_LANDMARK_EXCLUSION_BOXES, GRAND_CENTRAL_TERMINAL_METADATA, SOUTH_FACADE_FRONT_VECTOR } from './civicLandmarks';
import { HIGH_LINE_CORRIDOR_HALF_WIDTH, HIGH_LINE_ROUTE } from './highLine';
import { DUMBO_ENVELOPES } from './dumbo';

export type BuildingStyle = 'limestone' | 'brick' | 'glass';
export type { MapPoint } from './geography';
export type Footprint = {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  polygon?: readonly MapPoint[];
  style?: BuildingStyle;
  seed?: number;
};
export type BuildingSpec = Footprint & { polygon: readonly MapPoint[]; style: BuildingStyle; seed: number };
export type BoundaryRing = { kind: 'manhattan' | 'context'; points: readonly MapPoint[] };

export const LANDMARKS = (Object.entries(LANDMARK_CENTERS).map(([id, [x, z]]) => ({
  id: id as 'empire' | 'chrysler' | 'wtc', x, z, w: id === 'wtc' ? 3.72 : 3.9, d: id === 'wtc' ? 3.72 : 3.9, h: id === 'empire' ? 17.728 : id === 'chrysler' ? 12.76 : 21.652,
})) as readonly Footprint[]);

export const CENTRAL_PARK = {
  corners: [CENTRAL_PARK_CORNERS.southwest, CENTRAL_PARK_CORNERS.southeast, CENTRAL_PARK_CORNERS.northeast, CENTRAL_PARK_CORNERS.northwest] as readonly MapPoint[],
  bounds: CENTRAL_PARK_BOUNDS,
};

export const DISTRICT_BOUNDS: readonly { id: string; label: string; bounds: MapBounds }[] = [
  { id: 'financial', label: 'Financial District', bounds: { minX: -30, maxX: 55, minZ: 215, maxZ: 345 } },
  { id: 'downtown', label: 'SoHo / Greenwich Village', bounds: { minX: -48, maxX: 80, minZ: 130, maxZ: 215 } },
  { id: 'midtown', label: 'Midtown', bounds: { minX: -55, maxX: 95, minZ: 20, maxZ: 130 } },
  { id: 'upper-west', label: 'Upper West Side', bounds: { minX: -80, maxX: -5, minZ: -180, maxZ: 20 } },
  { id: 'upper-east', label: 'Upper East Side', bounds: { minX: -5, maxX: 95, minZ: -180, maxZ: 20 } },
  { id: 'harlem', label: 'Harlem', bounds: { minX: -100, maxX: 110, minZ: -280, maxZ: -180 } },
  { id: 'washington-heights', label: 'Washington Heights', bounds: { minX: -130, maxX: 125, minZ: -440, maxZ: -280 } },
  { id: 'inwood', label: 'Inwood', bounds: { minX: -150, maxX: 145, minZ: -605, maxZ: -440 } },
];

export type BridgeSpec = { id: string; label: string; from: MapPoint; to: MapPoint; width: number; y: number };
export const BRIDGE_LANDING_EXTENSION = 12;
const bridge = (id: string, label: string, from: [number, number], to: [number, number], width = 2.4): BridgeSpec => ({ id, label, from: projectLonLat(...from), to: projectLonLat(...to), width, y: 0.54 });
export const BRIDGES: readonly BridgeSpec[] = [
  bridge('george-washington', 'George Washington Bridge', [-73.9434, 40.8530], [-73.9653, 40.8504], 3.3),
  bridge('manhattan', 'Manhattan Bridge', [-73.9948, 40.7099], [-73.9867, 40.7033]),
  bridge('brooklyn', 'Brooklyn Bridge', [-74.0000, 40.7100], [-73.9893, 40.7033]),
  bridge('williamsburg', 'Williamsburg Bridge', [-73.9840, 40.7132], [-73.9596, 40.7107]),
  bridge('queensboro', 'Queensboro Bridge', [-73.9608, 40.7611], [-73.9460, 40.7549]),
  bridge('rfk', 'Robert F. Kennedy Bridge', [-73.927, 40.794], [-73.922, 40.795], 3),
];

/** The detailed bridge module owns the Brooklyn Bridge deck and towers. The
 * generic infrastructure keeps the other crossings only, so two decks cannot
 * leave a wider invisible walkable strip under the dedicated model. */
export const BROOKLYN_BRIDGE = BRIDGES.find((bridge) => bridge.id === 'brooklyn')!;

/** The NYC borough-boundary source stops at the Hudson. This small contextual
 * NJ shore patch lets the geographic George Washington Bridge land visibly. */
export const EXTERNAL_SHORE_POLYGONS: readonly (readonly MapPoint[])[] = [
  [projectLonLat(-73.970, 40.858), projectLonLat(-73.960, 40.858), projectLonLat(-73.960, 40.846), projectLonLat(-73.970, 40.846)],
];

export const PIERS = [
  [-74.016, 40.708, 9, 2.8], [-74.012, 40.716, 8, 2.4], [-74.012, 40.729, 10, 2.8],
  [-74.011, 40.741, 8, 2.5], [-74.009, 40.755, 7, 2.2], [-74.008, 40.768, 8, 2.4],
] as const;

export const PARKS = [
  CENTRAL_PARK,
  { corners: [projectLonLat(-74.018, 40.702), projectLonLat(-74.012, 40.702), projectLonLat(-74.012, 40.708), projectLonLat(-74.018, 40.708)] as readonly MapPoint[], bounds: { minX: -100, maxX: -65, minZ: 270, maxZ: 330 } },
] as const;

export const MAP_BOUNDS: MapBounds = { ...MANHATTAN_BOUNDS };
export { WORLD_BOUNDS, MANHATTAN_FOOTPRINT_BOUNDS, MANHATTAN_FOOTPRINT_COUNT, MANHATTAN_FOOTPRINT_SOURCE_COUNT };

/** Narrow source replacement envelopes for dedicated landmark geometry. */
export const TIMES_SQUARE_MODEL_EXCLUSION_RADIUS = 5.8;
export function isTimesSquareReplacementFootprint(building: Footprint): boolean {
  return Math.hypot(building.x - TIMES_SQUARE_CENTER[0], building.z - TIMES_SQUARE_CENTER[1]) < TIMES_SQUARE_MODEL_EXCLUSION_RADIUS;
}

function polygonAxes(points: readonly MapPoint[]): MapPoint[] {
  return points.map((point, index) => {
    const next = points[(index + 1) % points.length];
    const dx = next[0] - point[0]; const dz = next[1] - point[1]; const length = Math.hypot(dx, dz) || 1;
    return [-dz / length, dx / length];
  });
}

function overlapsOnAxis(first: readonly MapPoint[], second: readonly MapPoint[], axis: MapPoint): boolean {
  const project = (points: readonly MapPoint[]) => points.map(([x, z]) => x * axis[0] + z * axis[1]);
  const a = project(first); const b = project(second);
  return Math.max(...a) >= Math.min(...b) && Math.max(...b) >= Math.min(...a);
}

function polygonsOverlap(first: readonly MapPoint[], second: readonly MapPoint[]): boolean {
  return [...polygonAxes(first), ...polygonAxes(second)].every((axis) => overlapsOnAxis(first, second, axis));
}

function buildingPolygon(building: Footprint): readonly MapPoint[] {
  return building.polygon ?? [[building.x - building.w / 2, building.z - building.d / 2], [building.x + building.w / 2, building.z - building.d / 2], [building.x + building.w / 2, building.z + building.d / 2], [building.x - building.w / 2, building.z + building.d / 2]];
}

function segmentIntersectsAabb(from: MapPoint, to: MapPoint, minX: number, maxX: number, minZ: number, maxZ: number): boolean {
  let tMin = 0; let tMax = 1;
  const dx = to[0] - from[0]; const dz = to[1] - from[1];
  for (const [origin, delta, min, max] of [[from[0], dx, minX, maxX], [from[1], dz, minZ, maxZ]] as const) {
    if (Math.abs(delta) < 1e-9) { if (origin < min || origin > max) return false; continue; }
    const first = (min - origin) / delta; const second = (max - origin) / delta;
    tMin = Math.max(tMin, Math.min(first, second)); tMax = Math.min(tMax, Math.max(first, second));
    if (tMin > tMax) return false;
  }
  return true;
}

function routeIntersectsBuilding(building: Footprint): boolean {
  const polygon = buildingPolygon(building);
  const xs = polygon.map(([x]) => x); const zs = polygon.map(([, z]) => z);
  const minX = Math.min(...xs) - HIGH_LINE_CORRIDOR_HALF_WIDTH; const maxX = Math.max(...xs) + HIGH_LINE_CORRIDOR_HALF_WIDTH;
  const minZ = Math.min(...zs) - HIGH_LINE_CORRIDOR_HALF_WIDTH; const maxZ = Math.max(...zs) + HIGH_LINE_CORRIDOR_HALF_WIDTH;
  for (let index = 0; index < HIGH_LINE_ROUTE.length - 1; index += 1) {
    if (segmentIntersectsAabb(HIGH_LINE_ROUTE[index], HIGH_LINE_ROUTE[index + 1], minX, maxX, minZ, maxZ)) return true;
  }
  return false;
}

/**
 * The terminal's public facade is deliberately viewed from the south. A few
 * source footprints sit directly in that sight corridor and hide the three
 * arches, so clear only the narrow forecourt between the facade and the
 * recommended camera anchor. The corridor is expressed in the civic model's
 * local axes and does not affect the surrounding Midtown skyline.
 */
function overlapsGrandCentralForecourt(building: Footprint): boolean {
  const center = GRAND_CENTRAL_TERMINAL_METADATA.position;
  const front = SOUTH_FACADE_FRONT_VECTOR;
  const right = { x: front.z, z: -front.x };
  const points = buildingPolygon(building).map(([x, z]) => {
    const dx = x - center[0]; const dz = z - center[1];
    return { x: dx * right.x + dz * right.z, z: dx * front.x + dz * front.z };
  });
  const minX = Math.min(...points.map((point) => point.x)); const maxX = Math.max(...points.map((point) => point.x));
  const minZ = Math.min(...points.map((point) => point.z)); const maxZ = Math.max(...points.map((point) => point.z));
  return maxX >= -3.15 && minX <= 3.15 && maxZ >= 3.35 && minZ <= 11.5;
}
function overlapsDumbo(building: Footprint): boolean {
  const polygon = buildingPolygon(building); const xs = polygon.map(([x]) => x); const zs = polygon.map(([, z]) => z);
  return DUMBO_ENVELOPES.some((box) => Math.max(...xs) >= box.minX && Math.min(...xs) <= box.maxX && Math.max(...zs) >= box.minZ && Math.min(...zs) <= box.maxZ);
}

/** Keep replacements tight enough that surrounding real footprints remain in
 * the skyline while the bespoke civic facade and elevated deck stay legible. */
export function isDedicatedModelReplacementFootprint(building: Footprint): boolean {
  if (isTimesSquareReplacementFootprint(building)) return true;
  if (CIVIC_LANDMARK_EXCLUSION_BOXES.some((box) => polygonsOverlap(buildingPolygon(building), box.polygon))) return true;
  if (overlapsGrandCentralForecourt(building)) return true;
  if (overlapsDumbo(building)) return true;
  return routeIntersectsBuilding(building);
}

function decodeBase64(value: string): Uint8Array {
  const binary = globalThis.atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

let cachedBuildings: BuildingSpec[] | undefined;
export function createBuildingSpecs(): BuildingSpec[] {
  if (cachedBuildings) return cachedBuildings;
  const bytes = decodeBase64(MANHATTAN_FOOTPRINTS_BASE64);
  const view = new DataView(bytes.buffer);
  const buildings: BuildingSpec[] = [];
  let offset = 0;
  while (offset + 4 <= bytes.byteLength && buildings.length < MANHATTAN_FOOTPRINT_COUNT) {
    const count = view.getUint8(offset); offset += 1;
    const height = view.getUint16(offset, true) / 100; offset += 2;
    const styleCode = view.getUint8(offset); offset += 1;
    if (count < 3 || offset + count * 4 > bytes.byteLength) break;
    const polygon: MapPoint[] = [];
    let minX = Infinity; let maxX = -Infinity; let minZ = Infinity; let maxZ = -Infinity;
    for (let i = 0; i < count; i += 1) {
      const x = view.getInt16(offset, true) / 10; const z = view.getInt16(offset + 2, true) / 10; offset += 4;
      polygon.push([x, z]); minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
    }
    const style: BuildingStyle = styleCode === 0 ? 'limestone' : styleCode === 1 ? 'brick' : 'glass';
    buildings.push({ x: (minX + maxX) / 2, z: (minZ + maxZ) / 2, w: Math.max(0.12, maxX - minX), d: Math.max(0.12, maxZ - minZ), h: height, polygon, style, seed: buildings.length + 1 });
  }
  cachedBuildings = buildings;
  return buildings;
}

export const BOUNDARY_RINGS: readonly BoundaryRing[] = contextPolygonData.rings.map((ring) => ({ kind: ring.kind as BoundaryRing['kind'], points: ring.points as unknown as MapPoint[] }));
export const MANHATTAN_RINGS = BOUNDARY_RINGS.filter((ring) => ring.kind === 'manhattan');
export const CONTEXT_RINGS = BOUNDARY_RINGS.filter((ring) => ring.kind === 'context');

function pointInRing(x: number, z: number, points: readonly MapPoint[]): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, zi] = points[i]; const [xj, zj] = points[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / ((zj - zi) || 1e-9) + xi) inside = !inside;
  }
  return inside;
}

export function isOnLand(x: number, z: number): boolean {
  return BOUNDARY_RINGS.some((ring) => pointInRing(x, z, ring.points));
}
export function isInCentralPark(x: number, z: number): boolean { return pointInRing(x, z, CENTRAL_PARK.corners); }
export function isBridgeGround(x: number, z: number): boolean {
  return BRIDGES.some(({ id, from, to, width }) => {
    if (id === 'brooklyn') return false;
    const dx = to[0] - from[0]; const dz = to[1] - from[1]; const lengthSq = dx * dx + dz * dz || 1;
    const extensionT = BRIDGE_LANDING_EXTENSION / Math.sqrt(lengthSq);
    const t = Math.max(-extensionT, Math.min(1 + extensionT, ((x - from[0]) * dx + (z - from[1]) * dz) / lengthSq));
    return Math.hypot(x - (from[0] + t * dx), z - (from[1] + t * dz)) <= width / 2 + 0.8;
  });
}
export function isPierGround(x: number, z: number): boolean {
  return PIERS.some(([lon, lat, length, width]) => { const [px, pz] = projectLonLat(lon, lat); return Math.abs(x - px) < width && Math.abs(z - pz) < length / 2; });
}
export function isGround(x: number, z: number): boolean { return isOnLand(x, z) || EXTERNAL_SHORE_POLYGONS.some((ring) => pointInRing(x, z, ring)) || isBridgeGround(x, z) || isPierGround(x, z); }
export function groundHeight(x: number, z: number): number {
  if (isBridgeGround(x, z)) return 0.96;
  if (isPierGround(x, z)) return 0.70;
  if (!isGround(x, z)) return Number.NEGATIVE_INFINITY;
  return isInCentralPark(x, z) ? 0.34 : 0.28;
}

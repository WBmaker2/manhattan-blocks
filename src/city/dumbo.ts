import * as THREE from 'three';
import { BROOKLYN_BRIDGE_FROM, BROOKLYN_BRIDGE_TO, BROOKLYN_BRIDGE_WIDTH } from './brooklynBridge';
import { projectLonLat, type MapPoint } from './geography';

export const DUMBO_CENTER = projectLonLat(-73.9897, 40.7033);
export const DUMBO_WATERFRONT = projectLonLat(-73.9892, 40.7047);

// Washington Street's sightline points at the Manhattan Bridge tower on the
// Brooklyn side. Every local model, footprint, spawn, and camera uses it.
const BRIDGE_STREET_TARGET = projectLonLat(-73.9881, 40.7053);
const STREET_ANGLE = Math.atan2(BRIDGE_STREET_TARGET[1] - DUMBO_CENTER[1], BRIDGE_STREET_TARGET[0] - DUMBO_CENTER[0]);
const cosStreet = Math.cos(STREET_ANGLE);
const sinStreet = Math.sin(STREET_ANGLE);

function offset(center: MapPoint, u: number, v: number): MapPoint {
  return [center[0] + cosStreet * u - sinStreet * v, center[1] + sinStreet * u + cosStreet * v];
}

export const DUMBO_SAFE_ANCHOR = offset(DUMBO_CENTER, -3, 0);
const DUMBO_CAMERA_TARGET = offset(DUMBO_CENTER, 4, 0);
const DUMBO_CAMERA_POSITION = offset(DUMBO_CENTER, -7, 0);
export const DUMBO_FOCUS = { x: DUMBO_CAMERA_TARGET[0], y: 1.4, z: DUMBO_CAMERA_TARGET[1] } as const;
export const DUMBO_CAMERA_OFFSET = {
  x: DUMBO_CAMERA_POSITION[0] - DUMBO_CAMERA_TARGET[0],
  y: 0.6,
  z: DUMBO_CAMERA_POSITION[1] - DUMBO_CAMERA_TARGET[1],
} as const;

/** Source-data envelope used only to remove duplicate generic blocks. */
export const DUMBO_ENVELOPES: readonly { minX: number; maxX: number; minZ: number; maxZ: number }[] = [
  { minX: DUMBO_CENTER[0] - 8, maxX: DUMBO_CENTER[0] + 7, minZ: DUMBO_CENTER[1] - 7, maxZ: DUMBO_CENTER[1] + 5 },
];

const BRICK = new THREE.MeshStandardMaterial({ color: 0x8b4a3d, roughness: .96 });
const BRICK_DARK = new THREE.MeshStandardMaterial({ color: 0x5d3933, roughness: 1 });
const WINDOW = new THREE.MeshStandardMaterial({ color: 0x203f48, roughness: .42, metalness: .18 });
const COBBLE = new THREE.MeshStandardMaterial({ color: 0x82786b, roughness: 1 });
const RAIL = new THREE.MeshStandardMaterial({ color: 0x414a48, roughness: .7, metalness: .5 });
const TREE = new THREE.MeshStandardMaterial({ color: 0x557651, roughness: 1 });

type WarehouseSpec = { id: number; center: MapPoint; width: number; depth: number; height: number };
export type DumboWarehouseFootprint = {
  x: number; z: number; w: number; d: number; h: number;
  polygon: readonly MapPoint[]; style: 'brick'; seed: number;
};

function orientedBox(parent: THREE.Group, name: string, center: MapPoint, width: number, height: number, depth: number, y: number, material: THREE.Material, angle = STREET_ANGLE) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.name = name; mesh.position.set(center[0], y + height / 2, center[1]); mesh.rotation.y = -angle;
  mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}

function rectanglePolygon(center: MapPoint, width: number, depth: number): readonly MapPoint[] {
  return [[-width / 2, -depth / 2], [width / 2, -depth / 2], [width / 2, depth / 2], [-width / 2, depth / 2]].map(([u, v]) => offset(center, u, v));
}

function pointInPolygon(x: number, z: number, polygon: readonly MapPoint[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, zi] = polygon[i]; const [xj, zj] = polygon[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / ((zj - zi) || 1e-9) + xi) inside = !inside;
  }
  return inside;
}

const STREET_CENTER = offset(DUMBO_CENTER, 0, -1.1);
const STREET_POLYGON = rectanglePolygon(STREET_CENTER, 10, 4.2);
const PROMENADE_POLYGON = rectanglePolygon(DUMBO_WATERFRONT, 12, 1.6);
export const DUMBO_GROUND_POLYGONS = [STREET_POLYGON, PROMENADE_POLYGON] as const;

function distanceToBridgeSegment(point: MapPoint): number {
  const dx = BROOKLYN_BRIDGE_TO[0] - BROOKLYN_BRIDGE_FROM[0]; const dz = BROOKLYN_BRIDGE_TO[1] - BROOKLYN_BRIDGE_FROM[1];
  const lengthSq = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((point[0] - BROOKLYN_BRIDGE_FROM[0]) * dx + (point[1] - BROOKLYN_BRIDGE_FROM[1]) * dz) / lengthSq));
  return Math.hypot(point[0] - (BROOKLYN_BRIDGE_FROM[0] + t * dx), point[1] - (BROOKLYN_BRIDGE_FROM[1] + t * dz));
}

const WAREHOUSE_CANDIDATES: readonly WarehouseSpec[] = [
  { id: 1, center: offset(DUMBO_CENTER, -2.7, -2.3), width: 4.2, depth: 2.8, height: 1.28 },
  { id: 2, center: offset(DUMBO_CENTER, 2.7, -2.3), width: 4.2, depth: 2.8, height: 1.42 },
  { id: 3, center: offset(DUMBO_CENTER, -2.7, 2.3), width: 4.2, depth: 2.8, height: 1.12 },
  { id: 4, center: offset(DUMBO_CENTER, 2.7, 2.3), width: 4.2, depth: 2.8, height: 1.22 },
];

// The east end of the Brooklyn Bridge reaches this block. Drop a candidate
// when its full diagonal would touch the bridge road.
const WAREHOUSE_SPECS = WAREHOUSE_CANDIDATES.filter((spec) => distanceToBridgeSegment(spec.center) > Math.hypot(spec.width, spec.depth) / 2 + BROOKLYN_BRIDGE_WIDTH / 2);

function footprintFor(spec: WarehouseSpec): DumboWarehouseFootprint {
  return { x: spec.center[0], z: spec.center[1], w: spec.width, d: spec.depth, h: spec.height, polygon: rectanglePolygon(spec.center, spec.width, spec.depth), style: 'brick', seed: spec.id };
}

export const DUMBO_WAREHOUSE_FOOTPRINTS: readonly DumboWarehouseFootprint[] = WAREHOUSE_SPECS.map(footprintFor);

function windowPanel(parent: THREE.Group, name: string, center: MapPoint, depth: number, u: number, front: boolean, row: number) {
  const p = offset(center, u, (front ? 1 : -1) * (depth / 2 + .012));
  orientedBox(parent, name, p, .18, .2, .025, .50 + row * .27, WINDOW);
}

function warehouse(parent: THREE.Group, spec: WarehouseSpec): void {
  const { id, center, width, depth, height } = spec;
  orientedBox(parent, `dumbo-warehouse-${id}`, center, width, height, depth, .28, BRICK);
  const columns = Math.max(4, Math.floor(width / .48));
  for (const row of [0, 1, 2, 3].filter((candidate) => .50 + candidate * .27 < height - .12)) {
    for (let col = 0; col < columns; col += 1) {
      const u = -width / 2 + .28 + col * (width - .56) / Math.max(1, columns - 1);
      windowPanel(parent, `dumbo-${id}-front-window-${row}-${col}`, center, depth, u, true, row);
      windowPanel(parent, `dumbo-${id}-back-window-${row}-${col}`, center, depth, u, false, row);
    }
  }
  const courseY = .28 + height - .15;
  for (const side of [-1, 1]) orientedBox(parent, `dumbo-${id}-brick-course-${side}`, offset(center, 0, side * (depth / 2 + .018)), width + .08, .06, .04, courseY, BRICK_DARK);
  orientedBox(parent, `dumbo-${id}-cornice`, center, width + .16, .12, depth + .16, .28 + height, BRICK_DARK);
}

function addTree(parent: THREE.Group, point: MapPoint): void {
  orientedBox(parent, 'dumbo-tree-trunk', point, .06, .48, .06, .28, BRICK_DARK, 0);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(.25, 7, 5), TREE); crown.name = 'dumbo-street-tree'; crown.position.set(point[0], .95, point[1]); crown.castShadow = true; parent.add(crown);
}

export function isDumboGround(x: number, z: number): boolean { return DUMBO_GROUND_POLYGONS.some((polygon) => pointInPolygon(x, z, polygon)); }
export function dumboGroundHeight(x: number, z: number): number { return isDumboGround(x, z) ? .28 : Number.NEGATIVE_INFINITY; }

export function addDumbo(parent: THREE.Group): THREE.Group {
  const group = new THREE.Group(); group.name = 'dumbo-warehouse-waterfront';
  orientedBox(group, 'dumbo-washington-street-cobblestone', STREET_CENTER, 10, .08, 4.2, .20, COBBLE);
  for (const spec of WAREHOUSE_SPECS) warehouse(group, spec);
  orientedBox(group, 'dumbo-east-river-promenade', DUMBO_WATERFRONT, 12, .1, 1.6, .18, COBBLE);
  orientedBox(group, 'dumbo-waterfront-rail', offset(DUMBO_WATERFRONT, 0, .66), 12, .08, .08, .9, RAIL);
  for (let i = -5; i <= 5; i += 2) {
    addTree(group, offset(DUMBO_CENTER, i, 2.25));
    orientedBox(group, `dumbo-rail-post-${i}`, offset(DUMBO_WATERFRONT, i, .66), .07, .7, .07, .28, RAIL, 0);
  }
  group.userData.warehouseFootprints = DUMBO_WAREHOUSE_FOOTPRINTS;
  group.userData.safeAnchor = DUMBO_SAFE_ANCHOR;
  group.userData.cameraTarget = DUMBO_FOCUS;
  parent.add(group); return group;
}

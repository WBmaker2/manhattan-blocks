import * as THREE from 'three';
import { projectLonLat, type MapPoint } from './geography';

/** High Line geometry uses the shared 25 m world unit.  The route deliberately
 * follows the built zig-zag corridor rather than a single north/south line. */
export const HIGH_LINE_ROUTE_LON_LAT = [
  [-74.0084, 40.7395], // Gansevoort Street
  [-74.0081, 40.7408],
  [-74.0075, 40.7421],
  [-74.0076, 40.7434],
  [-74.0068, 40.7448],
  [-74.0063, 40.7461],
  [-74.0051, 40.7472],
  [-74.0048, 40.7479], // Chelsea Market / 15th Street
  [-74.0042, 40.7492],
  [-74.0035, 40.7505],
  [-74.0037, 40.7517],
  [-74.0028, 40.7526],
  [-74.0020, 40.7535], // Hudson Yards / rail yards
] as const;

export const HIGH_LINE_ROUTE: readonly MapPoint[] = HIGH_LINE_ROUTE_LON_LAT.map(([lon, lat]) => projectLonLat(lon, lat));
export const HIGH_LINE_ROUTE_POINTS = HIGH_LINE_ROUTE;
export const HIGH_LINE_WIDTH = 0.42;
export const HIGH_LINE_CORRIDOR_HALF_WIDTH = HIGH_LINE_WIDTH / 2 + 0.09;
export const HIGH_LINE_GROUND_Y = 0.28;
export const HIGH_LINE_DECK_HEIGHT = 0.32;
export const HIGH_LINE_DECK_Y = HIGH_LINE_GROUND_Y + HIGH_LINE_DECK_HEIGHT;
export const HIGH_LINE_DECK_THICKNESS = 0.12;
export const HIGH_LINE_SAFE_ANCHOR = { x: HIGH_LINE_ROUTE[0][0] + 0.9, z: HIGH_LINE_ROUTE[0][1] + 0.55 } as const;
export const HIGH_LINE_FOCUS = { x: HIGH_LINE_ROUTE[6][0], y: HIGH_LINE_DECK_Y + 0.55, z: HIGH_LINE_ROUTE[6][1] } as const;
export const HIGH_LINE_ANCHOR = HIGH_LINE_SAFE_ANCHOR;
export const HIGH_LINE_FOCUS_TARGET = HIGH_LINE_FOCUS;

type RouteHit = { distance: number; segment: number; t: number };

function nearestRoutePoint(x: number, z: number): RouteHit {
  let best: RouteHit = { distance: Infinity, segment: 0, t: 0 };
  for (let index = 0; index < HIGH_LINE_ROUTE.length - 1; index += 1) {
    const [ax, az] = HIGH_LINE_ROUTE[index]; const [bx, bz] = HIGH_LINE_ROUTE[index + 1];
    const dx = bx - ax; const dz = bz - az; const lengthSq = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / lengthSq));
    const distance = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
    if (distance < best.distance) best = { distance, segment: index, t };
  }
  return best;
}

/** True when the player is on the narrow elevated deck/circulation corridor. */
export function isHighLineGround(x: number, z: number): boolean {
  return nearestRoutePoint(x, z).distance <= HIGH_LINE_CORRIDOR_HALF_WIDTH;
}

/** The corridor has a constant deck height in this stylised study. */
export function highLineGroundHeight(x: number, z: number): number {
  return isHighLineGround(x, z) ? HIGH_LINE_DECK_Y : Number.NEGATIVE_INFINITY;
}

/** Integrators should use this before generic building collision: the real
 * elevated route may pass through the source building-footprint envelope. */
export function isHighLineWalkable(x: number, z: number): boolean {
  return isHighLineGround(x, z);
}

export const isGround = isHighLineGround;
export const groundHeight = highLineGroundHeight;

const STEEL = new THREE.MeshStandardMaterial({ color: 0x46504b, roughness: 0.72, metalness: 0.7 });
const DARK_RAIL = new THREE.MeshStandardMaterial({ color: 0x26342f, roughness: 0.7, metalness: 0.65 });
const DECK = new THREE.MeshStandardMaterial({ color: 0x88735e, roughness: 0.92 });
const SOIL = new THREE.MeshStandardMaterial({ color: 0x4c3d2f, roughness: 1 });
const GREEN = new THREE.MeshStandardMaterial({ color: 0x617f50, roughness: 1 });
const FOLIAGE = new THREE.MeshStandardMaterial({ color: 0x7f9d5b, roughness: 0.95 });
const BENCH = new THREE.MeshStandardMaterial({ color: 0x906b4f, roughness: 0.84 });

function addBoxBetween(parent: THREE.Group, name: string, from: MapPoint, to: MapPoint, width: number, height: number, y: number, material: THREE.Material): void {
  const dx = to[0] - from[0]; const dz = to[1] - from[1]; const length = Math.hypot(dx, dz) || 1;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(length, height, width), material);
  mesh.name = name; mesh.position.set((from[0] + to[0]) / 2, y + height / 2, (from[1] + to[1]) / 2); mesh.rotation.y = -Math.atan2(dz, dx); mesh.castShadow = true; mesh.receiveShadow = true;
  parent.add(mesh);
}

function addTube(parent: THREE.Group, name: string, points: readonly MapPoint[], offset: number, y: number, radius: number, material: THREE.Material): void {
  const vectors: THREE.Vector3[] = [];
  for (let index = 0; index < points.length; index += 1) {
    const point = points[index]; const previous = points[Math.max(0, index - 1)]; const next = points[Math.min(points.length - 1, index + 1)];
    const dx = next[0] - previous[0]; const dz = next[1] - previous[1]; const length = Math.hypot(dx, dz) || 1;
    vectors.push(new THREE.Vector3(point[0] - dz / length * offset, y, point[1] + dx / length * offset));
  }
  const curve = new THREE.CatmullRomCurve3(vectors);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(8, points.length * 8), radius, 5, false), material);
  mesh.name = name; mesh.castShadow = true; parent.add(mesh);
}

function addColumns(parent: THREE.Group): void {
  const positions: THREE.Vector3[] = [];
  for (let index = 0; index < HIGH_LINE_ROUTE.length - 1; index += 1) {
    const [ax, az] = HIGH_LINE_ROUTE[index]; const [bx, bz] = HIGH_LINE_ROUTE[index + 1];
    const length = Math.hypot(bx - ax, bz - az); const count = Math.max(1, Math.ceil(length / 1.25));
    for (let step = 0; step < count; step += 1) {
      const t = step / count; const dx = bx - ax; const dz = bz - az; const segmentLength = Math.hypot(dx, dz) || 1;
      const normalX = -dz / segmentLength; const normalZ = dx / segmentLength;
      positions.push(new THREE.Vector3(ax + dx * t + normalX * 0.14, HIGH_LINE_GROUND_Y + (HIGH_LINE_DECK_Y - HIGH_LINE_GROUND_Y - 0.02) / 2, az + dz * t + normalZ * 0.14));
      positions.push(new THREE.Vector3(ax + dx * t - normalX * 0.14, HIGH_LINE_GROUND_Y + (HIGH_LINE_DECK_Y - HIGH_LINE_GROUND_Y - 0.02) / 2, az + dz * t - normalZ * 0.14));
    }
  }
  const mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.055, 0.07, HIGH_LINE_DECK_Y - HIGH_LINE_GROUND_Y - 0.02, 6), STEEL, positions.length);
  mesh.name = 'high-line-steel-support-columns'; mesh.castShadow = true;
  positions.forEach((position, index) => mesh.setMatrixAt(index, new THREE.Matrix4().makeTranslation(position.x, position.y, position.z)));
  mesh.instanceMatrix.needsUpdate = true; parent.add(mesh);
}

function addBedsAndPlants(parent: THREE.Group): void {
  const bedRecords: THREE.Matrix4[] = []; const plantPositions: THREE.Vector3[] = [];
  for (let index = 0; index < HIGH_LINE_ROUTE.length - 1; index += 1) {
    const [ax, az] = HIGH_LINE_ROUTE[index]; const [bx, bz] = HIGH_LINE_ROUTE[index + 1]; const dx = bx - ax; const dz = bz - az; const length = Math.hypot(dx, dz) || 1; const nx = -dz / length; const nz = dx / length;
    for (const side of [-1, 1]) {
      const center = new THREE.Vector3((ax + bx) / 2 + nx * side * 0.145, HIGH_LINE_DECK_Y + 0.045, (az + bz) / 2 + nz * side * 0.145);
      const matrix = new THREE.Matrix4().compose(center, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.atan2(dz, dx)), new THREE.Vector3(length, 0.09, 0.19));
      bedRecords.push(matrix);
      plantPositions.push(new THREE.Vector3(ax + dx * 0.36 + nx * side * 0.15, HIGH_LINE_DECK_Y + 0.15, az + dz * 0.36 + nz * side * 0.15));
    }
  }
  const beds = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), SOIL, bedRecords.length); beds.name = 'high-line-planted-beds'; bedRecords.forEach((matrix, index) => beds.setMatrixAt(index, matrix)); beds.instanceMatrix.needsUpdate = true; parent.add(beds);
  const foliage = new THREE.InstancedMesh(new THREE.ConeGeometry(0.10, 0.28, 6), FOLIAGE, plantPositions.length); foliage.name = 'high-line-planted-grasses'; plantPositions.forEach((position, index) => foliage.setMatrixAt(index, new THREE.Matrix4().makeTranslation(position.x, position.y, position.z))); foliage.instanceMatrix.needsUpdate = true; parent.add(foliage);
  const green = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.04, 1), GREEN, bedRecords.length); green.name = 'high-line-bed-groundcover'; bedRecords.forEach((matrix, index) => green.setMatrixAt(index, matrix)); green.instanceMatrix.needsUpdate = true; parent.add(green);
}

function addBenches(parent: THREE.Group): void {
  const seats: THREE.Matrix4[] = []; const legs: THREE.Matrix4[] = [];
  for (let index = 2; index < HIGH_LINE_ROUTE.length - 1; index += 3) {
    const [x, z] = HIGH_LINE_ROUTE[index]; const [px, pz] = HIGH_LINE_ROUTE[index - 1]; const angle = -Math.atan2(z - pz, x - px); const center = new THREE.Vector3(x, HIGH_LINE_DECK_Y + 0.20, z);
    seats.push(new THREE.Matrix4().compose(center, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle), new THREE.Vector3(0.44, 0.09, 0.16)));
    for (const side of [-1, 1]) legs.push(new THREE.Matrix4().compose(new THREE.Vector3(x + Math.cos(angle) * side * 0.14, HIGH_LINE_DECK_Y + 0.09, z + Math.sin(angle) * side * 0.14), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle), new THREE.Vector3(0.05, 0.18, 0.12)));
  }
  const seatMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), BENCH, seats.length); seatMesh.name = 'high-line-benches'; seats.forEach((matrix, index) => seatMesh.setMatrixAt(index, matrix)); seatMesh.instanceMatrix.needsUpdate = true; parent.add(seatMesh);
  const legMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), STEEL, legs.length); legMesh.name = 'high-line-bench-legs'; legs.forEach((matrix, index) => legMesh.setMatrixAt(index, matrix)); legMesh.instanceMatrix.needsUpdate = true; parent.add(legMesh);
}

function addStairs(parent: THREE.Group, name: string, point: MapPoint, direction: MapPoint): void {
  const dx = direction[0] - point[0]; const dz = direction[1] - point[1]; const length = Math.hypot(dx, dz) || 1; const ux = dx / length; const uz = dz / length;
  for (let index = 0; index < 6; index += 1) addBoxBetween(parent, `${name}-step-${index + 1}`, [point[0] + ux * index * 0.18, point[1] + uz * index * 0.18], [point[0] + ux * (index + 1) * 0.18, point[1] + uz * (index + 1) * 0.18], HIGH_LINE_WIDTH, 0.05 * (index + 1), HIGH_LINE_GROUND_Y + HIGH_LINE_DECK_HEIGHT - 0.05 * (index + 1), DECK);
}

/** Add the geographic High Line as a lightweight elevated corridor. */
export function addHighLine(parent: THREE.Group): THREE.Group {
  const group = new THREE.Group(); group.name = 'high-line-elevated-corridor';
  for (let index = 0; index < HIGH_LINE_ROUTE.length - 1; index += 1) addBoxBetween(group, `high-line-deck-segment-${index + 1}`, HIGH_LINE_ROUTE[index], HIGH_LINE_ROUTE[index + 1], HIGH_LINE_WIDTH, HIGH_LINE_DECK_THICKNESS, HIGH_LINE_DECK_Y - HIGH_LINE_DECK_THICKNESS, DECK);
  addTube(group, 'high-line-old-rail-left', HIGH_LINE_ROUTE, -0.10, HIGH_LINE_DECK_Y + 0.025, 0.018, DARK_RAIL);
  addTube(group, 'high-line-old-rail-right', HIGH_LINE_ROUTE, 0.10, HIGH_LINE_DECK_Y + 0.025, 0.018, DARK_RAIL);
  addTube(group, 'high-line-railing-left', HIGH_LINE_ROUTE, -HIGH_LINE_WIDTH / 2 + 0.025, HIGH_LINE_DECK_Y + 0.43, 0.018, STEEL);
  addTube(group, 'high-line-railing-right', HIGH_LINE_ROUTE, HIGH_LINE_WIDTH / 2 - 0.025, HIGH_LINE_DECK_Y + 0.43, 0.018, STEEL);
  addColumns(group); addBedsAndPlants(group); addBenches(group);
  const first = HIGH_LINE_ROUTE[0]; const second = HIGH_LINE_ROUTE[1];
  const last = HIGH_LINE_ROUTE[HIGH_LINE_ROUTE.length - 1]; const beforeLast = HIGH_LINE_ROUTE[HIGH_LINE_ROUTE.length - 2];
  addStairs(group, 'high-line-gansevoort-stairs', first, [first[0] + (first[0] - second[0]), first[1] + (first[1] - second[1])]);
  addStairs(group, 'high-line-hudson-yards-stairs', last, [last[0] + (last[0] - beforeLast[0]), last[1] + (last[1] - beforeLast[1])]);
  group.userData.highLineRoute = HIGH_LINE_ROUTE; group.userData.deckY = HIGH_LINE_DECK_Y; group.userData.isWalkableCorridor = isHighLineWalkable;
  parent.add(group); return group;
}

export const createHighLine = addHighLine;

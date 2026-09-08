import * as THREE from 'three';
import { projectLonLat, type MapPoint } from './geography';
import {
  CENTER, CENTRAL_PARK_FEATURES, GREAT_LAWN, HARLEM_MEER, PARK, PARK_BOUNDS, PARK_OPEN, PARK_PATHS,
  PARK_WATER, RESERVOIR, SHEEP_MEADOW, SOUTHERN_POND, THE_LAKE, pointInPolygon,
  type CentralParkFeatureMetadata,
} from './centralParkData';
export type { CentralParkFeatureMetadata, ParkFeatureId as CentralParkFeatureId } from './centralParkData';

/**
 * A compact, deliberately stylised Central Park scene. Coordinates stay in the
 * shared 25 m/map-unit projection so the module can be attached to any world
 * group without a local scale or origin adjustment.
 *
 * Sources for the named landmarks:
 * - https://centralparknyc.org/locations/bethesda-terrace
 * - https://centralparknyc.org/locations/bow-bridge-boat-landing
 */

/** Bounds of the detailed module in shared map units, useful to camera/QA code. */
export const CENTRAL_PARK_DETAIL_BOUNDS = PARK_BOUNDS;

/** Re-exported with a descriptive name for data and QA consumers. */
export const CENTRAL_PARK_FEATURE_METADATA = CENTRAL_PARK_FEATURES;

type ParkMaterials = {
  base: THREE.MeshStandardMaterial;
  water: THREE.MeshStandardMaterial;
  waterEdge: THREE.MeshStandardMaterial;
  lawn: THREE.MeshStandardMaterial;
  meadow: THREE.MeshStandardMaterial;
  path: THREE.MeshStandardMaterial;
  limestone: THREE.MeshStandardMaterial;
  limestoneLight: THREE.MeshStandardMaterial;
  bronze: THREE.MeshStandardMaterial;
  trunk: THREE.MeshStandardMaterial;
  foliage: THREE.MeshStandardMaterial;
  foliageLight: THREE.MeshStandardMaterial;
};

function makeMaterials(): ParkMaterials {
  return {
    base: new THREE.MeshStandardMaterial({ color: 0x50784d, roughness: 0.96 }),
    water: new THREE.MeshStandardMaterial({ color: 0x2d7780, roughness: 0.26, metalness: 0.16 }),
    waterEdge: new THREE.MeshStandardMaterial({ color: 0x5c8d82, roughness: 0.8 }),
    lawn: new THREE.MeshStandardMaterial({ color: 0x5f8b50, roughness: 0.96 }),
    meadow: new THREE.MeshStandardMaterial({ color: 0x739b58, roughness: 1 }),
    path: new THREE.MeshStandardMaterial({ color: 0xc5b287, roughness: 0.92 }),
    limestone: new THREE.MeshStandardMaterial({ color: 0xc9b99a, roughness: 0.82 }),
    limestoneLight: new THREE.MeshStandardMaterial({ color: 0xe4d6b9, roughness: 0.72 }),
    bronze: new THREE.MeshStandardMaterial({ color: 0x6b897b, roughness: 0.42, metalness: 0.42 }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x634a36, roughness: 1 }),
    foliage: new THREE.MeshStandardMaterial({ color: 0x356842, roughness: 1 }),
    foliageLight: new THREE.MeshStandardMaterial({ color: 0x568653, roughness: 1 }),
  };
}

function surfaceGeometry(points: readonly MapPoint[], y: number): THREE.BufferGeometry | undefined {
  if (points.length < 3) return undefined;
  const shape = points.map(([x, z]) => new THREE.Vector2(x, z));
  const triangles = THREE.ShapeUtils.triangulateShape(shape, []);
  if (!triangles.length) return undefined;
  const positions: number[] = [];
  for (const [a, b, c] of triangles) {
    const first = shape[a]; const second = shape[b]; const third = shape[c];
    const cross = (second.x - first.x) * (third.y - first.y) - (second.y - first.y) * (third.x - first.x);
    const order = cross < 0 ? [a, b, c] : [a, c, b];
    for (const index of order) positions.push(shape[index].x, y, shape[index].y);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function addSurface(parent: THREE.Group, name: string, points: readonly MapPoint[], y: number, material: THREE.Material): THREE.Mesh | undefined {
  const geometry = surfaceGeometry(points, y);
  if (!geometry) return undefined;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addOutline(parent: THREE.Group, name: string, points: readonly MapPoint[], y: number, material: THREE.Material): void {
  const line = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points.map(([x, z]) => new THREE.Vector3(x, y, z))), material);
  line.name = name;
  parent.add(line);
}

function ribbonGeometry(points: readonly MapPoint[], width: number, y: number): THREE.BufferGeometry {
  const vertices: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const [x1, z1] = points[i]; const [x2, z2] = points[i + 1];
    const dx = x2 - x1; const dz = z2 - z1; const length = Math.hypot(dx, dz) || 1;
    const nx = -dz / length * width / 2; const nz = dx / length * width / 2;
    const base = i * 4;
    vertices.push(x1 + nx, y, z1 + nz, x1 - nx, y, z1 - nz, x2 + nx, y, z2 + nz, x2 - nx, y, z2 - nz);
    indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function addPath(parent: THREE.Group, name: string, points: readonly MapPoint[], width: number, material: THREE.Material): void {
  const mesh = new THREE.Mesh(ribbonGeometry(points, width, 0.42), material);
  mesh.name = name;
  mesh.userData.pathWidth = width;
  mesh.receiveShadow = true;
  parent.add(mesh);
}

function distanceToSegment(point: MapPoint, a: MapPoint, b: MapPoint): number {
  const dx = b[0] - a[0]; const dz = b[1] - a[1]; const lengthSq = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / lengthSq));
  return Math.hypot(point[0] - (a[0] + dx * t), point[1] - (a[1] + dz * t));
}

function distanceToPaths(point: MapPoint, paths: readonly (readonly MapPoint[])[]): number {
  let closest = Infinity;
  for (const path of paths) for (let i = 0; i < path.length - 1; i += 1) closest = Math.min(closest, distanceToSegment(point, path[i], path[i + 1]));
  return closest;
}

function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 0x100000000; };
}

type TreePoint = { x: number; z: number; scale: number; seed: number };

function addTreeClusters(parent: THREE.Group, pathPoints: readonly (readonly MapPoint[])[]): number {
  const clusters: Array<{ center: MapPoint; radius: number; count: number; seed: number }> = [
    { center: [-18, -179], radius: 9.0, count: 118, seed: 13 }, { center: [8, -180], radius: 8.0, count: 118, seed: 29 },
    { center: [-19, -151], radius: 10.0, count: 140, seed: 47 }, { center: [8, -151], radius: 10.0, count: 140, seed: 71 },
    { center: [-20, -126], radius: 8.0, count: 105, seed: 89 }, { center: [8, -126], radius: 7.5, count: 105, seed: 107 },
    { center: [-19, -100], radius: 7.0, count: 96, seed: 131 }, { center: [10, -101], radius: 7.0, count: 96, seed: 163 },
    { center: [-19, -76], radius: 8.0, count: 120, seed: 181 }, { center: [9, -72], radius: 8.0, count: 120, seed: 193 },
    { center: [-19, -51], radius: 6.5, count: 90, seed: 211 }, { center: [6, -49], radius: 6.0, count: 90, seed: 223 },
  ];
  const trees: TreePoint[] = [];
  const clusterCounts: number[] = [];
  const forbidden = [...PARK_WATER, ...PARK_OPEN];
  for (const cluster of clusters) {
    const random = seeded(cluster.seed);
    let attempts = 0;
    let accepted = 0;
    while (attempts < cluster.count * 30 && accepted < cluster.count && trees.length < 1500) {
      attempts += 1;
      const angle = random() * Math.PI * 2;
      const radius = Math.sqrt(random()) * cluster.radius;
      const point: MapPoint = [cluster.center[0] + Math.cos(angle) * radius, cluster.center[1] + Math.sin(angle) * radius];
      if (!pointInPolygon(point, PARK) || forbidden.some((zone) => pointInPolygon(point, zone)) || distanceToPaths(point, pathPoints) < 0.52) continue;
      if (Math.hypot(point[0] - CENTER.bethesdaTerrace[0], point[1] - CENTER.bethesdaTerrace[1]) < 3.2) continue;
      if (trees.some((tree) => Math.hypot(point[0] - tree.x, point[1] - tree.z) < 0.52)) continue;
      trees.push({ x: point[0], z: point[1], scale: 0.78 + random() * 0.45, seed: cluster.seed + trees.length });
      accepted += 1;
    }
    clusterCounts.push(accepted);
  }

  const mallRows: TreePoint[] = [];
  const mallRandom = seeded(211);
  for (let index = 0; index < 13; index += 1) {
    const z = -46.5 - index * 1.75;
    for (const x of [-3.1, 0.9]) {
      const point: MapPoint = [x + (mallRandom() - 0.5) * 0.28, z];
      if (!pointInPolygon(point, PARK) || forbidden.some((zone) => pointInPolygon(point, zone)) || distanceToPaths(point, pathPoints) < 0.52) continue;
      if ([...trees, ...mallRows].some((tree) => Math.hypot(point[0] - tree.x, point[1] - tree.z) < 0.52)) continue;
      mallRows.push({ x: point[0], z: point[1], scale: 0.82 + mallRandom() * 0.28, seed: 300 + index });
    }
  }
  trees.push(...mallRows);
  if (trees.length < 500) throw new Error(`Central Park tree regression: expected at least 500 trees, got ${trees.length}`);

  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.055, 0.075, 0.72, 6), parent.userData.materials.trunk as THREE.Material, trees.length);
  const canopy = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.34, 1), parent.userData.materials.foliage as THREE.Material, trees.length);
  trunk.name = 'central-park-deciduous-tree-trunks'; canopy.name = 'central-park-deciduous-tree-canopies';
  trunk.castShadow = true; canopy.castShadow = true;
  const matrix = new THREE.Matrix4();
  trees.forEach((tree, index) => {
    const s = tree.scale;
    matrix.makeScale(s, s, s); matrix.setPosition(tree.x, 0.74 * s, tree.z); trunk.setMatrixAt(index, matrix);
    matrix.makeScale(s, s, s); matrix.setPosition(tree.x, 1.25 * s, tree.z); canopy.setMatrixAt(index, matrix);
  });
  trunk.instanceMatrix.needsUpdate = true; canopy.instanceMatrix.needsUpdate = true;
  parent.add(trunk, canopy);
  parent.userData.treeCount = trees.length;
  parent.userData.treeClusterCounts = clusterCounts;
  return trees.length;
}

function addBox(parent: THREE.Group, name: string, x: number, y: number, z: number, width: number, height: number, depth: number, material: THREE.Material, rotationY = 0): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.name = name; mesh.position.set(x, y + height / 2, z); mesh.rotation.y = rotationY; mesh.castShadow = true; mesh.receiveShadow = true;
  parent.add(mesh); return mesh;
}

function addCylinder(parent: THREE.Group, name: string, x: number, y: number, z: number, radius: number, height: number, material: THREE.Material, segments = 16): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, segments), material);
  mesh.name = name; mesh.position.set(x, y + height / 2, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}

function addBridgeSegment(parent: THREE.Group, name: string, from: THREE.Vector3, to: THREE.Vector3, width: number, height: number, material: THREE.Material): void {
  const dx = to.x - from.x; const dz = to.z - from.z; const length = Math.hypot(dx, dz) || 1;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(length, height, width), material);
  mesh.name = name; mesh.position.set((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2); mesh.rotation.y = -Math.atan2(dz, dx); mesh.castShadow = true; parent.add(mesh);
}

function addBowBridge(parent: THREE.Group, materials: ParkMaterials): void {
  const group = new THREE.Group(); group.name = 'central-park-bow-bridge'; group.userData.featureId = 'bow-bridge'; parent.add(group);
  const [west, east] = [projectLonLat(-73.9727, 40.7761), projectLonLat(-73.9710, 40.7757)];
  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= 10; i += 1) {
    const t = i / 10; points.push(new THREE.Vector3(west[0] + (east[0] - west[0]) * t, 0.48 + Math.sin(t * Math.PI) * 0.22, west[1] + (east[1] - west[1]) * t));
  }
  for (let i = 0; i < points.length - 1; i += 1) addBridgeSegment(group, `bow-bridge-deck-${i}`, points[i], points[i + 1], 0.52, 0.11, materials.bronze);
  const dx = east[0] - west[0]; const dz = east[1] - west[1]; const length = Math.hypot(dx, dz) || 1;
  const nx = -dz / length; const nz = dx / length;
  for (const side of [-1, 1]) {
    const railPoints = points.map((point) => new THREE.Vector3(point.x + nx * side * 0.28, point.y + 0.46, point.z + nz * side * 0.28));
    const rail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPoints), 24, 0.045, 6, false), materials.bronze);
    rail.name = `bow-bridge-railing-${side < 0 ? 'west' : 'east'}`; rail.castShadow = true; group.add(rail);
  }
  group.userData.spanUnits = length;
}

function addBethesdaTerrace(parent: THREE.Group, materials: ParkMaterials): void {
  const group = new THREE.Group(); group.name = 'central-park-bethesda-terrace'; group.userData.featureId = 'bethesda-terrace'; parent.add(group);
  const [x, z] = CENTER.bethesdaTerrace;
  addBox(group, 'bethesda-terrace-platform', x, 0.36, z, 4.6, 0.24, 2.4, materials.limestone);
  for (let index = 0; index < 6; index += 1) addBox(group, `bethesda-terrace-stair-${index}`, x, 0.32 - index * 0.026, z + 1.25 + index * 0.31, 4.0 - index * 0.12, 0.10, 0.27, materials.limestoneLight);
  for (const offset of [-1.75, -0.9, 0.9, 1.75]) addCylinder(group, 'bethesda-terrace-column', x + offset, 0.6, z - 0.76, 0.13, 1.3, materials.limestoneLight, 10);
  addBox(group, 'bethesda-terrace-arch-beam', x, 1.78, z - 0.76, 4.1, 0.24, 0.28, materials.limestoneLight);
  addCylinder(group, 'bethesda-fountain-basin', x, 0.38, z - 1.22, 1.05, 0.18, materials.limestoneLight, 24);
  addCylinder(group, 'bethesda-fountain-water', x, 0.57, z - 1.22, 0.82, 0.035, materials.water, 24);
  addCylinder(group, 'bethesda-fountain-pedestal', x, 0.60, z - 1.22, 0.22, 0.45, materials.limestoneLight, 12);
  addCylinder(group, 'bethesda-fountain-crown', x, 1.03, z - 1.22, 0.40, 0.10, materials.bronze, 16);
}

function addParkFixtures(parent: THREE.Group, materials: ParkMaterials): void {
  // A few low, repeated fixtures give scale to the paths without turning the park into clutter.
  const fixtures: Array<[number, number, string]> = [
    [-15.0, -52.0, '서쪽 산책로 벤치'], [-1.3, -72.0, '램블 벤치'], [8.6, -101.0, '그레이트 론 벤치'],
    [-12.8, -148.0, '북쪽 숲 벤치'], [8.2, -185.0, '할렘 미어 벤치'],
  ];
  fixtures.forEach(([x, z, label], index) => {
    const bench = addBox(parent, `central-park-bench-${index + 1}`, x, 0.38, z, 0.72, 0.12, 0.18, materials.limestone);
    bench.userData.label = label;
    addBox(parent, `central-park-bench-leg-${index + 1}`, x - 0.23, 0.28, z, 0.07, 0.12, 0.12, materials.bronze);
    addBox(parent, `central-park-bench-leg-${index + 1}-b`, x + 0.23, 0.28, z, 0.07, 0.12, 0.12, materials.bronze);
  });
  for (const [index, x, z] of [[0, -16, -118], [1, 11, -134], [2, -16, -91], [3, 12, -59]] as const) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), materials.limestone);
    rock.name = `central-park-rock-${index + 1}`; rock.position.set(x, 0.52, z); rock.scale.set(1.2, 0.65, 0.9); rock.castShadow = true; parent.add(rock);
  }
}

function addGreatLawnBallfields(parent: THREE.Group, materials: ParkMaterials): void {
  const [x, z] = CENTER.greatLawn;
  for (let index = 0; index < 3; index += 1) {
    const field = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.018, 32), materials.meadow);
    field.name = `central-park-great-lawn-ballfield-${index + 1}`;
    field.position.set(x - 3.7 + index * 3.7, 0.385, z + 1.4); field.scale.set(1.2, 1, 0.78); field.receiveShadow = true; parent.add(field);
  }
}

/** The detailed park's raised walking surface, kept above the shared city ground. */
export const CENTRAL_PARK_GROUND_HEIGHT = 0.36;
/** Dry, central walkable anchor for the broad destination camera. */
export const CENTRAL_PARK_SAFE_ANCHOR: MapPoint = [CENTER.greatLawn[0] - 1.8, CENTER.greatLawn[1] + 1.2];
export function isCentralParkGround(x: number, z: number): boolean {
  return pointInPolygon([x, z], PARK) && !PARK_WATER.some((zone) => pointInPolygon([x, z], zone));
}
export function isCentralParkDetail(x: number, z: number): boolean { return pointInPolygon([x, z], PARK); }
export function centralParkGroundHeight(x: number, z: number): number {
  return isCentralParkGround(x, z) ? CENTRAL_PARK_GROUND_HEIGHT : Number.NEGATIVE_INFINITY;
}

export function addCentralPark(root: THREE.Group): void {
  const group = new THREE.Group();
  group.name = 'central-park-detailed';
  const materials = makeMaterials();
  group.userData.materials = materials;
  group.userData.features = CENTRAL_PARK_FEATURES;
  group.userData.coordinateSystem = 'WGS84 projected with projectLonLat; 25 metres per world unit';
  root.add(group);

  addSurface(group, 'central-park-base', PARK, 0.35, materials.base);
  for (const [index, water] of PARK_WATER.entries()) {
    const id = ['reservoir', 'the-lake', 'harlem-meer', 'southern-pond'][index];
    addSurface(group, `central-park-${id}`, water, 0.39, materials.water);
    addOutline(group, `central-park-${id}-shoreline`, water, 0.405, materials.waterEdge);
  }
  addSurface(group, 'central-park-great-lawn', GREAT_LAWN, 0.372, materials.lawn);
  addSurface(group, 'central-park-sheep-meadow', SHEEP_MEADOW, 0.374, materials.meadow);
  PARK_PATHS.forEach((path, index) => addPath(group, `central-park-walking-loop-${index + 1}`, path, index < 2 ? 0.46 : 0.40, materials.path));
  group.userData.pathWidthUnits = 0.40;
  group.userData.pathCount = PARK_PATHS.length;

  addTreeClusters(group, PARK_PATHS);
  addGreatLawnBallfields(group, materials);
  addParkFixtures(group, materials);
  addBethesdaTerrace(group, materials);
  addBowBridge(group, materials);
}

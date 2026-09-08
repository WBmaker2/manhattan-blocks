import * as THREE from 'three';
import { createLandmarks } from './landmarkModels';
import { addCentralPark, centralParkGroundHeight, isCentralParkDetail, isCentralParkGround } from './centralPark';
import { addStatueOfLiberty, isLibertyGround, libertyGroundHeight, LIBERTY_COLLISION_FOOTPRINT } from './liberty';
import { addTimesSquare } from './timesSquare';
import { addCivicLandmarks, CIVIC_LANDMARK_FOOTPRINTS } from './civicLandmarks';
import { addHighLine, highLineGroundHeight, isHighLineGround } from './highLine';
import { addBrooklynBridge, brooklynBridgeGroundHeight, isBrooklynBridgeGround } from './brooklynBridge';
import { addManhattanBridge, manhattanBridgeGroundHeight, isManhattanBridgeGround } from './manhattanBridge';
import { addDumbo, DUMBO_WAREHOUSE_FOOTPRINTS, dumboGroundHeight, isDumboGround } from './dumbo';
import { projectLonLat, WORLD_BOUNDS } from './geography';
import {
  BRIDGES,
  BRIDGE_LANDING_EXTENSION,
  CONTEXT_RINGS,
  EXTERNAL_SHORE_POLYGONS,
  MANHATTAN_RINGS,
  PARKS,
  PIERS,
  createBuildingSpecs,
  groundHeight as baseGroundHeight,
  isGround as baseIsGround,
  isDedicatedModelReplacementFootprint,
  MANHATTAN_FOOTPRINT_SOURCE_COUNT,
  type BuildingSpec,
  type Footprint,
  type MapPoint,
} from './worldData';

export type { Footprint } from './worldData';
export type WorldBounds = { minX: number; maxX: number; minZ: number; maxZ: number };
export type WorldStats = { buildings: number; sourceBuildings: number; blocks: number; boundaryRings: number };
export type World = {
  group: THREE.Group;
  buildings: Footprint[];
  allBuildingFootprints: Footprint[];
  footprints: Footprint[];
  bounds: WorldBounds;
  stats: WorldStats;
  lights: THREE.Light[];
  isGround: (x: number, z: number) => boolean;
  groundHeight: (x: number, z: number) => number;
};

export function isGround(x: number, z: number): boolean { return isCentralParkGround(x, z) || isManhattanBridgeGround(x, z) || isBrooklynBridgeGround(x, z) || isHighLineGround(x, z) || isDumboGround(x, z) || baseIsGround(x, z) || isLibertyGround(x, z); }
export function groundHeight(x: number, z: number): number {
  const centralParkHeight = centralParkGroundHeight(x, z);
  if (Number.isFinite(centralParkHeight)) return centralParkHeight;
  const manhattanHeight = manhattanBridgeGroundHeight(x, z);
  if (Number.isFinite(manhattanHeight)) return manhattanHeight;
  const brooklynHeight = brooklynBridgeGroundHeight(x, z);
  if (Number.isFinite(brooklynHeight)) return brooklynHeight;
  const highLineHeight = highLineGroundHeight(x, z);
  if (Number.isFinite(highLineHeight)) return highLineHeight;
  const dumboHeight = dumboGroundHeight(x, z);
  if (Number.isFinite(dumboHeight)) return dumboHeight;
  const libertyHeight = libertyGroundHeight(x, z);
  return Number.isFinite(libertyHeight) ? libertyHeight : baseGroundHeight(x, z);
}

type Style = BuildingSpec['style'];
const BUILDING_MATERIALS: Record<Style, THREE.MeshStandardMaterial> = {
  limestone: new THREE.MeshStandardMaterial({ color: 0xc7b28d, roughness: 0.9 }),
  brick: new THREE.MeshStandardMaterial({ color: 0x995641, roughness: 0.94 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x426d7a, roughness: 0.28, metalness: 0.45 }),
};
const MATERIALS = {
  water: new THREE.MeshStandardMaterial({ color: 0x184b59, roughness: 0.7, metalness: 0.06 }),
  land: new THREE.MeshStandardMaterial({ color: 0xa8977d, roughness: 1 }),
  context: new THREE.MeshStandardMaterial({ color: 0x7d8b85, roughness: 1 }),
  park: new THREE.MeshStandardMaterial({ color: 0x4f794e, roughness: 0.96 }),
  bridge: new THREE.MeshStandardMaterial({ color: 0x978873, roughness: 0.74, metalness: 0.25 }),
  pier: new THREE.MeshStandardMaterial({ color: 0xb8a888, roughness: 0.86 }),
};

function surfaceGeometry(ring: readonly MapPoint[], y: number): THREE.BufferGeometry | undefined {
  if (ring.length < 3) return undefined;
  const points = ring.map(([x, z]) => new THREE.Vector2(x, z));
  const triangles = THREE.ShapeUtils.triangulateShape(points, []);
  if (!triangles.length) return undefined;
  const positions: number[] = [];
  for (const [a, b, c] of triangles) {
    const first = points[a]; const second = points[b]; const third = points[c];
    const crossY = (second.y - first.y) * (third.x - first.x) - (second.x - first.x) * (third.y - first.y);
    const order = crossY < 0 ? [a, c, b] : [a, b, c];
    for (const index of order) positions.push(points[index].x, y, points[index].y);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function addSurface(root: THREE.Group, ring: readonly MapPoint[], y: number, material: THREE.Material, name: string): void {
  const geometry = surfaceGeometry(ring, y);
  if (!geometry) return;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.receiveShadow = true;
  root.add(mesh);
}

function pushTriangle(target: number[], a: [number, number, number], b: [number, number, number], c: [number, number, number], normal: [number, number, number]): void {
  for (const point of [a, b, c]) target.push(...point, ...normal);
}

function footprintGeometry(buildings: readonly BuildingSpec[], style: Style): THREE.BufferGeometry {
  const positionsAndNormals: number[] = [];
  for (const building of buildings) {
    if (building.style !== style || building.polygon.length < 3) continue;
    const points = building.polygon;
    const base = 0.29;
    const top = base + building.h;
    const projected = points.map(([x, z]) => new THREE.Vector2(x, z));
    const triangles = THREE.ShapeUtils.triangulateShape(projected, []);
    for (const [ia, ib, ic] of triangles) {
      const a = points[ia]; const b = points[ib]; const c = points[ic];
      pushTriangle(positionsAndNormals, [a[0], top, a[1]], [c[0], top, c[1]], [b[0], top, b[1]], [0, 1, 0]);
    }
    const order = points;
    for (let i = 0; i < order.length; i += 1) {
      const a = order[i]; const b = order[(i + 1) % order.length];
      const dx = b[0] - a[0]; const dz = b[1] - a[1]; const length = Math.hypot(dx, dz) || 1;
      const normal: [number, number, number] = [dz / length, 0, -dx / length];
      pushTriangle(positionsAndNormals, [a[0], base, a[1]], [b[0], top, b[1]], [b[0], base, b[1]], normal);
      pushTriangle(positionsAndNormals, [a[0], base, a[1]], [a[0], top, a[1]], [b[0], top, b[1]], normal);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positionsAndNormals.filter((_, index) => index % 6 < 3), 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(positionsAndNormals.filter((_, index) => index % 6 >= 3), 3));
  geometry.computeBoundingSphere();
  return geometry;
}

function addBuildingMeshes(root: THREE.Group, buildings: readonly BuildingSpec[]): void {
  for (const style of ['limestone', 'brick', 'glass'] as const) {
    const geometry = footprintGeometry(buildings, style);
    if (!geometry.getAttribute('position').count) { geometry.dispose(); continue; }
    const mesh = new THREE.Mesh(geometry, BUILDING_MATERIALS[style]);
    mesh.name = `actual-building-footprints-${style}`;
    mesh.castShadow = true; mesh.receiveShadow = true;
    root.add(mesh);
  }
}

function addContext(root: THREE.Group): void {
  for (const ring of MANHATTAN_RINGS) addSurface(root, ring.points, 0.22, MATERIALS.land, 'manhattan-coastline');
  for (const ring of CONTEXT_RINGS) addSurface(root, ring.points, 0.18, MATERIALS.context, 'nyc-context-shore');
  for (const ring of EXTERNAL_SHORE_POLYGONS) addSurface(root, ring, 0.18, MATERIALS.context, 'new-jersey-context-shore');
  for (const park of PARKS.slice(1)) addSurface(root, park.corners, 0.34, MATERIALS.park, 'battery-park');
}

function addBoxBetween(root: THREE.Group, name: string, from: MapPoint, to: MapPoint, width: number, height: number, y: number): void {
  const dx = to[0] - from[0]; const dz = to[1] - from[1]; const length = Math.hypot(dx, dz) || 1;
  const ux = dx / length; const uz = dz / length;
  const extendedFrom: MapPoint = [from[0] - ux * BRIDGE_LANDING_EXTENSION, from[1] - uz * BRIDGE_LANDING_EXTENSION];
  const extendedTo: MapPoint = [to[0] + ux * BRIDGE_LANDING_EXTENSION, to[1] + uz * BRIDGE_LANDING_EXTENSION];
  const ex = extendedTo[0] - extendedFrom[0]; const ez = extendedTo[1] - extendedFrom[1]; const extendedLength = Math.hypot(ex, ez);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(extendedLength, height, width), MATERIALS.bridge);
  mesh.name = name; mesh.position.set((extendedFrom[0] + extendedTo[0]) / 2, y + height / 2, (extendedFrom[1] + extendedTo[1]) / 2); mesh.rotation.y = -Math.atan2(ez, ex); mesh.castShadow = true; root.add(mesh);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(extendedLength, 0.18, 0.12), MATERIALS.bridge);
  rail.name = `${name}-rail`; rail.position.set(mesh.position.x, y + height + 0.45, mesh.position.z); rail.rotation.y = mesh.rotation.y; root.add(rail);
}

function addBridgeTowers(root: THREE.Group, id: string, from: MapPoint, to: MapPoint, width: number, y: number): void {
  if (!['george-washington', 'manhattan', 'brooklyn', 'williamsburg'].includes(id)) return;
  const dx = to[0] - from[0]; const dz = to[1] - from[1]; const length = Math.hypot(dx, dz) || 1;
  const normalX = -dz / length; const normalZ = dx / length;
  const towerHeight = id === 'george-washington' ? 3.2 : 2.7;
  const towerTs = [0.24, 0.76];
  const towerPoints: THREE.Vector3[][] = [[], []];
  for (const t of towerTs) {
    const cx = from[0] + dx * t; const cz = from[1] + dz * t;
    for (let side = 0; side < 2; side += 1) {
      const offset = (side ? 1 : -1) * width * 0.34;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(0.34, towerHeight, 0.34), MATERIALS.bridge);
      tower.name = `${id}-bridge-tower`; tower.position.set(cx + normalX * offset, y + towerHeight / 2, cz + normalZ * offset); tower.castShadow = true; root.add(tower);
      towerPoints[side].push(new THREE.Vector3(tower.position.x, y + towerHeight, tower.position.z));
    }
  }
  for (const side of [0, 1]) {
    const midpoint = new THREE.Vector3((towerPoints[side][0].x + towerPoints[side][1].x) / 2, y + towerHeight * 0.48, (towerPoints[side][0].z + towerPoints[side][1].z) / 2);
    const curve = new THREE.CatmullRomCurve3([towerPoints[side][0], midpoint, towerPoints[side][1]]);
    const cable = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(14)), new THREE.LineBasicMaterial({ color: 0x675f54 }));
    cable.name = `${id}-bridge-cable`; root.add(cable);
  }
}

function addInfrastructure(root: THREE.Group): void {
  for (const bridge of BRIDGES) {
    if (bridge.id === 'brooklyn' || bridge.id === 'manhattan') continue;
    addBoxBetween(root, `bridge-${bridge.id}`, bridge.from, bridge.to, bridge.width, 0.42, bridge.y); addBridgeTowers(root, bridge.id, bridge.from, bridge.to, bridge.width, bridge.y);
  }
  for (const [lon, lat, length, width] of PIERS) {
    const [x, z] = projectLonLat(lon, lat);
    const pier = new THREE.Mesh(new THREE.BoxGeometry(width, 0.22, length), MATERIALS.pier);
    pier.name = 'west-side-pier'; pier.position.set(x, 0.48, z); pier.castShadow = true; root.add(pier);
  }
}

function addWater(root: THREE.Group): void {
  const width = WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX + 120; const depth = WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ + 120;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), MATERIALS.water);
  water.name = 'hudson-east-river-water'; water.rotation.x = -Math.PI / 2; water.position.set((WORLD_BOUNDS.minX + WORLD_BOUNDS.maxX) / 2, -0.08, (WORLD_BOUNDS.minZ + WORLD_BOUNDS.maxZ) / 2); water.receiveShadow = true; root.add(water);
}

function addLights(): THREE.Light[] {
  const sky = new THREE.HemisphereLight(0xffe8bd, 0x153d47, 2.05);
  const sun = new THREE.DirectionalLight(0xffd7a3, 3.4); sun.position.set(-160, 260, 190); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = -260; sun.shadow.camera.right = 260; sun.shadow.camera.top = 420; sun.shadow.camera.bottom = -420;
  return [sky, sun];
}

export function createWorld(): World {
  const root = new THREE.Group(); root.name = 'full-manhattan-world';
  addWater(root); addContext(root); addCentralPark(root); addStatueOfLiberty(root); addTimesSquare(root); addCivicLandmarks(root); addHighLine(root); addBrooklynBridge(root); addManhattanBridge(root); addDumbo(root); addInfrastructure(root);
  const buildings = createBuildingSpecs().filter((building) => !isDedicatedModelReplacementFootprint(building) && !isCentralParkDetail(building.x, building.z)); addBuildingMeshes(root, buildings);
  const landmarkGroup = createLandmarks({ project: (longitude, latitude) => { const [x, z] = projectLonLat(longitude, latitude); return { x, z }; } });
  landmarkGroup.position.y = 0.28;
  root.add(landmarkGroup);
  const landmarkFootprints = (landmarkGroup.userData.footprints ?? []) as Footprint[];
  const timesSquareFootprints = ((root.userData.timesSquareFootprints ?? []) as Footprint[]);
  timesSquareFootprints.forEach((footprint) => { footprint.h += 0.28; });
  const civicFootprints = CIVIC_LANDMARK_FOOTPRINTS as readonly Footprint[];
  const dumboFootprints = DUMBO_WAREHOUSE_FOOTPRINTS as readonly Footprint[];
  const allBuildingFootprints = [...buildings, ...landmarkFootprints, ...timesSquareFootprints, ...civicFootprints, LIBERTY_COLLISION_FOOTPRINT, ...dumboFootprints];
  return {
    group: root, buildings: allBuildingFootprints, allBuildingFootprints, footprints: allBuildingFootprints,
    bounds: { ...WORLD_BOUNDS }, stats: { buildings: allBuildingFootprints.length, sourceBuildings: MANHATTAN_FOOTPRINT_SOURCE_COUNT, blocks: 8, boundaryRings: MANHATTAN_RINGS.length + CONTEXT_RINGS.length },
    lights: addLights(), isGround, groundHeight,
  };
}

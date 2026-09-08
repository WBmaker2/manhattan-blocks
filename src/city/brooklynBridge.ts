import * as THREE from 'three';
import { projectLonLat, type MapPoint } from './geography';

export const BROOKLYN_BRIDGE_FROM = projectLonLat(-74.0000, 40.7100);
export const BROOKLYN_BRIDGE_TO = projectLonLat(-73.9893, 40.7033);
export const BROOKLYN_BRIDGE_ENDPOINTS = { from: BROOKLYN_BRIDGE_FROM, to: BROOKLYN_BRIDGE_TO } as const;
/** Approximate 30 m deck width at the shared 25 m/world-unit scale. */
export const BROOKLYN_BRIDGE_WIDTH = 1.2;
export const BROOKLYN_BRIDGE_WALK_WIDTH = BROOKLYN_BRIDGE_WIDTH * 0.42;
export const BROOKLYN_BRIDGE_LANDING_EXTENSION = 12;
export const BROOKLYN_BRIDGE_GROUND_Y = 0.28;
export const BROOKLYN_BRIDGE_ROADBED_TOP = 1.60;
export const BROOKLYN_BRIDGE_WALK_TOP = 1.78;
export const BROOKLYN_BRIDGE_TOWER_HEIGHT = 3.36;
export const BROOKLYN_BRIDGE_TOWER_BASE_Y = 0.28;
export const BROOKLYN_BRIDGE_SAFE_ANCHOR = { x: BROOKLYN_BRIDGE_FROM[0] - 3.0, z: BROOKLYN_BRIDGE_FROM[1] + 1.6 } as const;
export const BROOKLYN_BRIDGE_FOCUS = { x: (BROOKLYN_BRIDGE_FROM[0] + BROOKLYN_BRIDGE_TO[0]) / 2, y: 2.15, z: (BROOKLYN_BRIDGE_FROM[1] + BROOKLYN_BRIDGE_TO[1]) / 2 } as const;
export const BROOKLYN_BRIDGE_ANCHOR = BROOKLYN_BRIDGE_SAFE_ANCHOR;
export const BROOKLYN_BRIDGE_FOCUS_TARGET = BROOKLYN_BRIDGE_FOCUS;

export type BrooklynBridgeSpec = {
  id: 'brooklyn';
  from: MapPoint;
  to: MapPoint;
  width: number;
  landingExtension: number;
  roadbedTop: number;
  towerHeight: number;
};

export const BROOKLYN_BRIDGE_SPEC: BrooklynBridgeSpec = {
  id: 'brooklyn', from: BROOKLYN_BRIDGE_FROM, to: BROOKLYN_BRIDGE_TO, width: BROOKLYN_BRIDGE_WIDTH,
  landingExtension: BROOKLYN_BRIDGE_LANDING_EXTENSION, roadbedTop: BROOKLYN_BRIDGE_ROADBED_TOP, towerHeight: BROOKLYN_BRIDGE_TOWER_HEIGHT,
};

function bridgeVector(): { dx: number; dz: number; length: number; ux: number; uz: number; nx: number; nz: number } {
  const dx = BROOKLYN_BRIDGE_TO[0] - BROOKLYN_BRIDGE_FROM[0]; const dz = BROOKLYN_BRIDGE_TO[1] - BROOKLYN_BRIDGE_FROM[1]; const length = Math.hypot(dx, dz) || 1;
  return { dx, dz, length, ux: dx / length, uz: dz / length, nx: -dz / length, nz: dx / length };
}

function bridgeParameter(x: number, z: number): { t: number; distance: number } {
  const { dx, dz, length } = bridgeVector(); const lengthSq = length * length;
  const t = ((x - BROOKLYN_BRIDGE_FROM[0]) * dx + (z - BROOKLYN_BRIDGE_FROM[1]) * dz) / lengthSq;
  const clamped = Math.max(-BROOKLYN_BRIDGE_LANDING_EXTENSION / length, Math.min(1 + BROOKLYN_BRIDGE_LANDING_EXTENSION / length, t));
  const nearestX = BROOKLYN_BRIDGE_FROM[0] + dx * clamped; const nearestZ = BROOKLYN_BRIDGE_FROM[1] + dz * clamped;
  return { t, distance: Math.hypot(x - nearestX, z - nearestZ) };
}

export function isBrooklynBridgeGround(x: number, z: number): boolean {
  return bridgeParameter(x, z).distance <= BROOKLYN_BRIDGE_WIDTH / 2 + 0.12;
}

/** Interpolates the 12u land extensions up to the 1.60u roadbed and back down. */
export function brooklynBridgeGroundHeight(x: number, z: number): number {
  const { t, distance } = bridgeParameter(x, z); if (!isBrooklynBridgeGround(x, z)) return Number.NEGATIVE_INFINITY;
  const extensionT = BROOKLYN_BRIDGE_LANDING_EXTENSION / bridgeVector().length;
  if (t < 0) return BROOKLYN_BRIDGE_GROUND_Y + Math.max(0, (t + extensionT) / extensionT) * (BROOKLYN_BRIDGE_ROADBED_TOP - BROOKLYN_BRIDGE_GROUND_Y);
  if (t > 1) return BROOKLYN_BRIDGE_GROUND_Y + Math.max(0, (1 + extensionT - t) / extensionT) * (BROOKLYN_BRIDGE_ROADBED_TOP - BROOKLYN_BRIDGE_GROUND_Y);
  if (distance <= BROOKLYN_BRIDGE_WALK_WIDTH / 2) return BROOKLYN_BRIDGE_WALK_TOP;
  return BROOKLYN_BRIDGE_ROADBED_TOP;
}

export const isGround = isBrooklynBridgeGround;
export const groundHeight = brooklynBridgeGroundHeight;

const MASONRY = new THREE.MeshStandardMaterial({ color: 0xb9a27d, roughness: 0.9 });
const MASONRY_LIGHT = new THREE.MeshStandardMaterial({ color: 0xd6c39d, roughness: 0.82 });
const STEEL = new THREE.MeshStandardMaterial({ color: 0x4c514b, roughness: 0.54, metalness: 0.72 });
const ROAD = new THREE.MeshStandardMaterial({ color: 0x5b5449, roughness: 0.96 });
const WALK = new THREE.MeshStandardMaterial({ color: 0x927b5b, roughness: 0.9 });

function addOrientedBox(parent: THREE.Group, name: string, from: MapPoint, to: MapPoint, width: number, height: number, baseY: number, material: THREE.Material): void {
  const dx = to[0] - from[0]; const dz = to[1] - from[1]; const length = Math.hypot(dx, dz) || 1; const mesh = new THREE.Mesh(new THREE.BoxGeometry(length, height, width), material);
  mesh.name = name; mesh.position.set((from[0] + to[0]) / 2, baseY + height / 2, (from[1] + to[1]) / 2); mesh.rotation.y = -Math.atan2(dz, dx); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh);
}

function pointAt(t: number, side = 0, y = BROOKLYN_BRIDGE_ROADBED_TOP): THREE.Vector3 {
  const { nx, nz } = bridgeVector(); return new THREE.Vector3(BROOKLYN_BRIDGE_FROM[0] + (BROOKLYN_BRIDGE_TO[0] - BROOKLYN_BRIDGE_FROM[0]) * t + nx * side, y, BROOKLYN_BRIDGE_FROM[1] + (BROOKLYN_BRIDGE_TO[1] - BROOKLYN_BRIDGE_FROM[1]) * t + nz * side);
}

function addCylinderBetween(parent: THREE.Group, name: string, from: THREE.Vector3, to: THREE.Vector3, radius: number, material: THREE.Material): void {
  const delta = new THREE.Vector3().subVectors(to, from); const length = delta.length(); if (length < 0.001) return;
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 7), material); mesh.name = name; mesh.position.copy(from).add(to).multiplyScalar(0.5); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize()); mesh.castShadow = true; parent.add(mesh);
}

function createPointedTowerGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape(); const halfWidth = BROOKLYN_BRIDGE_WIDTH * 0.46; const height = BROOKLYN_BRIDGE_TOWER_HEIGHT;
  shape.moveTo(-halfWidth, 0); shape.lineTo(halfWidth, 0); shape.lineTo(halfWidth, height); shape.lineTo(-halfWidth, height); shape.closePath();
  for (const center of [-0.24, 0.24]) {
    const hole = new THREE.Path(); const half = 0.16; const spring = 1.95; const apex = 2.72;
    hole.moveTo(center - half, 0.58); hole.lineTo(center - half, spring); hole.quadraticCurveTo(center - half * 0.72, 2.42, center, apex); hole.quadraticCurveTo(center + half * 0.72, 2.42, center + half, spring); hole.lineTo(center + half, 0.58); hole.lineTo(center - half, 0.58); hole.closePath(); shape.holes.push(hole);
  }
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 1.08, bevelEnabled: false, curveSegments: 5 }); geometry.translate(0, 0, -0.54); geometry.computeVertexNormals(); return geometry;
}

function addTowers(parent: THREE.Group): void {
  const { nx, nz } = bridgeVector(); const rotation = Math.PI / 2 - Math.atan2(BROOKLYN_BRIDGE_TO[1] - BROOKLYN_BRIDGE_FROM[1], BROOKLYN_BRIDGE_TO[0] - BROOKLYN_BRIDGE_FROM[0]);
  for (const [towerIndex, t] of [[1, 0.25], [2, 0.75]] as const) {
    const center = pointAt(t); const tower = new THREE.Mesh(createPointedTowerGeometry(), MASONRY); tower.name = `brooklyn-bridge-masonry-tower-${towerIndex}`; tower.position.set(center.x, BROOKLYN_BRIDGE_TOWER_BASE_Y, center.z); tower.rotation.y = rotation; tower.castShadow = true; tower.receiveShadow = true; parent.add(tower);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(BROOKLYN_BRIDGE_WIDTH * 0.98, 0.14, 1.20), MASONRY_LIGHT); cap.name = `brooklyn-bridge-tower-cap-${towerIndex}`; cap.position.set(center.x, BROOKLYN_BRIDGE_TOWER_BASE_Y + BROOKLYN_BRIDGE_TOWER_HEIGHT + 0.07, center.z); cap.rotation.y = rotation; cap.castShadow = true; parent.add(cap);
    for (const side of [-1, 1]) {
      const buttress = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.95, 1.30), MASONRY_LIGHT); buttress.name = `brooklyn-bridge-tower-${towerIndex}-buttress-${side}`; buttress.position.set(center.x + nx * side * BROOKLYN_BRIDGE_WIDTH * 0.47, BROOKLYN_BRIDGE_TOWER_BASE_Y + 1.47, center.z + nz * side * BROOKLYN_BRIDGE_WIDTH * 0.47); buttress.rotation.y = rotation; buttress.castShadow = true; parent.add(buttress);
    }
  }
}

function addSuspensionSystem(parent: THREE.Group): void {
  const towerTop = BROOKLYN_BRIDGE_TOWER_BASE_Y + BROOKLYN_BRIDGE_TOWER_HEIGHT - 0.08; const towerTs = [0.25, 0.75];
  for (const side of [-BROOKLYN_BRIDGE_WIDTH * 0.39, BROOKLYN_BRIDGE_WIDTH * 0.39]) {
    const points: THREE.Vector3[] = [];
    for (let index = 0; index <= 24; index += 1) {
      const t = index / 24; let y: number;
      if (t <= towerTs[0]) y = BROOKLYN_BRIDGE_ROADBED_TOP + 0.22 + (towerTop - BROOKLYN_BRIDGE_ROADBED_TOP - 0.22) * t / towerTs[0];
      else if (t <= towerTs[1]) y = towerTop - 1.06 * Math.sin(Math.PI * (t - towerTs[0]) / (towerTs[1] - towerTs[0]));
      else y = towerTop - (towerTop - BROOKLYN_BRIDGE_ROADBED_TOP - 0.22) * (1 - t) / (1 - towerTs[1]);
      points.push(pointAt(t, side, y));
    }
    const curve = new THREE.CatmullRomCurve3(points); const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 72, 0.035, 6, false), STEEL); cable.name = `brooklyn-bridge-main-cable-${side < 0 ? 'left' : 'right'}`; cable.castShadow = true; parent.add(cable);
    for (let index = 3; index < 22; index += 3) {
      const t = index / 24; const cablePoint = points[index]; addCylinderBetween(parent, `brooklyn-bridge-hanger-${side < 0 ? 'left' : 'right'}-${index}`, pointAt(t, side, BROOKLYN_BRIDGE_ROADBED_TOP + 0.04), cablePoint, 0.012, STEEL);
    }
    for (const towerT of towerTs) for (const t of [towerT - 0.08, towerT + 0.08]) addCylinderBetween(parent, `brooklyn-bridge-diagonal-stay-${side}-${t}`, pointAt(towerT, side, towerTop), pointAt(t, side, BROOKLYN_BRIDGE_ROADBED_TOP + 0.04), 0.018, STEEL);
  }
}

function addTrusses(parent: THREE.Group): void {
  const { nx, nz } = bridgeVector();
  for (let index = 0; index < 14; index += 1) {
    const t0 = index / 14; const t1 = (index + 1) / 14;
    for (const side of [-BROOKLYN_BRIDGE_WIDTH * 0.46, BROOKLYN_BRIDGE_WIDTH * 0.46]) {
      const a = new THREE.Vector3(pointAt(t0, side, BROOKLYN_BRIDGE_ROADBED_TOP - 0.24).x, BROOKLYN_BRIDGE_ROADBED_TOP - 0.24, pointAt(t0, side, BROOKLYN_BRIDGE_ROADBED_TOP - 0.24).z);
      const b = new THREE.Vector3(pointAt(t1, side, BROOKLYN_BRIDGE_ROADBED_TOP - 0.24).x, BROOKLYN_BRIDGE_ROADBED_TOP - 0.24, pointAt(t1, side, BROOKLYN_BRIDGE_ROADBED_TOP - 0.24).z);
      addCylinderBetween(parent, `brooklyn-bridge-underdeck-truss-${index}-${side}`, a, b, 0.025, STEEL);
      void nx; void nz;
    }
  }
}

function addLandingRamps(parent: THREE.Group): void {
  const { ux, uz } = bridgeVector();
  for (const direction of [-1, 1]) {
    const endpoint = direction < 0 ? BROOKLYN_BRIDGE_FROM : BROOKLYN_BRIDGE_TO; const low: MapPoint = [endpoint[0] + ux * direction * BROOKLYN_BRIDGE_LANDING_EXTENSION, endpoint[1] + uz * direction * BROOKLYN_BRIDGE_LANDING_EXTENSION];
    const steps = 6;
    for (let index = 0; index < steps; index += 1) {
      const aT = index / steps; const bT = (index + 1) / steps; const a: MapPoint = [low[0] + (endpoint[0] - low[0]) * aT, low[1] + (endpoint[1] - low[1]) * aT]; const b: MapPoint = [low[0] + (endpoint[0] - low[0]) * bT, low[1] + (endpoint[1] - low[1]) * bT];
      addOrientedBox(parent, `brooklyn-bridge-landing-ramp-${direction < 0 ? 'west' : 'east'}-${index + 1}`, a, b, BROOKLYN_BRIDGE_WIDTH, 0.18, BROOKLYN_BRIDGE_GROUND_Y + (BROOKLYN_BRIDGE_ROADBED_TOP - BROOKLYN_BRIDGE_GROUND_Y) * bT, ROAD);
    }
  }
}

/** Add the dedicated Brooklyn Bridge model. Integration should omit the
 * generic `brooklyn` BRIDGES deck so this geometry owns the span. */
export function addBrooklynBridge(parent: THREE.Group): THREE.Group {
  const group = new THREE.Group(); group.name = 'brooklyn-bridge-dedicated';
  addOrientedBox(group, 'brooklyn-bridge-roadbed', BROOKLYN_BRIDGE_FROM, BROOKLYN_BRIDGE_TO, BROOKLYN_BRIDGE_WIDTH, 0.22, BROOKLYN_BRIDGE_ROADBED_TOP - 0.22, ROAD);
  addOrientedBox(group, 'brooklyn-bridge-raised-central-walk', BROOKLYN_BRIDGE_FROM, BROOKLYN_BRIDGE_TO, BROOKLYN_BRIDGE_WIDTH * 0.42, 0.18, BROOKLYN_BRIDGE_ROADBED_TOP, WALK);
  addTowers(group); addSuspensionSystem(group); addTrusses(group); addLandingRamps(group);
  group.userData.from = BROOKLYN_BRIDGE_FROM; group.userData.to = BROOKLYN_BRIDGE_TO; group.userData.roadbedTop = BROOKLYN_BRIDGE_ROADBED_TOP; group.userData.groundHeight = brooklynBridgeGroundHeight; group.userData.isGround = isBrooklynBridgeGround;
  parent.add(group); return group;
}

export const createBrooklynBridge = addBrooklynBridge;

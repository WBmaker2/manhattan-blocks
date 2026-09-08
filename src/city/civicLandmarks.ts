import * as THREE from 'three';
import { projectLonLat, type MapPoint } from './geography';

/**
 * The two civic studies in this module use the same 25 m/map-unit projection
 * as the rest of the city.  Local +Z is geographic south, so the public
 * facades remain south-facing after the map's 29 degree rotation.
 */
export const CIVIC_LANDMARK_UNIT_METERS = 25;
export const CIVIC_LANDMARK_GROUND_Y = 0.28;
export const SOUTH_FACADE_HEADING = 29 * Math.PI / 180;
/** World-space unit vector pointing out from each south-facing facade. */
export const SOUTH_FACADE_FRONT_VECTOR = Object.freeze({ x: Math.sin(SOUTH_FACADE_HEADING), y: 0, z: Math.cos(SOUTH_FACADE_HEADING) });

/** Recommended camera offsets are expressed in local 25 m/map units. */
export const ROCKEFELLER_RECOMMENDED_CAMERA_OFFSET_LOCAL = Object.freeze({ x: 0, y: 1.65, z: 25 });
export const GRAND_CENTRAL_RECOMMENDED_CAMERA_OFFSET_LOCAL = Object.freeze({ x: 0, y: 1.65, z: 11 });

export type CivicLandmarkId = 'rockefeller-center' | 'grand-central-terminal';
export type CivicFootprint = {
  id: CivicLandmarkId;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  rotationY: number;
  polygon: readonly (readonly [number, number])[];
};
export type CivicExclusionBox = CivicFootprint & { purpose: 'dedicated-landmark' };
export type CivicViewRecommendation = {
  safe: { x: number; y: number; z: number };
  focus: { x: number; y: number; z: number };
  label: string;
  approach: 'south-facade';
};
export type CivicLandmarkMetadata = {
  id: CivicLandmarkId;
  name: string;
  longitude: number;
  latitude: number;
  position: MapPoint;
  facadeHeadingRadians: number;
  facadeFrontVector: { x: number; y: number; z: number };
  recommendedCameraOffsetLocal: { x: number; y: number; z: number };
  roofHeightMeters: number;
  tipHeightMeters: number;
  roofHeightUnits: number;
  tipHeightUnits: number;
  footprint: CivicFootprint;
  exclusionBoxes: readonly CivicExclusionBox[];
  safePosition: { x: number; y: number; z: number };
  focusTarget: { x: number; y: number; z: number };
  viewRecommendation: CivicViewRecommendation;
};

export const ROCKEFELLER_ANCHOR = { longitude: -73.9792, latitude: 40.7587 } as const;
export const GRAND_CENTRAL_ANCHOR = { longitude: -73.9772, latitude: 40.7527 } as const;
export const ROCKEFELLER_CENTER_POSITION = projectLonLat(ROCKEFELLER_ANCHOR.longitude, ROCKEFELLER_ANCHOR.latitude);
export const GRAND_CENTRAL_TERMINAL_POSITION = projectLonLat(GRAND_CENTRAL_ANCHOR.longitude, GRAND_CENTRAL_ANCHOR.latitude);

const LIMESTONE = new THREE.MeshStandardMaterial({ color: 0xcdbb96, roughness: 0.86 });
const LIMESTONE_LIGHT = new THREE.MeshStandardMaterial({ color: 0xe7d6ae, roughness: 0.72 });
const LIMESTONE_SHADOW = new THREE.MeshStandardMaterial({ color: 0x8f8067, roughness: 0.93 });
const WINDOW = new THREE.MeshStandardMaterial({ color: 0x18333b, roughness: 0.25, metalness: 0.3, emissive: 0x7b5c30, emissiveIntensity: 0.1 });
const GCT_WINDOW = new THREE.MeshStandardMaterial({ color: 0x263f45, roughness: 0.3, metalness: 0.2, emissive: 0x745a36, emissiveIntensity: 0.1 });
const PLAZA = new THREE.MeshStandardMaterial({ color: 0xa9997b, roughness: 0.93 });
const PLANT = new THREE.MeshStandardMaterial({ color: 0x35633d, roughness: 1 });
const GOLD = new THREE.MeshStandardMaterial({ color: 0xd9a62e, roughness: 0.3, metalness: 0.66, emissive: 0x7c4e0b, emissiveIntensity: 0.16 });
const CLOCK = new THREE.MeshStandardMaterial({ color: 0x182a2c, roughness: 0.34, metalness: 0.2 });
const METAL = new THREE.MeshStandardMaterial({ color: 0xc8b273, roughness: 0.4, metalness: 0.46 });

function shade(mesh: THREE.Mesh): void {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
}

function addBox(parent: THREE.Object3D, name: string, x: number, y: number, z: number, w: number, h: number, d: number, material: THREE.Material, rotationY = 0): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.name = name;
  mesh.position.set(x, y + h / 2, z);
  mesh.rotation.y = rotationY;
  shade(mesh);
  parent.add(mesh);
  return mesh;
}

function addCylinder(parent: THREE.Object3D, name: string, x: number, y: number, z: number, radius: number, height: number, material: THREE.Material, segments = 12, rotationX = 0): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, segments), material);
  mesh.name = name;
  mesh.position.set(x, y + height / 2, z);
  mesh.rotation.x = rotationX;
  shade(mesh);
  parent.add(mesh);
  return mesh;
}

function addBeam(parent: THREE.Object3D, name: string, from: THREE.Vector3, to: THREE.Vector3, radius: number, material: THREE.Material): void {
  const direction = to.clone().sub(from);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.05, direction.length(), 8), material);
  mesh.name = name;
  mesh.position.copy(from).add(to).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  shade(mesh);
  parent.add(mesh);
}

function localToWorld(center: MapPoint, localX: number, localZ: number): MapPoint {
  return [center[0] + localX * Math.cos(SOUTH_FACADE_HEADING) + localZ * Math.sin(SOUTH_FACADE_HEADING), center[1] - localX * Math.sin(SOUTH_FACADE_HEADING) + localZ * Math.cos(SOUTH_FACADE_HEADING)];
}

function footprint(id: CivicLandmarkId, center: MapPoint, width: number, depth: number, height: number): CivicFootprint {
  const halfW = width / 2;
  const halfD = depth / 2;
  const polygon = [[-halfW, -halfD], [halfW, -halfD], [halfW, halfD], [-halfW, halfD]].map(([x, z]) => localToWorld(center, x, z));
  const bounds = polygon.reduce((result, [x, z]) => ({ minX: Math.min(result.minX, x), maxX: Math.max(result.maxX, x), minZ: Math.min(result.minZ, z), maxZ: Math.max(result.maxZ, z) }), { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity });
  return { id, x: center[0], z: center[1], w: bounds.maxX - bounds.minX, d: bounds.maxZ - bounds.minZ, h: height, rotationY: SOUTH_FACADE_HEADING, polygon };
}

function makeMetadata(id: CivicLandmarkId, name: string, anchor: { longitude: number; latitude: number }, width: number, depth: number, roofHeightMeters: number, tipHeightMeters: number, safeLocal: [number, number], focusLocalY: number, label: string, recommendedCameraOffsetLocal: { x: number; y: number; z: number }): CivicLandmarkMetadata {
  const position = projectLonLat(anchor.longitude, anchor.latitude);
  const roofHeightUnits = roofHeightMeters / CIVIC_LANDMARK_UNIT_METERS;
  const tipHeightUnits = tipHeightMeters / CIVIC_LANDMARK_UNIT_METERS;
  const safe = localToWorld(position, safeLocal[0], safeLocal[1]);
  const footprintData = footprint(id, position, width, depth, tipHeightUnits);
  const focus = { x: position[0], y: focusLocalY, z: position[1] };
  const safePosition = { x: safe[0], y: 1.65, z: safe[1] };
  const recommendation = { safe: safePosition, focus, label, approach: 'south-facade' as const };
  return {
    id, name, longitude: anchor.longitude, latitude: anchor.latitude, position,
    facadeHeadingRadians: SOUTH_FACADE_HEADING, facadeFrontVector: SOUTH_FACADE_FRONT_VECTOR, recommendedCameraOffsetLocal, roofHeightMeters, tipHeightMeters,
    roofHeightUnits, tipHeightUnits, footprint: footprintData,
    exclusionBoxes: [{ ...footprintData, purpose: 'dedicated-landmark' }],
    safePosition, focusTarget: focus, viewRecommendation: recommendation,
  };
}

export const ROCKEFELLER_CENTER_METADATA = makeMetadata('rockefeller-center', '30 Rockefeller Plaza', ROCKEFELLER_ANCHOR, 2.65, 2.4, 259, 259, [0, 25], 5.4, '30 Rockefeller Plaza / south facade', ROCKEFELLER_RECOMMENDED_CAMERA_OFFSET_LOCAL);
export const GRAND_CENTRAL_TERMINAL_METADATA = makeMetadata('grand-central-terminal', 'Grand Central Terminal', GRAND_CENTRAL_ANCHOR, 4.4, 7.2, 38, 43, [0, 11], 1.05, 'Grand Central Terminal / Beaux-Arts facade', GRAND_CENTRAL_RECOMMENDED_CAMERA_OFFSET_LOCAL);
export const CIVIC_LANDMARK_METADATA: Readonly<Record<CivicLandmarkId, CivicLandmarkMetadata>> = {
  'rockefeller-center': ROCKEFELLER_CENTER_METADATA,
  'grand-central-terminal': GRAND_CENTRAL_TERMINAL_METADATA,
};
export const CIVIC_LANDMARK_FOOTPRINTS: readonly CivicFootprint[] = [ROCKEFELLER_CENTER_METADATA.footprint, GRAND_CENTRAL_TERMINAL_METADATA.footprint];
export const CIVIC_LANDMARK_EXCLUSION_BOXES: readonly CivicExclusionBox[] = CIVIC_LANDMARK_FOOTPRINTS.map((item) => ({ ...item, purpose: 'dedicated-landmark' }));
export const ROCKEFELLER_CENTER_FOOTPRINT = ROCKEFELLER_CENTER_METADATA.footprint;
export const GRAND_CENTRAL_TERMINAL_FOOTPRINT = GRAND_CENTRAL_TERMINAL_METADATA.footprint;
export const ROCKEFELLER_CENTER_EXCLUSION_BOXES = ROCKEFELLER_CENTER_METADATA.exclusionBoxes;
export const GRAND_CENTRAL_TERMINAL_EXCLUSION_BOXES = GRAND_CENTRAL_TERMINAL_METADATA.exclusionBoxes;
export const CIVIC_LANDMARK_VIEW_RECOMMENDATIONS = { 'rockefeller-center': ROCKEFELLER_CENTER_METADATA.viewRecommendation, 'grand-central-terminal': GRAND_CENTRAL_TERMINAL_METADATA.viewRecommendation } as const;

function addFacadeWindows(parent: THREE.Group, name: string, centerY: number, centerZ: number, width: number, depth: number, floors: number, columns: number, material: THREE.Material): void {
  const step = columns < 2 ? 0 : (width - 0.25) / (columns - 1);
  for (let floor = 0; floor < floors; floor += 1) {
    const y = centerY + floor * 0.46;
    for (let column = 0; column < columns; column += 1) {
      const x = -width / 2 + 0.125 + column * step;
      addBox(parent, `${name}-${floor + 1}-${column + 1}`, x, y, centerZ + depth / 2 + 0.018, 0.12, 0.24, 0.045, material);
    }
  }
}

function addRibs(parent: THREE.Group, centerZ: number, width: number, depth: number, baseY: number, height: number, count: number): void {
  const step = count < 2 ? 0 : (width - 0.18) / (count - 1);
  for (let index = 0; index < count; index += 1) {
    const x = -width / 2 + 0.09 + index * step;
    addBox(parent, `rockefeller-limestone-vertical-rib-${index + 1}`, x, baseY, centerZ + depth / 2 + 0.065, 0.065, height, 0.08, LIMESTONE_LIGHT);
  }
}

function addPlanter(parent: THREE.Group, name: string, x: number, z: number, w: number, d: number): void {
  addBox(parent, `${name}-stone`, x, 0.03, z, w, 0.22, d, LIMESTONE_SHADOW);
  for (let index = 0; index < Math.max(2, Math.round(w * 3)); index += 1) {
    const px = x - w / 2 + 0.12 + (index + 0.5) * (w - 0.24) / Math.max(2, Math.round(w * 3));
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 5), PLANT);
    crown.name = `${name}-evergreen-${index + 1}`;
    crown.position.set(px, 0.45, z);
    shade(crown);
    parent.add(crown);
  }
}

function addPrometheus(parent: THREE.Group): void {
  const statue = new THREE.Group();
  statue.name = 'rockefeller-golden-prometheus';
  statue.position.set(0, 0.19, 1.63);
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 7), GOLD); torso.name = 'prometheus-torso'; torso.scale.set(0.72, 1.35, 0.65); shade(torso); statue.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), GOLD); head.name = 'prometheus-head'; head.position.y = 0.27; shade(head); statue.add(head);
  addBeam(statue, 'prometheus-left-arm', new THREE.Vector3(-0.1, 0.12, 0), new THREE.Vector3(-0.47, 0.26, 0.02), 0.045, GOLD);
  addBeam(statue, 'prometheus-right-arm', new THREE.Vector3(0.1, 0.12, 0), new THREE.Vector3(0.44, 0.36, 0.02), 0.045, GOLD);
  addBeam(statue, 'prometheus-left-leg', new THREE.Vector3(-0.08, -0.13, 0), new THREE.Vector3(-0.2, -0.53, 0), 0.05, GOLD);
  addBeam(statue, 'prometheus-right-leg', new THREE.Vector3(0.08, -0.13, 0), new THREE.Vector3(0.23, -0.53, 0), 0.05, GOLD);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.025, 6, 24), GOLD); ring.name = 'prometheus-orbit-ring'; ring.rotation.x = Math.PI / 2; shade(ring); statue.add(ring);
  parent.add(statue);
}

function createRockefeller(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'rockefeller-center-30-rock';
  addBox(group, 'rockefeller-sunken-plaza', 0, 0, 1.02, 2.55, 0.1, 1.85, PLAZA);
  addBox(group, 'rockefeller-plaza-step', 0, 0.1, 1.02, 2.82, 0.22, 0.28, LIMESTONE_SHADOW);
  addPlanter(group, 'rockefeller-channel-gardens-east', -0.42, 0.85, 0.3, 1.55);
  addPlanter(group, 'rockefeller-channel-gardens-west', 0.42, 0.85, 0.3, 1.55);
  addBox(group, 'rockefeller-tower-podium', 0, 0.2, -0.27, 2.65, 0.82, 1.75, LIMESTONE);
  addBox(group, 'rockefeller-tower-lower-setback', 0, 1.02, -0.3, 2.42, 1.1, 1.55, LIMESTONE);
  addBox(group, 'rockefeller-tower-shaft', 0, 2.12, -0.3, 2.1, 6.9, 1.28, LIMESTONE);
  addBox(group, 'rockefeller-tower-upper-setback', 0, 9.02, -0.3, 1.74, 0.72, 1.06, LIMESTONE);
  addBox(group, 'rockefeller-tower-crown', 0, 9.74, -0.3, 1.52, 0.56, 0.9, LIMESTONE_LIGHT);
  addFacadeWindows(group, 'rockefeller-podium-windows', 0.45, -0.27, 2.25, 1.75, 2, 13, WINDOW);
  addFacadeWindows(group, 'rockefeller-shaft-windows', 2.42, -0.3, 1.78, 1.28, 13, 10, WINDOW);
  addRibs(group, -0.3, 1.84, 1.28, 2.2, 7.35, 11);
  for (const y of [1.02, 2.12, 9.02, 9.74, 10.3]) addBox(group, `rockefeller-setback-band-${y}`, 0, y, -0.3, y > 9 ? 1.7 : 2.22, 0.075, y > 9 ? 1.03 : 1.4, LIMESTONE_LIGHT);
  addBox(group, 'rockefeller-roof-mechanical-crown', 0, 10.3, -0.3, 0.8, 0.06, 0.5, LIMESTONE_SHADOW);
  addPrometheus(group);
  group.rotation.y = SOUTH_FACADE_HEADING;
  return group;
}

function addArchWindow(parent: THREE.Group, name: string, x: number, baseY: number, width: number, height: number, z: number): void {
  const shape = new THREE.Shape();
  const radius = width / 2;
  shape.moveTo(-radius, 0); shape.lineTo(-radius, height - radius);
  for (let index = 0; index <= 12; index += 1) {
    const angle = Math.PI - index / 12 * Math.PI;
    shape.lineTo(Math.cos(angle) * radius, height - radius + Math.sin(angle) * radius);
  }
  shape.lineTo(radius, 0); shape.closePath();
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), GCT_WINDOW);
  mesh.name = name;
  mesh.position.set(x, baseY, z);
  shade(mesh);
  parent.add(mesh);
  const frame = new THREE.Mesh(new THREE.EdgesGeometry(new THREE.ShapeGeometry(shape)), LIMESTONE_LIGHT);
  frame.name = `${name}-limestone-arch-frame`;
  frame.position.copy(mesh.position); frame.position.z += 0.025; frame.scale.set(1.04, 1.04, 1);
  parent.add(frame);
}

function addClock(parent: THREE.Group): void {
  const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 24), METAL);
  clock.name = 'grand-central-tiffany-clock'; clock.position.set(0, 1.34, 3.66); clock.rotation.x = Math.PI / 2; shade(clock); parent.add(clock);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.27, 24), CLOCK);
  face.name = 'grand-central-clock-face'; face.position.set(0, 1.34, 3.71); face.rotation.x = Math.PI / 2; parent.add(face);
  addBox(parent, 'grand-central-clock-hand-hour', -0.035, 1.44, 3.735, 0.035, 0.18, 0.02, METAL, 0.08);
  addBox(parent, 'grand-central-clock-hand-minute', 0.08, 1.27, 3.74, 0.035, 0.28, 0.02, METAL, -0.58);
}

function addGctSculptureGroup(parent: THREE.Group): void {
  const group = new THREE.Group(); group.name = 'grand-central-sculpture-group'; group.position.set(0, 1.35, 3.55);
  const center = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 7), LIMESTONE_LIGHT); center.name = 'grand-central-sculpture-center'; center.position.y = 0.13; shade(center); group.add(center);
  addBeam(group, 'grand-central-sculpture-left-wing', new THREE.Vector3(-0.05, 0.16, 0), new THREE.Vector3(-0.62, 0.3, 0), 0.06, LIMESTONE_LIGHT);
  addBeam(group, 'grand-central-sculpture-right-wing', new THREE.Vector3(0.05, 0.16, 0), new THREE.Vector3(0.62, 0.3, 0), 0.06, LIMESTONE_LIGHT);
  for (const [index, x] of [-0.45, 0, 0.45].entries()) {
    const figure = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), LIMESTONE_SHADOW); figure.name = `grand-central-small-sculpture-${index + 1}`; figure.position.set(x, 0.02, 0); shade(figure); group.add(figure);
  }
  parent.add(group);
}

function createGrandCentral(): THREE.Group {
  const group = new THREE.Group(); group.name = 'grand-central-terminal-exterior';
  addBox(group, 'grand-central-main-mass', 0, 0, 0, 4.4, 1.28, 6.7, LIMESTONE);
  addBox(group, 'grand-central-facade-plinth', 0, 0.15, 3.42, 4.52, 0.25, 0.28, LIMESTONE_SHADOW);
  addBox(group, 'grand-central-cornice', 0, 1.28, 0, 4.56, 0.16, 6.8, LIMESTONE_LIGHT);
  const windowX = [-1.45, 0, 1.45];
  for (let index = 0; index < windowX.length; index += 1) {
    const x = windowX[index];
    addArchWindow(group, `grand-central-monumental-arch-${index + 1}`, x, 0.42, 1.06, 0.94, 3.565);
    for (const columnX of [x - 0.68, x + 0.68]) addCylinder(group, `grand-central-column-${index + 1}-${columnX < x ? 'left' : 'right'}`, columnX, 0.34, 3.53, 0.105, 0.88, LIMESTONE_LIGHT, 10);
  }
  addClock(group);
  addGctSculptureGroup(group);
  const roof = new THREE.Mesh(new THREE.BufferGeometry(), LIMESTONE_SHADOW); roof.name = 'grand-central-broad-sloped-roof';
  const vertices = new Float32Array([-2.2, 1.44, -3.4, 2.2, 1.44, -3.4, 2.2, 1.44, 3.4, -2.2, 1.44, 3.4, 0, 1.52, -2.8, 0, 1.52, 2.8]);
  roof.geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  roof.geometry.setIndex([0, 1, 4, 1, 2, 4, 2, 5, 4, 2, 3, 5, 3, 0, 5, 0, 4, 5]); roof.geometry.computeVertexNormals(); shade(roof); group.add(roof);
  group.rotation.y = SOUTH_FACADE_HEADING;
  return group;
}

function addLandmark(root: THREE.Group, metadata: CivicLandmarkMetadata, create: () => THREE.Group): THREE.Group {
  const site = new THREE.Group(); site.name = `${metadata.id}-site`; site.position.set(metadata.position[0], CIVIC_LANDMARK_GROUND_Y, metadata.position[1]);
  site.userData.landmarkId = metadata.id; site.userData.metadata = metadata; site.userData.safePosition = metadata.safePosition; site.userData.focusTarget = metadata.focusTarget; site.userData.viewRecommendation = metadata.viewRecommendation;
  site.add(create()); root.add(site); return site;
}

/** Add the geographic 30 Rockefeller Plaza study, including the Channel Gardens and Prometheus. */
export function addRockefellerCenter(root: THREE.Group): THREE.Group {
  return addLandmark(root, ROCKEFELLER_CENTER_METADATA, createRockefeller);
}

/** Add the geographic Grand Central Terminal exterior study. */
export function addGrandCentralTerminal(root: THREE.Group): THREE.Group {
  return addLandmark(root, GRAND_CENTRAL_TERMINAL_METADATA, createGrandCentral);
}

export function addCivicLandmarks(root: THREE.Group): { rockefeller: THREE.Group; grandCentral: THREE.Group } {
  return { rockefeller: addRockefellerCenter(root), grandCentral: addGrandCentralTerminal(root) };
}

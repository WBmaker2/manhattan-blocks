import * as THREE from 'three';
import { projectLonLat } from './geography';

/** Statue of Liberty reference anchor: Liberty Island, WGS84, 25 m per unit. */
export const LIBERTY_ANCHOR = { lon: -74.0445, lat: 40.68925 } as const;
export const LIBERTY_SITE_POSITION = projectLonLat(LIBERTY_ANCHOR.lon, LIBERTY_ANCHOR.lat);
export const LIBERTY_UNIT_METERS = 25;
export const LIBERTY_HEIGHT_METERS = 93;
export const LIBERTY_HEIGHT_UNITS = LIBERTY_HEIGHT_METERS / LIBERTY_UNIT_METERS;
export const LIBERTY_GROUND_HEIGHT = 0.3;

type Point = readonly [number, number];

const LOCAL_ISLAND_RING: readonly Point[] = Array.from({ length: 20 }, (_, index) => {
  const angle = index / 20 * Math.PI * 2;
  return [Math.cos(angle) * 5.4, Math.sin(angle) * 4.2] as Point;
});

export const LIBERTY_ISLAND_RING: readonly Point[] = LOCAL_ISLAND_RING.map(([x, z]) => [LIBERTY_SITE_POSITION[0] + x, LIBERTY_SITE_POSITION[1] + z]);
export const LIBERTY_PIER_RING: readonly Point[] = [
  [LIBERTY_SITE_POSITION[0] - 0.58, LIBERTY_SITE_POSITION[1] + 3.6],
  [LIBERTY_SITE_POSITION[0] + 0.58, LIBERTY_SITE_POSITION[1] + 3.6],
  [LIBERTY_SITE_POSITION[0] + 0.58, LIBERTY_SITE_POSITION[1] + 6.2],
  [LIBERTY_SITE_POSITION[0] - 0.58, LIBERTY_SITE_POSITION[1] + 6.2],
];

export const LIBERTY_GROUND_POLYGON = LIBERTY_ISLAND_RING;
export const LIBERTY_COLLISION_FOOTPRINT = {
  id: 'statue-of-liberty',
  x: LIBERTY_SITE_POSITION[0], z: LIBERTY_SITE_POSITION[1], w: 3.5, d: 3.5, h: LIBERTY_HEIGHT_UNITS,
  polygon: [
    [LIBERTY_SITE_POSITION[0] - 1.55, LIBERTY_SITE_POSITION[1] - 1.1],
    [LIBERTY_SITE_POSITION[0] - 1.1, LIBERTY_SITE_POSITION[1] - 1.55],
    [LIBERTY_SITE_POSITION[0] + 1.1, LIBERTY_SITE_POSITION[1] - 1.55],
    [LIBERTY_SITE_POSITION[0] + 1.55, LIBERTY_SITE_POSITION[1] - 1.1],
    [LIBERTY_SITE_POSITION[0] + 1.55, LIBERTY_SITE_POSITION[1] + 1.1],
    [LIBERTY_SITE_POSITION[0] + 1.1, LIBERTY_SITE_POSITION[1] + 1.55],
    [LIBERTY_SITE_POSITION[0] - 1.1, LIBERTY_SITE_POSITION[1] + 1.55],
    [LIBERTY_SITE_POSITION[0] - 1.55, LIBERTY_SITE_POSITION[1] + 1.1],
  ] as readonly Point[],
} as const;
export const LIBERTY_FOOTPRINT = LIBERTY_COLLISION_FOOTPRINT;
export const libertyCollisionFootprint = LIBERTY_COLLISION_FOOTPRINT;
export const LIBERTY_SITE_BOUNDS = { minX: LIBERTY_SITE_POSITION[0] - 5.4, maxX: LIBERTY_SITE_POSITION[0] + 5.4, minZ: LIBERTY_SITE_POSITION[1] - 4.2, maxZ: LIBERTY_SITE_POSITION[1] + 6.2 } as const;

const MATERIALS = {
  grass: new THREE.MeshStandardMaterial({ color: 0x47734a, roughness: 1 }),
  shore: new THREE.MeshStandardMaterial({ color: 0x877c68, roughness: 1 }),
  path: new THREE.MeshStandardMaterial({ color: 0xbdae88, roughness: 0.92 }),
  pier: new THREE.MeshStandardMaterial({ color: 0x827c6d, roughness: 0.78, metalness: 0.12 }),
  stone: new THREE.MeshStandardMaterial({ color: 0xd3c2a0, roughness: 0.84 }),
  stoneLight: new THREE.MeshStandardMaterial({ color: 0xe5d2ae, roughness: 0.75 }),
  stoneShadow: new THREE.MeshStandardMaterial({ color: 0x9d8d72, roughness: 0.9 }),
  copper: new THREE.MeshStandardMaterial({ color: 0x4d867a, roughness: 0.78, metalness: 0.28 }),
  copperLight: new THREE.MeshStandardMaterial({ color: 0x72a396, roughness: 0.7, metalness: 0.22 }),
  copperShadow: new THREE.MeshStandardMaterial({ color: 0x2d605c, roughness: 0.88, metalness: 0.18 }),
  tablet: new THREE.MeshStandardMaterial({ color: 0x396b64, roughness: 0.84, metalness: 0.15 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xd6ab47, roughness: 0.38, metalness: 0.62 }),
  flame: new THREE.MeshStandardMaterial({ color: 0xffc957, roughness: 0.3, metalness: 0.2, emissive: 0xc47b1b, emissiveIntensity: 0.35 }),
  trunk: new THREE.MeshStandardMaterial({ color: 0x5b4936, roughness: 1 }),
  foliage: new THREE.MeshStandardMaterial({ color: 0x2e663c, roughness: 1 }),
};

function shade(mesh: THREE.Mesh | THREE.InstancedMesh): void {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
}

function addBox(parent: THREE.Object3D, name: string, position: THREE.Vector3, size: THREE.Vector3, material: THREE.Material, rotationY = 0): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(size.x, size.y, size.z), material);
  mesh.name = name; mesh.position.copy(position); mesh.rotation.y = rotationY; shade(mesh); parent.add(mesh); return mesh;
}

function addCylinder(parent: THREE.Object3D, name: string, x: number, y: number, z: number, radius: number, height: number, material: THREE.Material, segments = 12, rotationY = 0): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, segments), material);
  mesh.name = name; mesh.position.set(x, y + height / 2, z); mesh.rotation.y = rotationY; shade(mesh); parent.add(mesh); return mesh;
}

function addLathe(parent: THREE.Object3D, name: string, profile: readonly [number, number][], material: THREE.Material, segments = 18): THREE.Mesh {
  const geometry = new THREE.LatheGeometry(profile.map(([radius, y]) => new THREE.Vector2(radius, y)), segments);
  const mesh = new THREE.Mesh(geometry, material); mesh.name = name; shade(mesh); parent.add(mesh); return mesh;
}

function addCapsuleBetween(parent: THREE.Object3D, name: string, from: THREE.Vector3, to: THREE.Vector3, radius: number, material: THREE.Material): void {
  const direction = to.clone().sub(from); const length = direction.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.88, radius, length, 9), material);
  mesh.name = name; mesh.position.copy(from).add(to).multiplyScalar(0.5); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()); shade(mesh); parent.add(mesh);
  const joints: readonly (readonly [string, THREE.Vector3])[] = [['joint-a', from], ['joint-b', to]];
  for (const [suffix, point] of joints) {
    const joint = new THREE.Mesh(new THREE.SphereGeometry(radius, 9, 6), material); joint.name = `${name}-${suffix}`; joint.position.copy(point); shade(joint); parent.add(joint);
  }
}

function addSurface(parent: THREE.Object3D, name: string, ring: readonly Point[], y: number, material: THREE.Material): void {
  const shape = new THREE.Shape();
  ring.forEach(([x, z], index) => index ? shape.lineTo(x, z) : shape.moveTo(x, z)); shape.closePath();
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), material); mesh.name = name; mesh.rotation.x = -Math.PI / 2; mesh.position.y = y; mesh.receiveShadow = true; parent.add(mesh);
}

function pointInPolygon(x: number, z: number, polygon: readonly Point[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, zi] = polygon[i]; const [xj, zj] = polygon[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / ((zj - zi) || 1e-9) + xi) inside = !inside;
  }
  return inside;
}

/** Add the island, pier, path, lawn, trees, and the volumetric 93 m landmark. */
export function addStatueOfLiberty(root: THREE.Group): THREE.Group {
  const site = new THREE.Group(); site.name = 'statue-of-liberty-site';
  site.position.set(LIBERTY_SITE_POSITION[0], LIBERTY_GROUND_HEIGHT, LIBERTY_SITE_POSITION[1]);
  site.userData.anchor = LIBERTY_ANCHOR; site.userData.heightMeters = LIBERTY_HEIGHT_METERS; site.userData.heightUnits = LIBERTY_HEIGHT_UNITS;
  addSurface(site, 'liberty-island-lawn', LOCAL_ISLAND_RING, 0, MATERIALS.grass);
  const shoreRing = LOCAL_ISLAND_RING.map(([x, z]) => [x * 1.04, z * 1.04] as Point);
  addSurface(site, 'liberty-island-shore', shoreRing, -0.035, MATERIALS.shore);
  addBox(site, 'liberty-pier', new THREE.Vector3(0, 0.1, 4.9), new THREE.Vector3(1.15, 0.2, 2.8), MATERIALS.pier);
  addBox(site, 'liberty-pier-walk', new THREE.Vector3(0, 0.06, 3.35), new THREE.Vector3(0.64, 0.06, 2.15), MATERIALS.path);
  addBox(site, 'liberty-main-path', new THREE.Vector3(0, 0.045, 1.28), new THREE.Vector3(0.48, 0.04, 4.1), MATERIALS.path);
  addIslandTrees(site);
  const statue = new THREE.Group(); statue.name = 'statue-of-liberty-volumetric'; statue.rotation.y = Math.atan2(1.359, 0.389);
  const pedestal = new THREE.Group(); pedestal.name = 'liberty-pedestal'; addPedestal(pedestal); pedestal.scale.y = 1.88 / 1.26; statue.add(pedestal);
  const figure = new THREE.Group(); figure.name = 'liberty-figure-and-torch'; addFigure(figure);
  const figureScale = 1.84 / (3.72 - 1.17); figure.scale.y = figureScale; figure.position.y = 1.88 - 1.17 * figureScale; statue.add(figure);
  site.add(statue); root.add(site); return site;
}

function addIslandTrees(site: THREE.Group): void {
  const positions: readonly Point[] = [[-4.0, -2.55], [4.0, -2.6], [-4.45, 0.6], [4.35, 0.75], [-3.65, 2.55], [3.6, 2.55], [-1.9, -3.3], [1.9, -3.35]];
  for (const [x, z] of positions) {
    addCylinder(site, 'liberty-island-tree-trunk', x, 0.04, z, 0.055, 0.48, MATERIALS.trunk, 7);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.72, 8), MATERIALS.foliage); crown.name = 'liberty-island-tree-crown'; crown.position.set(x, 0.88, z); shade(crown); site.add(crown);
  }
}

function addStarFort(parent: THREE.Group): void {
  const shape = new THREE.Shape();
  for (let index = 0; index < 16; index += 1) {
    const angle = Math.PI / 8 * index; const radius = index % 2 ? 1.22 : 1.62;
    const x = Math.cos(angle) * radius; const z = Math.sin(angle) * radius;
    index ? shape.lineTo(x, z) : shape.moveTo(x, z);
  }
  shape.closePath();
  const fort = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.18, bevelEnabled: false, curveSegments: 1 }), MATERIALS.stoneShadow);
  fort.name = 'liberty-star-fort-base'; fort.rotation.x = -Math.PI / 2; fort.position.y = 0; shade(fort); parent.add(fort);
}

function addPedestal(parent: THREE.Group): void {
  addStarFort(parent);
  const lower = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.48, 0.24, 8), MATERIALS.stone); lower.name = 'liberty-pedestal-octagonal-plinth'; lower.position.y = 0.3; shade(lower); parent.add(lower);
  const square = new THREE.Mesh(new THREE.CylinderGeometry(1.03, 1.22, 0.62, 4), MATERIALS.stoneLight); square.name = 'liberty-pedestal-tapered-square'; square.rotation.y = Math.PI / 4; square.position.y = 0.73; shade(square); parent.add(square);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.94, 0.22, 8), MATERIALS.stone); cap.name = 'liberty-pedestal-cap'; cap.position.y = 1.15; shade(cap); parent.add(cap);
  for (const angle of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) addBox(parent, 'liberty-pedestal-stone-course', new THREE.Vector3(Math.cos(angle) * 0.9, 0.79, Math.sin(angle) * 0.9), new THREE.Vector3(angle % Math.PI ? 0.07 : 0.7, 0.045, angle % Math.PI ? 0.7 : 0.07), MATERIALS.stoneShadow, angle);
}

function addRobeFolds(parent: THREE.Group): void {
  for (let index = 0; index < 9; index += 1) {
    const angle = -1.15 + index * 0.29; const radius = 0.56 - Math.abs(index - 4) * 0.025;
    const fold = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.052, 0.92 + (index % 3) * 0.08, 5), index % 2 ? MATERIALS.copperShadow : MATERIALS.copperLight);
    fold.name = 'liberty-robe-drape-fold'; fold.position.set(Math.sin(angle) * radius, 1.56, Math.cos(angle) * radius); fold.rotation.z = Math.sin(angle) * 0.13; shade(fold); parent.add(fold);
  }
}

function addCrown(parent: THREE.Group): void {
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.035, 6, 14), MATERIALS.copperLight); rim.name = 'liberty-crown-rim'; rim.position.y = 2.73; shade(rim); parent.add(rim);
  for (let index = 0; index < 7; index += 1) {
    const angle = index / 7 * Math.PI * 2 + Math.PI / 2; const direction = new THREE.Vector3(Math.sin(angle) * 0.72, 0.69, Math.cos(angle) * 0.72).normalize();
    const ray = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.4, 4), MATERIALS.copperLight); ray.name = 'liberty-crown-ray'; ray.position.set(Math.sin(angle) * 0.39, 2.86, Math.cos(angle) * 0.39); ray.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction); shade(ray); parent.add(ray);
  }
}

function addTorch(parent: THREE.Group): void {
  addCylinder(parent, 'liberty-torch-handle', 0.68, 3.05, 0.04, 0.055, 0.46, MATERIALS.gold, 10);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.105, 0.1, 10), MATERIALS.gold); bowl.name = 'liberty-torch-bowl'; bowl.position.set(0.68, 3.53, 0.04); shade(bowl); parent.add(bowl);
  const flame = addLathe(parent, 'liberty-torch-golden-flame', [[0, 3.58], [0.095, 3.61], [0.12, 3.65], [0.055, 3.69], [0, 3.72]], MATERIALS.flame, 12);
  flame.position.x = 0.68; flame.position.z = 0.04;
}

function addFigure(parent: THREE.Group): void {
  addLathe(parent, 'liberty-draped-robe', [[0.62, 1.17], [0.58, 1.3], [0.48, 1.58], [0.39, 1.88], [0.3, 2.12], [0.24, 2.34]], MATERIALS.copper, 20);
  addRobeFolds(parent);
  addCapsuleBetween(parent, 'liberty-neck', new THREE.Vector3(0, 2.28, 0), new THREE.Vector3(0, 2.43, 0), 0.13, MATERIALS.copperShadow);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 10), MATERIALS.copperLight); head.name = 'liberty-head-face'; head.position.set(0, 2.57, 0.015); shade(head); parent.add(head);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 5), MATERIALS.copperLight); nose.name = 'liberty-face-nose'; nose.rotation.x = Math.PI / 2; nose.position.set(0, 2.55, 0.215); shade(nose); parent.add(nose);
  for (const x of [-0.075, 0.075]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), MATERIALS.copperShadow); eye.name = 'liberty-face-eye'; eye.position.set(x, 2.61, 0.19); shade(eye); parent.add(eye); }
  addCrown(parent);
  addCapsuleBetween(parent, 'liberty-raised-upper-arm', new THREE.Vector3(0.25, 2.16, 0), new THREE.Vector3(0.49, 2.48, 0.02), 0.105, MATERIALS.copper);
  addCapsuleBetween(parent, 'liberty-raised-forearm', new THREE.Vector3(0.49, 2.48, 0.02), new THREE.Vector3(0.68, 3.08, 0.04), 0.085, MATERIALS.copperLight);
  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.1, 9, 6), MATERIALS.copperLight); hand.name = 'liberty-raised-hand'; hand.position.set(0.68, 3.1, 0.04); shade(hand); parent.add(hand);
  addCapsuleBetween(parent, 'liberty-tablet-arm', new THREE.Vector3(-0.25, 2.16, 0), new THREE.Vector3(-0.47, 1.87, 0.19), 0.1, MATERIALS.copper);
  addCapsuleBetween(parent, 'liberty-tablet-forearm', new THREE.Vector3(-0.47, 1.87, 0.19), new THREE.Vector3(-0.18, 1.78, 0.38), 0.075, MATERIALS.copperLight);
  addBox(parent, 'liberty-tablet', new THREE.Vector3(-0.1, 1.98, 0.4), new THREE.Vector3(0.28, 0.4, 0.075), MATERIALS.tablet, -0.13);
  addBox(parent, 'liberty-tablet-edge', new THREE.Vector3(-0.1, 2.185, 0.444), new THREE.Vector3(0.31, 0.025, 0.025), MATERIALS.copperLight, -0.13);
  addTorch(parent);
}

export function isLibertyGround(x: number, z: number): boolean {
  return pointInPolygon(x, z, LIBERTY_GROUND_POLYGON) || pointInPolygon(x, z, LIBERTY_PIER_RING);
}

export function libertyGroundHeight(x: number, z: number): number {
  return pointInPolygon(x, z, LIBERTY_PIER_RING) ? LIBERTY_GROUND_HEIGHT + 0.1 : isLibertyGround(x, z) ? LIBERTY_GROUND_HEIGHT : Number.NEGATIVE_INFINITY;
}

/** Aliases make the helper names easy to discover in world integration code. */
export const isLibertyIslandGround = isLibertyGround;
export const getLibertyGroundHeight = libertyGroundHeight;

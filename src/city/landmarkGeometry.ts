import * as THREE from 'three';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';

export type BoxRecord = {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  rotationX?: number;
  rotationY?: number;
  rotationZ?: number;
};

export type Face = 'front' | 'back' | 'left' | 'right';

const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const MATRIX = new THREE.Matrix4();
const POSITION = new THREE.Vector3();
const SCALE = new THREE.Vector3();
const QUATERNION = new THREE.Quaternion();
const EULER = new THREE.Euler();

export function addBox(
  parent: THREE.Object3D,
  name: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  material: THREE.Material,
  rotationY = 0,
): THREE.Mesh {
  const mesh = new THREE.Mesh(UNIT_BOX, material);
  mesh.name = name;
  mesh.position.set(x, y + h / 2, z);
  mesh.scale.set(w, h, d);
  mesh.rotation.y = rotationY;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** Repeated facade details share one box geometry and one draw call. */
export function addInstancedBoxes(
  parent: THREE.Object3D,
  name: string,
  records: readonly BoxRecord[],
  material: THREE.Material,
): THREE.InstancedMesh | undefined {
  if (!records.length) return undefined;
  const mesh = new THREE.InstancedMesh(UNIT_BOX, material, records.length);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  for (let index = 0; index < records.length; index += 1) {
    const item = records[index];
    POSITION.set(item.x, item.y + item.h / 2, item.z);
    SCALE.set(item.w, item.h, item.d);
    EULER.set(item.rotationX ?? 0, item.rotationY ?? 0, item.rotationZ ?? 0);
    QUATERNION.setFromEuler(EULER);
    MATRIX.compose(POSITION, QUATERNION, SCALE);
    mesh.setMatrixAt(index, MATRIX);
  }
  mesh.instanceMatrix.needsUpdate = true;
  parent.add(mesh);
  return mesh;
}

export function addCylinder(
  parent: THREE.Object3D,
  name: string,
  x: number,
  y: number,
  z: number,
  radius: number,
  height: number,
  material: THREE.Material,
  radialSegments = 8,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, radialSegments), material);
  mesh.name = name;
  mesh.position.set(x, y + height / 2, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function addCone(
  parent: THREE.Object3D,
  name: string,
  x: number,
  y: number,
  z: number,
  radius: number,
  height: number,
  material: THREE.Material,
  radialSegments = 8,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.ConeGeometry(radius, height, radialSegments), material);
  mesh.name = name;
  mesh.position.set(x, y + height / 2, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function addFacadeWindows(
  parent: THREE.Object3D,
  records: BoxRecord[],
  face: Face,
  center: number,
  width: number,
  depth: number,
  baseY: number,
  floors: number,
  columns: number,
  material: THREE.Material,
  windowHeight = 0.26,
): void {
  const horizontalExtent = face === 'front' || face === 'back' ? width : depth;
  const faceOffset = face === 'front' || face === 'back' ? depth / 2 : width / 2;
  const step = columns < 2 ? 0 : (horizontalExtent - 0.32) / (columns - 1);
  for (let floor = 0; floor < floors; floor += 1) {
    const y = baseY + 0.35 + floor * 0.52;
    for (let column = 0; column < columns; column += 1) {
      const horizontal = center - (columns - 1) * step / 2 + column * step;
      if (face === 'front') records.push({ x: horizontal, y, z: -faceOffset - 0.028, w: 0.16, h: windowHeight, d: 0.045 });
      if (face === 'back') records.push({ x: horizontal, y, z: faceOffset + 0.028, w: 0.16, h: windowHeight, d: 0.045 });
      if (face === 'left') records.push({ x: -faceOffset - 0.028, y, z: horizontal, w: 0.045, h: windowHeight, d: 0.16 });
      if (face === 'right') records.push({ x: faceOffset + 0.028, y, z: horizontal, w: 0.045, h: windowHeight, d: 0.16 });
    }
  }
  void parent;
}

export function addVerticalRibs(
  parent: THREE.Object3D,
  records: BoxRecord[],
  extent: number,
  baseY: number,
  height: number,
  count: number,
  material: THREE.Material,
  thickness = 0.075,
): void {
  const step = count < 2 ? 0 : (extent - 0.22) / (count - 1);
  for (let index = 0; index < count; index += 1) {
    const offset = -extent / 2 + 0.11 + index * step;
    records.push({ x: offset, y: baseY, z: -extent / 2 - 0.055, w: thickness, h: height, d: thickness });
    records.push({ x: offset, y: baseY, z: extent / 2 + 0.055, w: thickness, h: height, d: thickness });
    records.push({ x: -extent / 2 - 0.055, y: baseY, z: offset, w: thickness, h: height, d: thickness, rotationY: Math.PI / 2 });
    records.push({ x: extent / 2 + 0.055, y: baseY, z: offset, w: thickness, h: height, d: thickness, rotationY: Math.PI / 2 });
  }
  addInstancedBoxes(parent, 'vertical-ribs', records.splice(0), material);
}

export function addBand(parent: THREE.Object3D, name: string, y: number, width: number, depth: number, material: THREE.Material): void {
  addBox(parent, name, 0, y, 0, width, 0.09, depth, material);
}

export function addSteppedArc(
  parent: THREE.Object3D,
  name: string,
  face: Face,
  radius: number,
  baseY: number,
  material: THREE.Material,
  segments = 11,
  faceOffset = 1.4,
): void {
  const records: BoxRecord[] = [];
  const thickness = 0.085;
  const depth = 0.11;
  for (let index = 0; index < segments; index += 1) {
    const t = segments === 1 ? 0.5 : index / (segments - 1);
    const angle = Math.PI - t * Math.PI;
    const horizontal = Math.cos(angle) * radius;
    const vertical = Math.sin(angle) * radius;
    const length = Math.max(0.14, radius * Math.PI / Math.max(segments - 1, 1) * 1.08);
    const tangentRotation = angle - Math.PI / 2;
    if (face === 'front') records.push({ x: horizontal, y: baseY + vertical, z: -faceOffset, w: length, h: thickness, d: depth, rotationZ: tangentRotation });
    if (face === 'back') records.push({ x: horizontal, y: baseY + vertical, z: faceOffset, w: length, h: thickness, d: depth, rotationZ: tangentRotation });
    const sideRotation = Math.PI / 2 - angle;
    if (face === 'left') records.push({ x: -faceOffset, y: baseY + vertical, z: horizontal, w: depth, h: thickness, d: length, rotationX: sideRotation });
    if (face === 'right') records.push({ x: faceOffset, y: baseY + vertical, z: horizontal, w: depth, h: thickness, d: length, rotationX: sideRotation });
  }
  addInstancedBoxes(parent, name, records, material);
}

export function addTriangle(
  parent: THREE.Object3D,
  name: string,
  face: Face,
  a: [number, number],
  b: [number, number],
  c: [number, number],
  material: THREE.Material,
  offset = 1.57,
): void {
  const vertices: number[] = [];
  const addVertex = (point: [number, number]) => {
    if (face === 'front') vertices.push(point[0], point[1], -offset);
    if (face === 'back') vertices.push(point[0], point[1], offset);
    if (face === 'left') vertices.push(-offset, point[1], point[0]);
    if (face === 'right') vertices.push(offset, point[1], point[0]);
  };
  addVertex(a); addVertex(b); addVertex(c);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
}

/** WTC is a square-to-octagon-to-45-degree-square shell, not stacked boxes. */
export function createWtcFacetedGeometry(): THREE.BufferGeometry {
  const bottomHalf = 1.22;
  const topRadius = 1.293;
  const bottomY = 1.2;
  const roofY = 16.68;
  const bottom: Array<[number, number]> = [[-bottomHalf, -bottomHalf], [bottomHalf, -bottomHalf], [bottomHalf, bottomHalf], [-bottomHalf, bottomHalf]];
  const top: Array<[number, number]> = [[0, -topRadius], [topRadius, 0], [0, topRadius], [-topRadius, 0]];
  // The convex hull of four square podium corners and four 45-degree square
  // corners produces the characteristic closed eight-facet antiprism.
  const points = [...bottom.map(([x, z]) => new THREE.Vector3(x, bottomY, z)), ...top.map(([x, z]) => new THREE.Vector3(x, roofY, z))];
  const geometry = new ConvexGeometry(points);
  geometry.computeVertexNormals();
  return geometry;
}

export function addFacetedWtcShell(parent: THREE.Object3D, material: THREE.Material): THREE.Mesh {
  const mesh = new THREE.Mesh(createWtcFacetedGeometry(), material);
  mesh.name = 'faceted-eight-face-tower';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

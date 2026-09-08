import * as THREE from 'three';
import { projectLonLat, TIMES_SQUARE_CENTER } from './geography';

export type TimesSquareFootprint = { x: number; z: number; w: number; d: number; h: number; polygon?: readonly (readonly [number, number])[] };

type BillboardSpec = { text: string; color: string; accent: string; side: 'north' | 'south' | 'east' | 'west' };
type BillboardContent = Omit<BillboardSpec, 'side'>;

const PLAZA = new THREE.MeshStandardMaterial({ color: 0xb8a17f, roughness: 0.9 });
const ROAD = new THREE.MeshStandardMaterial({ color: 0x222d30, roughness: 0.82, metalness: 0.08 });
const ROAD_MARK = new THREE.MeshStandardMaterial({ color: 0xd5bd81, roughness: 0.74 });
const STAIRS = new THREE.MeshStandardMaterial({ color: 0xb73d3d, roughness: 0.74, emissive: 0x230708, emissiveIntensity: 0.08 });
const TOWER_MATERIALS = [
  new THREE.MeshStandardMaterial({ color: 0x3a4c5a, roughness: 0.32, metalness: 0.42 }),
  new THREE.MeshStandardMaterial({ color: 0x644a55, roughness: 0.4, metalness: 0.26 }),
  new THREE.MeshStandardMaterial({ color: 0x2d6267, roughness: 0.3, metalness: 0.38 }),
  new THREE.MeshStandardMaterial({ color: 0x795a3e, roughness: 0.48, metalness: 0.18 }),
];

function createGraphicTexture(spec: BillboardSpec): THREE.Texture | undefined {
  if (typeof document === 'undefined') return undefined;
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 256;
  const context = canvas.getContext('2d');
  if (!context) return undefined;
  const gradient = context.createLinearGradient(0, 0, canvas.width, canvas.height);
  gradient.addColorStop(0, spec.color); gradient.addColorStop(1, spec.accent);
  context.fillStyle = gradient; context.fillRect(0, 0, canvas.width, canvas.height);
  context.globalAlpha = 0.22;
  context.fillStyle = '#ffffff';
  for (let index = -2; index < 12; index += 1) context.fillRect(index * 56, 0, 18, canvas.height);
  context.globalAlpha = 1;
  context.strokeStyle = 'rgba(255,255,255,.75)'; context.lineWidth = 5; context.strokeRect(14, 14, 484, 228);
  context.fillStyle = '#fffdf0'; context.font = '800 52px Arial, sans-serif'; context.textAlign = 'center'; context.textBaseline = 'middle';
  context.fillText(spec.text, 256, 126);
  context.fillStyle = 'rgba(255,255,255,.86)'; context.font = '600 17px monospace'; context.fillText('TIMES SQUARE / 47TH', 256, 207);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function billboardMaterial(spec: BillboardSpec): THREE.MeshStandardMaterial {
  const texture = createGraphicTexture(spec);
  return new THREE.MeshStandardMaterial({
    color: texture ? 0xffffff : new THREE.Color(spec.color), map: texture, emissive: new THREE.Color(spec.color), emissiveIntensity: texture ? 0.48 : 0.28,
    roughness: 0.3, metalness: 0.12,
  });
}

function addRoad(root: THREE.Group, name: string, x: number, z: number, length: number, width: number, angle: number): void {
  const road = new THREE.Mesh(new THREE.BoxGeometry(length, 0.045, width), ROAD);
  road.name = name; road.position.set(x, 0.39, z); road.rotation.y = angle; road.receiveShadow = true; root.add(road);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(length, 0.05, 0.045), ROAD_MARK);
  stripe.name = `${name}-center-line`; stripe.position.set(x, 0.42, z); stripe.rotation.y = angle; root.add(stripe);
}

function addTktsStairs(root: THREE.Group, x: number, z: number): void {
  for (let step = 0; step < 6; step += 1) {
    const width = 2.5 - step * 0.08;
    const stair = new THREE.Mesh(new THREE.BoxGeometry(width, 0.16 + step * 0.035, 0.34), STAIRS);
    stair.name = `times-square-tkts-step-${step + 1}`;
    stair.position.set(x + 0.55, 0.47 + step * 0.075, z - 1.65 + step * 0.31);
    stair.castShadow = true; stair.receiveShadow = true; root.add(stair);
  }
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.12, 0.58), new THREE.MeshStandardMaterial({ color: 0xd34b45, roughness: 0.58, emissive: 0x3f0807, emissiveIntensity: 0.12 }));
  canopy.name = 'times-square-tkts-canopy'; canopy.position.set(x + 0.55, 1.07, z + 0.05); root.add(canopy);
}

function addBillboard(root: THREE.Group, spec: BillboardSpec, x: number, z: number, y: number, width: number, height: number): void {
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, height), billboardMaterial(spec));
  panel.name = `times-square-billboard-${spec.text.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  panel.position.set(x, y, z);
  if (spec.side === 'north' || spec.side === 'south') panel.rotation.y = spec.side === 'north' ? Math.PI : 0;
  else panel.rotation.y = spec.side === 'east' ? -Math.PI / 2 : Math.PI / 2;
  panel.castShadow = true; root.add(panel);
}

function addTower(root: THREE.Group, footprints: TimesSquareFootprint[], index: number, x: number, z: number, width: number, depth: number, height: number, side: BillboardSpec['side'], brands: BillboardContent[]): void {
  const tower = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), TOWER_MATERIALS[index % TOWER_MATERIALS.length]);
  tower.name = `times-square-facade-tower-${index + 1}`; tower.position.set(TIMES_SQUARE_CENTER[0] + x, 0.28 + height / 2, TIMES_SQUARE_CENTER[1] + z); tower.castShadow = true; tower.receiveShadow = true; root.add(tower);
  footprints.push({ x: TIMES_SQUARE_CENTER[0] + x, z: TIMES_SQUARE_CENTER[1] + z, w: width, d: depth, h: height });
  const facadeZ = side === 'north' ? z - depth / 2 - 0.012 : side === 'south' ? z + depth / 2 + 0.012 : z;
  const facadeX = side === 'east' ? x - width / 2 - 0.012 : side === 'west' ? x + width / 2 + 0.012 : x;
  brands.forEach((brand, brandIndex) => addBillboard(root, { ...brand, side }, TIMES_SQUARE_CENTER[0] + facadeX, TIMES_SQUARE_CENTER[1] + facadeZ, 2.05 + brandIndex * 2.05, side === 'north' || side === 'south' ? width * 0.78 : depth * 0.78, 1.25));
  const roof = new THREE.Mesh(new THREE.BoxGeometry(width * 0.8, 0.1, depth * 0.8), new THREE.MeshStandardMaterial({ color: 0x26353b, roughness: 0.44, metalness: 0.35 }));
  roof.name = `times-square-roof-${index + 1}`; roof.position.set(tower.position.x, 0.28 + height + 0.05, tower.position.z); root.add(roof);
}

/** Add the geographic Times Square study at the Broadway / 7th Avenue anchor. */
export function addTimesSquare(root: THREE.Group): void {
  const [x, z] = TIMES_SQUARE_CENTER;
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.12, 5.8), PLAZA);
  plaza.name = 'times-square-pedestrian-plaza'; plaza.position.set(x, 0.35, z); plaza.receiveShadow = true; root.add(plaza);
  addRoad(root, 'times-square-broadway-diagonal', x, z, 12.5, 0.72, -0.38);
  addRoad(root, 'times-square-seventh-avenue', x, z, 12.5, 0.86, Math.PI / 2);
  addTktsStairs(root, x, z);
  const footprints: TimesSquareFootprint[] = [];
  addTower(root, footprints, 0, -3.5, -2.55, 2.45, 2.0, 6.8, 'south', [{ text: 'TKTS', color: '#c43835', accent: '#f2a13a' }, { text: 'BROADWAY', color: '#7c2dd1', accent: '#e94e98' }]);
  addTower(root, footprints, 1, 3.45, -2.5, 2.5, 2.05, 6.1, 'south', [{ text: 'NYC', color: '#1359b4', accent: '#31c9d8' }, { text: 'LIVE', color: '#0a776f', accent: '#b8f35c' }]);
  addTower(root, footprints, 2, -3.6, 2.55, 2.35, 2.05, 7.5, 'north', [{ text: '47TH', color: '#e34e2e', accent: '#ffce55' }, { text: 'CITY', color: '#073b72', accent: '#62b8ed' }]);
  addTower(root, footprints, 3, 3.45, 2.55, 2.55, 2.1, 6.7, 'north', [{ text: 'TIMES', color: '#d01f6e', accent: '#ff865e' }, { text: 'SQUARE', color: '#1e2e55', accent: '#55e4d5' }]);
  (root.userData as { timesSquareFootprints?: TimesSquareFootprint[] }).timesSquareFootprints = footprints;
}

export { TIMES_SQUARE_CENTER, projectLonLat };

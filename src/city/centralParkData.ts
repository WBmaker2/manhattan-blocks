import { projectLonLat, type MapPoint } from './geography';

export type ParkZone = 'water' | 'meadow' | 'lawn';
export type ParkFeatureId =
  | 'reservoir' | 'the-lake' | 'harlem-meer' | 'southern-pond' | 'great-lawn'
  | 'sheep-meadow' | 'bethesda-terrace' | 'bow-bridge' | 'mall-tree-alley';

export type CentralParkFeatureMetadata = {
  id: ParkFeatureId;
  name: string;
  kind: 'water' | 'meadow' | 'terrace' | 'bridge' | 'allee';
  longitude: number;
  latitude: number;
  position: MapPoint;
  source?: string;
};

const ll = (longitude: number, latitude: number): MapPoint => projectLonLat(longitude, latitude);
const offset = (center: MapPoint, points: readonly (readonly [number, number])[]): MapPoint[] => points.map(([x, z]) => [center[0] + x, center[1] + z]);

export const PARK = [
  ll(-73.9819, 40.7681), ll(-73.9730, 40.7644), ll(-73.9493, 40.7969), ll(-73.9580, 40.8005),
] as MapPoint[];

export const CENTER = {
  reservoir: ll(-73.9665, 40.7850), theLake: ll(-73.9712, 40.7757), harlemMeer: ll(-73.9527, 40.7962),
  southernPond: ll(-73.9750, 40.7689), greatLawn: ll(-73.9665, 40.7810), sheepMeadow: ll(-73.9745, 40.7718),
  bethesdaTerrace: ll(-73.9709, 40.7743), bowBridge: ll(-73.9719, 40.7759), mall: ll(-73.9710, 40.7700),
} as const;

// These rings follow the water's built edges and natural coves at the shared 25 m scale.
export const RESERVOIR = offset(CENTER.reservoir, [
  [-6.8, -14.2], [-3.1, -15.0], [2.6, -14.7], [6.9, -12.8], [8.2, -8.0], [8.0, -2.6],
  [7.0, 3.6], [4.8, 8.7], [1.8, 13.0], [-2.8, 14.7], [-6.8, 13.7], [-8.3, 9.4],
  [-8.8, 3.8], [-8.4, -2.4], [-8.0, -8.1],
]);
export const THE_LAKE = offset(CENTER.theLake, [
  [-7.8, -1.6], [-6.6, -5.6], [-2.8, -6.6], [0.6, -5.3], [3.2, -7.0], [6.4, -5.0],
  [7.2, -1.4], [5.6, 1.4], [7.1, 4.2], [3.5, 6.1], [0.2, 5.1], [-2.4, 7.1],
  [-5.8, 5.0], [-5.0, 1.8],
]);
export const HARLEM_MEER = offset(CENTER.harlemMeer, [
  [-7.0, -1.5], [-5.0, -4.0], [-1.1, -4.5], [3.0, -3.4], [6.6, -1.0], [6.8, 2.1],
  [3.7, 4.0], [-0.5, 3.8], [-4.2, 3.2], [-7.0, 1.2],
]);
export const SOUTHERN_POND = offset(CENTER.southernPond, [
  [-3.4, -1.0], [-1.3, -2.8], [1.8, -2.3], [3.4, -0.4], [2.7, 1.9], [0.2, 2.8],
  [-2.7, 2.1], [-3.8, 0.5],
]);
export const GREAT_LAWN = offset(CENTER.greatLawn, [
  [-7.8, -3.4], [-6.2, -6.2], [-2.2, -7.0], [2.5, -6.7], [6.2, -4.7], [7.2, -0.5],
  [6.7, 3.7], [3.3, 6.0], [-1.6, 6.5], [-5.4, 5.2], [-7.4, 1.5],
]);
export const SHEEP_MEADOW = offset(CENTER.sheepMeadow, [
  [-5.2, -4.3], [-2.2, -5.4], [1.6, -5.0], [4.8, -3.1], [5.8, 0.2], [4.5, 4.0],
  [1.2, 5.1], [-2.8, 4.7], [-5.4, 2.3], [-6.0, -1.0],
]);

export const PARK_WATER = [RESERVOIR, THE_LAKE, HARLEM_MEER, SOUTHERN_POND] as const;
export const PARK_OPEN = [GREAT_LAWN, SHEEP_MEADOW] as const;

const reservoirRunningLoop = [...RESERVOIR.map(([x, z]) => [
  CENTER.reservoir[0] + (x - CENTER.reservoir[0]) * 1.12,
  CENTER.reservoir[1] + (z - CENTER.reservoir[1]) * 1.12,
] as MapPoint), (() => {
  const [x, z] = RESERVOIR[0];
  return [CENTER.reservoir[0] + (x - CENTER.reservoir[0]) * 1.12, CENTER.reservoir[1] + (z - CENTER.reservoir[1]) * 1.12] as MapPoint;
})()];

export const PARK_PATHS: readonly MapPoint[][] = [
  // Jacqueline Kennedy Onassis Reservoir running loop.
  reservoirRunningLoop,
  offset(CENTER.theLake, [[-9.2, -1.0], [-7.2, -6.8], [-1.7, -8.2], [4.5, -7.2], [8.9, -2.0], [8.2, 4.3], [3.3, 8.0], [-2.8, 8.2], [-7.6, 4.0], [-9.2, -1.0]]),
  offset(CENTER.greatLawn, [[-10, -8], [-10.8, -1], [-9.7, 7], [-3, 9], [4, 8], [9.5, 3], [10, -4], [6, -9]]),
  offset(CENTER.mall, [[-3.4, 19], [-3.0, 13], [-2.8, 7], [-2.5, 1], [-2.4, -5], [-2.2, -11], [-2.0, -17], [-1.8, -23]]),
  [[-19, -48], [-15, -57], [-9, -64], [-2, -68], [5, -65], [10, -58], [11, -48]],
  [[-22, -90], [-16, -86], [-8, -86], [0, -89], [8, -86], [14, -79]],
  [[-19, -132], [-14, -140], [-7, -146], [1, -145], [9, -139], [14, -130]],
];

export const CENTRAL_PARK_FEATURES: readonly CentralParkFeatureMetadata[] = [
  { id: 'reservoir', name: '재클린 케네디 오나시스 저수지', kind: 'water', longitude: -73.9665, latitude: 40.7850, position: CENTER.reservoir, source: 'https://assets.centralparknyc.org/media/images/CPCWeb_Downloadablemaps_2022_GeneralCPMap_Final.pdf' },
  { id: 'the-lake', name: '더 레이크와 램블', kind: 'water', longitude: -73.9712, latitude: 40.7757, position: CENTER.theLake, source: 'https://www.centralparknyc.org/articles/landscapes-of-central-park' },
  { id: 'harlem-meer', name: '할렘 미어', kind: 'water', longitude: -73.9527, latitude: 40.7962, position: CENTER.harlemMeer },
  { id: 'southern-pond', name: '서던 연못', kind: 'water', longitude: -73.9750, latitude: 40.7689, position: CENTER.southernPond },
  { id: 'great-lawn', name: '그레이트 론과 야구장', kind: 'meadow', longitude: -73.9665, latitude: 40.7810, position: CENTER.greatLawn },
  { id: 'sheep-meadow', name: '쉽 메도', kind: 'meadow', longitude: -73.9745, latitude: 40.7718, position: CENTER.sheepMeadow },
  { id: 'bethesda-terrace', name: '베데스다 테라스와 분수', kind: 'terrace', longitude: -73.9709, latitude: 40.7743, position: CENTER.bethesdaTerrace, source: 'https://www.centralparknyc.org/locations/bethesda-terrace' },
  { id: 'bow-bridge', name: '보 브리지', kind: 'bridge', longitude: -73.9719, latitude: 40.7759, position: CENTER.bowBridge, source: 'https://www.centralparknyc.org/locations/bow-bridge-boat-landing' },
  { id: 'mall-tree-alley', name: '더 몰 느릅나무 가로수길', kind: 'allee', longitude: -73.9710, latitude: 40.7700, position: CENTER.mall },
];

export const PARK_BOUNDS = PARK.reduce((bounds, [x, z]) => ({ minX: Math.min(bounds.minX, x), maxX: Math.max(bounds.maxX, x), minZ: Math.min(bounds.minZ, z), maxZ: Math.max(bounds.maxZ, z) }), { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity });

export function pointInPolygon(point: MapPoint, polygon: readonly MapPoint[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, zi] = polygon[i]; const [xj, zj] = polygon[j];
    if ((zi > point[1]) !== (zj > point[1]) && point[0] < (xj - xi) * (point[1] - zi) / ((zj - zi) || 1e-9) + xi) inside = !inside;
  }
  return inside;
}

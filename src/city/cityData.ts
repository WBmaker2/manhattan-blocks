import contextPolygons from './data/context-polygons.json';
import { MAP_UNIT_METERS, WORLD_BOUNDS, projectLonLat } from './geography';
import { GRAND_CENTRAL_TERMINAL_METADATA, ROCKEFELLER_CENTER_METADATA, SOUTH_FACADE_FRONT_VECTOR } from './civicLandmarks';
import { HIGH_LINE_FOCUS, HIGH_LINE_ROUTE } from './highLine';
import { BROOKLYN_BRIDGE_FOCUS } from './brooklynBridge';
import { MANHATTAN_BRIDGE_FOCUS, MANHATTAN_BRIDGE_SAFE_ANCHOR } from './manhattanBridge';
import { DUMBO_CAMERA_OFFSET, DUMBO_CENTER, DUMBO_SAFE_ANCHOR, DUMBO_FOCUS } from './dumbo';
import { CENTRAL_PARK_SAFE_ANCHOR } from './centralPark';

/** UI metadata for the local, projected Manhattan data set. */
export type LandmarkId =
  | 'empire' | 'chrysler' | 'wtc' | 'central-park' | 'liberty' | 'times-square'
  | 'rockefeller-center' | 'grand-central' | 'high-line' | 'brooklyn-bridge' | 'manhattan-bridge' | 'dumbo';
export type Landmark = {
  id: LandmarkId;
  name: string;
  subtitle: string;
  x: number;
  z: number;
  /** Tip height in world units for architectural landmarks; zero for parks/plazas. */
  height?: number;
  /** Orbit target height in world units. */
  cameraTarget: number;
  /** Orbit distance in world units. */
  focusDistance: number;
  /** Optional point to center the orbit camera on when the destination is broad. */
  focusX?: number;
  focusZ?: number;
  cameraOffsetX?: number;
  cameraOffsetY?: number;
  cameraOffsetZ?: number;
  /** Walkable anchor used to frame a model while keeping the player on real ground. */
  safeX?: number;
  safeZ?: number;
  color: number;
  description: string;
  source: string;
};

export type Region = { id: string; label: string; subtitle: string; x: number; z: number };

export function projectLocation(lon: number, lat: number): { x: number; z: number } {
  const [x, z] = projectLonLat(lon, lat);
  return { x, z };
}

const empire = projectLocation(-73.9857, 40.7484);
const chrysler = projectLocation(-73.9754, 40.7516);
const wtc = projectLocation(-74.0134, 40.7127);
const centralPark = projectLocation(-73.966, 40.782);
const liberty = projectLocation(-74.0445, 40.68925);
const timesSquare = projectLocation(-73.9855, 40.7580);
const libertySafe = projectLocation(-74.0440, 40.6894);
const rockefeller = { x: ROCKEFELLER_CENTER_METADATA.position[0], z: ROCKEFELLER_CENTER_METADATA.position[1] };
const grandCentral = { x: GRAND_CENTRAL_TERMINAL_METADATA.position[0], z: GRAND_CENTRAL_TERMINAL_METADATA.position[1] };
const highLine = { x: HIGH_LINE_FOCUS.x, z: HIGH_LINE_FOCUS.z };
const highLineSafe = { x: HIGH_LINE_ROUTE[6][0], z: HIGH_LINE_ROUTE[6][1] };
const brooklynBridge = { x: BROOKLYN_BRIDGE_FOCUS.x, z: BROOKLYN_BRIDGE_FOCUS.z };
const brooklynBridgeSafe = { x: BROOKLYN_BRIDGE_FOCUS.x, z: BROOKLYN_BRIDGE_FOCUS.z };
const manhattanBridge = { x: MANHATTAN_BRIDGE_FOCUS.x, z: MANHATTAN_BRIDGE_FOCUS.z };
const dumbo = { x: DUMBO_CENTER[0], z: DUMBO_CENTER[1] };

export const LANDMARKS: Landmark[] = [
  {
    id: 'empire', name: '엠파이어 스테이트 빌딩', subtitle: '5번가 · 1931', ...empire,
    height: 443.2 / MAP_UNIT_METERS, cameraTarget: (443.2 / MAP_UNIT_METERS) * 0.42, focusDistance: (443.2 / MAP_UNIT_METERS) * 2.1, color: 0xc88962,
    description: '따뜻한 석회암 아르데코 양식의 계단식 외관과 강한 수직 기둥, 가느다란 타워, 계류용 마스트와 안테나가 있는 전망대 왕관을 살펴봅니다.',
    source: 'https://www.esbnyc.com/about/architecture-design',
  },
  {
    id: 'chrysler', name: '크라이슬러 빌딩', subtitle: '렉싱턴 애비뉴 · 1930', ...chrysler,
    height: 319 / MAP_UNIT_METERS, cameraTarget: (319 / MAP_UNIT_METERS) * 0.42, focusDistance: (319 / MAP_UNIT_METERS) * 2.1, color: 0xb8c7c5,
    description: '흰 석조 타워가 계단식으로 솟아 일곱 개의 스테인리스 왕관 아치, 어두운 삼각형 선버스트 창, 가느다란 첨탑으로 이어집니다.',
    source: 'https://chryslerbuilding.com/history/',
  },
  {
    id: 'wtc', name: '원 월드 트레이드 센터', subtitle: '로어 맨해튼 · 2014', ...wtc,
    height: 541.3 / MAP_UNIT_METERS, cameraTarget: (541.3 / MAP_UNIT_METERS) * 0.42, focusDistance: (541.3 / MAP_UNIT_METERS) * 2.1, color: 0x6d9ba9,
    description: '정육면체 기단 위로 여덟 개의 모서리를 깎은 삼각형 면과 팔각형 중간부, 푸른 반사 유리, 긴 통신 첨탑이 이어집니다.',
    source: 'https://www.som.com/projects/one-world-trade-center/',
  },
  {
    id: 'central-park', name: '센트럴 파크', subtitle: '저수지에서 베데스다까지 · 1858', ...centralPark,
    cameraTarget: 0.8, focusDistance: 170, focusX: centralPark.x, focusZ: centralPark.z, safeX: CENTRAL_PARK_SAFE_ANCHOR[0], safeZ: CENTRAL_PARK_SAFE_ANCHOR[1],
    color: 0x72966a,
    description: '실제 공원 배치를 참고해 저수지, 더 레이크와 램블, 그레이트 론과 야구장, 쉽 메도, 북쪽 숲과 할렘 미어, 남쪽 연못, 구불구불한 산책로와 나무 군락, 베데스다 테라스, 보 브리지를 둘러볼 수 있습니다.',
    source: 'https://www.centralparknyc.org/locations/bethesda-terrace',
  },
  {
    id: 'liberty', name: '자유의 여신상', subtitle: '리버티 아일랜드 · 1886', ...liberty,
    height: 93 / MAP_UNIT_METERS, cameraTarget: 1.8, focusDistance: 7.2, focusX: liberty.x, focusZ: liberty.z, safeX: libertySafe.x, safeZ: libertySafe.z,
    color: 0x5f9d88,
    description: '실제 리버티 아일랜드 지형 위에 태블릿과 치켜든 횃불, 일곱 갈래 왕관을 갖춘 산화 구리 조각상과 받침대, 별 모양 요새를 표현했습니다.',
    source: 'https://www.nps.gov/stli/learn/statue-of-liberty-facts.htm',
  },
  {
    id: 'times-square', name: '타임스 스퀘어', subtitle: '브로드웨이 / 7번가 · 47번가', ...timesSquare,
    cameraTarget: 2.5, focusDistance: 14, focusX: timesSquare.x, focusZ: timesSquare.z - 1,
    cameraOffsetX: 0, cameraOffsetY: 5.5, cameraOffsetZ: 6,
    color: 0xe35d4f,
    description: '브로드웨이와 7번가가 만나는 보행자 광장으로, 붉은 TKTS 계단과 주변 타워에 들어선 빛나는 파사드 광고판을 담았습니다.',
    source: 'https://www.timessquarenyc.org/entertainment/tkts-times-square',
  },
  {
    id: 'rockefeller-center', name: '록펠러 센터', subtitle: '30 록 · 1939', ...rockefeller,
    height: ROCKEFELLER_CENTER_METADATA.tipHeightUnits, cameraTarget: ROCKEFELLER_CENTER_METADATA.focusTarget.y, focusDistance: 25,
    focusX: rockefeller.x, focusZ: rockefeller.z, cameraOffsetX: SOUTH_FACADE_FRONT_VECTOR.x * 24, cameraOffsetY: 8, cameraOffsetZ: SOUTH_FACADE_FRONT_VECTOR.z * 24,
    safeX: rockefeller.x + 5.5, safeZ: rockefeller.z + 4.5, color: 0xc5ad80,
    description: '높은 30 록 타워와 계단식 후퇴, 수직 창 리브, 채널 가든, 황금빛 프로메테우스가 어우러진 석회암 아르데코 구성입니다.',
    source: 'https://www.rockefellercenter.com/leasing/30-rockefeller-plaza',
  },
  {
    id: 'grand-central', name: '그랜드 센트럴 터미널', subtitle: '파크 애비뉴 · 1913', ...grandCentral,
    height: GRAND_CENTRAL_TERMINAL_METADATA.tipHeightUnits, cameraTarget: GRAND_CENTRAL_TERMINAL_METADATA.focusTarget.y, focusDistance: 7,
    focusX: grandCentral.x, focusZ: grandCentral.z, cameraOffsetX: SOUTH_FACADE_FRONT_VECTOR.x * 11, cameraOffsetY: 3.5, cameraOffsetZ: SOUTH_FACADE_FRONT_VECTOR.z * 11,
    safeX: grandCentral.x + 5.8, safeZ: grandCentral.z + 5.8, color: 0xd7bd8c,
    description: '보자르 양식 터미널 파사드에 세 개의 기념비적 아치형 창과 기둥, 중앙 시계, 지붕 위 머큐리 조각군을 배치했습니다.',
    source: 'https://m.grandcentralterminal.com/what-to-see/',
  },
  {
    id: 'high-line', name: '하이 라인', subtitle: '웨스트 사이드 고가 공원 · 2009', ...highLine,
    height: 0.9, cameraTarget: HIGH_LINE_FOCUS.y, focusDistance: 80,
    focusX: highLine.x, focusZ: highLine.z, cameraOffsetX: 56, cameraOffsetY: 50, cameraOffsetZ: 56,
    safeX: highLineSafe.x, safeZ: highLineSafe.z, color: 0x83a778,
    description: '옛 철도 노선을 따라 식재 화단, 오래된 선로, 철제 지지대, 난간, 벤치와 걸을 수 있는 데크가 이어지는 고가 녹지 회랑입니다.',
    source: 'https://files.thehighline.org/pdf/high_line_at_the_rail_yards_press_kit.pdf',
  },
  {
    id: 'brooklyn-bridge', name: '브루클린 브리지', subtitle: '이스트강 횡단 · 1883', ...brooklynBridge,
    height: 3.5, cameraTarget: 1.35, focusDistance: 25,
    focusX: brooklynBridge.x, focusZ: brooklynBridge.z, cameraOffsetX: 18, cameraOffsetY: 12, cameraOffsetZ: 18,
    safeX: brooklynBridgeSafe.x, safeZ: brooklynBridgeSafe.z, color: 0xbba480,
    description: '쌍둥이 고딕 석조 타워가 도로와 고가 보행 데크 위의 현수 곡선과 대각선 케이블을 지탱하며 양쪽 강변으로 이어집니다.',
    source: 'https://www.nyc.gov/html/dot/html/infrastructure/brooklyn-bridge.shtml',
  },
  {
    id: 'manhattan-bridge', name: '맨해튼 브리지', subtitle: '이스트강 횡단 · 1909', ...manhattanBridge,
    height: 3.25, cameraTarget: MANHATTAN_BRIDGE_FOCUS.y, focusDistance: 25, focusX: manhattanBridge.x, focusZ: manhattanBridge.z,
    cameraOffsetX: 15, cameraOffsetY: 9, cameraOffsetZ: 15, safeX: MANHATTAN_BRIDGE_SAFE_ANCHOR.x, safeZ: MANHATTAN_BRIDGE_SAFE_ANCHOR.z, color: 0x8ca8a2,
    description: '격자형 타워와 쌍둥이 케이블, 높인 보행 데크로 차이나타운과 덤보를 잇는 강철빛 현수교입니다.',
    source: 'https://www.nyc.gov/html/dot/html/infrastructure/manhattan-bridge.shtml',
  },
  {
    id: 'dumbo', name: '덤보', subtitle: '워싱턴 스트리트 · 브루클린 강변', ...dumbo,
    height: 3.9, cameraTarget: DUMBO_FOCUS.y, focusDistance: 11, focusX: DUMBO_FOCUS.x, focusZ: DUMBO_FOCUS.z,
    cameraOffsetX: DUMBO_CAMERA_OFFSET.x, cameraOffsetY: DUMBO_CAMERA_OFFSET.y, cameraOffsetZ: DUMBO_CAMERA_OFFSET.z, safeX: DUMBO_SAFE_ANCHOR[0], safeZ: DUMBO_SAFE_ANCHOR[1], color: 0xb06e56,
    description: '벽돌 저층 창고 지구와 자갈길, 강변 철로, 맨해튼 브리지 타워를 바라보는 액자가 있는 풍경입니다.',
    source: 'https://www.dumbo.nyc/',
  },
];

export const REGIONS: Region[] = [
  { id: 'full', label: '맨해튼 전체', subtitle: '배터리에서 인우드까지 + 리버티 아일랜드', ...projectLocation(-73.98, 40.79) },
];

/** Projected outline sampled from the NYC borough boundary snapshot. */
export const ISLAND_OUTLINE = contextPolygons.rings
  .filter((ring) => ring.kind === 'manhattan')
  .map((ring) => ring.points.map(([x, z]) => ({ x, z })));

export const CITY = {
  unitMetres: MAP_UNIT_METERS,
  bounds: WORLD_BOUNDS,
  park: {
    ...projectLocation(-73.965, 40.782),
    width: Math.abs(projectLocation(-73.949, 40.782).x - projectLocation(-73.981, 40.782).x),
    depth: Math.abs(projectLocation(-73.965, 40.768).z - projectLocation(-73.965, 40.797).z),
  },
} as const;

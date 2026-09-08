import contextPolygons from './data/context-polygons.json';
import { MAP_UNIT_METERS, WORLD_BOUNDS, projectLonLat } from './geography';
import { GRAND_CENTRAL_TERMINAL_METADATA, ROCKEFELLER_CENTER_METADATA, SOUTH_FACADE_FRONT_VECTOR } from './civicLandmarks';
import { HIGH_LINE_FOCUS, HIGH_LINE_ROUTE } from './highLine';
import { BROOKLYN_BRIDGE_FOCUS } from './brooklynBridge';
import { MANHATTAN_BRIDGE_FOCUS, MANHATTAN_BRIDGE_SAFE_ANCHOR } from './manhattanBridge';
import { DUMBO_CAMERA_OFFSET, DUMBO_CENTER, DUMBO_SAFE_ANCHOR, DUMBO_FOCUS } from './dumbo';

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
    id: 'empire', name: 'Empire State Building', subtitle: 'Fifth Avenue · 1931', ...empire,
    height: 443.2 / MAP_UNIT_METERS, cameraTarget: (443.2 / MAP_UNIT_METERS) * 0.42, focusDistance: (443.2 / MAP_UNIT_METERS) * 2.1, color: 0xc88962,
    description: 'Warm limestone Art Deco setbacks, strong vertical piers, a narrow shaft and the observation crown with its mooring mast and antenna.',
    source: 'https://www.esbnyc.com/about/architecture-design',
  },
  {
    id: 'chrysler', name: 'Chrysler Building', subtitle: 'Lexington Avenue · 1930', ...chrysler,
    height: 319 / MAP_UNIT_METERS, cameraTarget: (319 / MAP_UNIT_METERS) * 0.42, focusDistance: (319 / MAP_UNIT_METERS) * 2.1, color: 0xb8c7c5,
    description: 'A white masonry tower rises through setbacks to seven stainless steel crown arches, dark triangular sunburst windows and a slender needle.',
    source: 'https://chryslerbuilding.com/history/',
  },
  {
    id: 'wtc', name: 'One World Trade Center', subtitle: 'Lower Manhattan · 2014', ...wtc,
    height: 541.3 / MAP_UNIT_METERS, cameraTarget: (541.3 / MAP_UNIT_METERS) * 0.42, focusDistance: (541.3 / MAP_UNIT_METERS) * 2.1, color: 0x6d9ba9,
    description: 'A cubic podium leads into eight chamfered triangular faces, an octagonal middle, blue reflective glazing and a long communication spire.',
    source: 'https://www.som.com/projects/one-world-trade-center/',
  },
  {
    id: 'central-park', name: 'Central Park', subtitle: 'Reservoir to Bethesda · 1858', ...centralPark,
    cameraTarget: 0.8, focusDistance: 170, focusX: centralPark.x, focusZ: centralPark.z,
    color: 0x72966a,
    description: 'A geographic study of the park with the Reservoir, The Lake, Great Lawn, Sheep Meadow, winding paths, clustered trees, Bethesda Terrace and Bow Bridge.',
    source: 'https://www.centralparknyc.org/locations/bethesda-terrace',
  },
  {
    id: 'liberty', name: 'Statue of Liberty', subtitle: 'Liberty Island · 1886', ...liberty,
    height: 93 / MAP_UNIT_METERS, cameraTarget: 1.8, focusDistance: 7.2, focusX: liberty.x, focusZ: liberty.z, safeX: libertySafe.x, safeZ: libertySafe.z,
    color: 0x5f9d88,
    description: 'A stylized oxidized-copper figure on a pedestal and star fort, with tablet, raised torch and seven crown rays on real Liberty Island ground.',
    source: 'https://www.nps.gov/stli/learn/statue-of-liberty-facts.htm',
  },
  {
    id: 'times-square', name: 'Times Square', subtitle: 'Broadway / 7th Avenue · 47th St', ...timesSquare,
    cameraTarget: 2.5, focusDistance: 14, focusX: timesSquare.x, focusZ: timesSquare.z - 1,
    cameraOffsetX: 0, cameraOffsetY: 5.5, cameraOffsetZ: 6,
    color: 0xe35d4f,
    description: 'A pedestrian plaza at the Broadway and Seventh Avenue crossing, with the red TKTS stairs and luminous facade billboards built into the surrounding towers.',
    source: 'https://www.timessquarenyc.org/entertainment/tkts-times-square',
  },
  {
    id: 'rockefeller-center', name: 'Rockefeller Center', subtitle: '30 Rock · 1939', ...rockefeller,
    height: ROCKEFELLER_CENTER_METADATA.tipHeightUnits, cameraTarget: ROCKEFELLER_CENTER_METADATA.focusTarget.y, focusDistance: 25,
    focusX: rockefeller.x, focusZ: rockefeller.z, cameraOffsetX: SOUTH_FACADE_FRONT_VECTOR.x * 24, cameraOffsetY: 8, cameraOffsetZ: SOUTH_FACADE_FRONT_VECTOR.z * 24,
    safeX: rockefeller.x + 5.5, safeZ: rockefeller.z + 4.5, color: 0xc5ad80,
    description: 'A limestone Art Deco composition with a tall 30 Rock slab, stepped setbacks, vertical window ribs, the Channel Gardens and a golden Prometheus figure.',
    source: 'https://www.rockefellercenter.com/leasing/30-rockefeller-plaza',
  },
  {
    id: 'grand-central', name: 'Grand Central Terminal', subtitle: 'Park Avenue · 1913', ...grandCentral,
    height: GRAND_CENTRAL_TERMINAL_METADATA.tipHeightUnits, cameraTarget: GRAND_CENTRAL_TERMINAL_METADATA.focusTarget.y, focusDistance: 7,
    focusX: grandCentral.x, focusZ: grandCentral.z, cameraOffsetX: SOUTH_FACADE_FRONT_VECTOR.x * 11, cameraOffsetY: 3.5, cameraOffsetZ: SOUTH_FACADE_FRONT_VECTOR.z * 11,
    safeX: grandCentral.x + 5.8, safeZ: grandCentral.z + 5.8, color: 0xd7bd8c,
    description: 'The Beaux-Arts terminal facade is framed by three monumental arched windows, columns, a central clock and the sculptural Mercury group above the roof.',
    source: 'https://m.grandcentralterminal.com/what-to-see/',
  },
  {
    id: 'high-line', name: 'High Line', subtitle: 'West Side elevated park · 2009', ...highLine,
    height: 0.9, cameraTarget: HIGH_LINE_FOCUS.y, focusDistance: 80,
    focusX: highLine.x, focusZ: highLine.z, cameraOffsetX: 56, cameraOffsetY: 50, cameraOffsetZ: 56,
    safeX: highLineSafe.x, safeZ: highLineSafe.z, color: 0x83a778,
    description: 'An elevated green corridor follows the former rail line with planted beds, old tracks, steel supports, railings, benches and a walkable deck.',
    source: 'https://files.thehighline.org/pdf/high_line_at_the_rail_yards_press_kit.pdf',
  },
  {
    id: 'brooklyn-bridge', name: 'Brooklyn Bridge', subtitle: 'East River crossing · 1883', ...brooklynBridge,
    height: 3.5, cameraTarget: 1.35, focusDistance: 25,
    focusX: brooklynBridge.x, focusZ: brooklynBridge.z, cameraOffsetX: 18, cameraOffsetY: 12, cameraOffsetZ: 18,
    safeX: brooklynBridgeSafe.x, safeZ: brooklynBridgeSafe.z, color: 0xbba480,
    description: 'Twin Gothic masonry towers carry suspension curves and diagonal stays over the road and elevated pedestrian deck, with landings at both shores.',
    source: 'https://www.nyc.gov/html/dot/html/infrastructure/brooklyn-bridge.shtml',
  },
  {
    id: 'manhattan-bridge', name: 'Manhattan Bridge', subtitle: 'East River crossing · 1909', ...manhattanBridge,
    height: 3.25, cameraTarget: MANHATTAN_BRIDGE_FOCUS.y, focusDistance: 25, focusX: manhattanBridge.x, focusZ: manhattanBridge.z,
    cameraOffsetX: 15, cameraOffsetY: 9, cameraOffsetZ: 15, safeX: MANHATTAN_BRIDGE_SAFE_ANCHOR.x, safeZ: MANHATTAN_BRIDGE_SAFE_ANCHOR.z, color: 0x8ca8a2,
    description: 'A steel blue suspension bridge with open braced towers, twin cables and a raised pedestrian deck connecting Chinatown to DUMBO.',
    source: 'https://www.nyc.gov/html/dot/html/infrastructure/manhattan-bridge.shtml',
  },
  {
    id: 'dumbo', name: 'DUMBO', subtitle: 'Washington Street · Brooklyn waterfront', ...dumbo,
    height: 3.9, cameraTarget: DUMBO_FOCUS.y, focusDistance: 11, focusX: DUMBO_FOCUS.x, focusZ: DUMBO_FOCUS.z,
    cameraOffsetX: DUMBO_CAMERA_OFFSET.x, cameraOffsetY: DUMBO_CAMERA_OFFSET.y, cameraOffsetZ: DUMBO_CAMERA_OFFSET.z, safeX: DUMBO_SAFE_ANCHOR[0], safeZ: DUMBO_SAFE_ANCHOR[1], color: 0xb06e56,
    description: 'A low-rise brick warehouse district with cobblestone streets, waterfront rails and a framed view toward the Manhattan Bridge towers.',
    source: 'https://www.dumbo.nyc/',
  },
];

export const REGIONS: Region[] = [
  { id: 'full', label: 'Full Manhattan', subtitle: 'Battery to Inwood + Liberty Island', ...projectLocation(-73.98, 40.79) },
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

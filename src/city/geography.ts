/** Shared geographic projection for the whole NYC study scene.
 *
 * Source coordinates are WGS84 longitude/latitude. World units are 25 metres
 * on every axis, including building heights; keeping this here prevents the
 * overview, labels, landmarks, and collision system from drifting apart.
 */
export const MAP_UNIT_METERS = 25;
export const ORIGIN = { lon: -73.98, lat: 40.76 } as const;
export const PROJECTION_ROTATION_DEGREES = 29;
const ANGLE = PROJECTION_ROTATION_DEGREES * Math.PI / 180;
const COS = Math.cos(ANGLE);
const SIN = Math.sin(ANGLE);

export type LonLat = readonly [lon: number, lat: number];
export type MapPoint = readonly [x: number, z: number];
export type MapBounds = { minX: number; maxX: number; minZ: number; maxZ: number };

/** Convert WGS84 lon/lat to the rotated 25m world coordinate system. */
export function projectLonLat(lon: number, lat: number): MapPoint {
  const easting = (lon - ORIGIN.lon) * 84380;
  const northing = (lat - ORIGIN.lat) * 111320;
  return [
    (easting * COS - northing * SIN) / MAP_UNIT_METERS,
    -(northing * COS + easting * SIN) / MAP_UNIT_METERS,
  ];
}

export function projectLonLatPair(pair: LonLat): MapPoint {
  return projectLonLat(pair[0], pair[1]);
}

/** Inverse projection, useful for scale labels and data inspection. */
export function unprojectMapPoint(x: number, z: number): LonLat {
  const easting = (x * COS - z * SIN) * MAP_UNIT_METERS;
  const northing = (-x * SIN - z * COS) * MAP_UNIT_METERS;
  return [ORIGIN.lon + easting / 84380, ORIGIN.lat + northing / 111320];
}

export const LANDMARK_CENTERS = {
  empire: projectLonLat(-73.9857, 40.7484),
  chrysler: projectLonLat(-73.9754, 40.7516),
  wtc: projectLonLat(-74.0134, 40.7127),
} as const;

export const CENTRAL_PARK_CENTER = projectLonLat(-73.966, 40.782);
export const TIMES_SQUARE_CENTER = projectLonLat(-73.9855, 40.7580);
export const LIBERTY_ISLAND_CENTER = projectLonLat(-74.0445, 40.68925);
/** Small real-ground envelope around the Liberty Island model and its anchor. */
export const LIBERTY_ISLAND_BOUNDS: MapBounds = { minX: -46, maxX: -28, minZ: 370, maxZ: 394 };

export const LANDMARK_MODEL_EXCLUSION_RADIUS = 2.2;

export const CENTRAL_PARK_CORNERS = {
  southwest: projectLonLat(-73.9819, 40.7681),
  northwest: projectLonLat(-73.958, 40.8005),
  southeast: projectLonLat(-73.973, 40.7644),
  northeast: projectLonLat(-73.9493, 40.7969),
} as const;

export const CENTRAL_PARK_BOUNDS: MapBounds = {
  minX: Math.min(CENTRAL_PARK_CORNERS.southwest[0], CENTRAL_PARK_CORNERS.northwest[0], CENTRAL_PARK_CORNERS.southeast[0], CENTRAL_PARK_CORNERS.northeast[0]),
  maxX: Math.max(CENTRAL_PARK_CORNERS.southwest[0], CENTRAL_PARK_CORNERS.northwest[0], CENTRAL_PARK_CORNERS.southeast[0], CENTRAL_PARK_CORNERS.northeast[0]),
  minZ: Math.min(CENTRAL_PARK_CORNERS.southwest[1], CENTRAL_PARK_CORNERS.northwest[1], CENTRAL_PARK_CORNERS.southeast[1], CENTRAL_PARK_CORNERS.northeast[1]),
  maxZ: Math.max(CENTRAL_PARK_CORNERS.southwest[1], CENTRAL_PARK_CORNERS.northwest[1], CENTRAL_PARK_CORNERS.southeast[1], CENTRAL_PARK_CORNERS.northeast[1]),
};

/** Render bounds cover Battery through Inwood plus a narrow contextual shore. */
export const MANHATTAN_BOUNDS: MapBounds = { minX: -125, maxX: 150, minZ: -605, maxZ: 405 };
export const WORLD_BOUNDS: MapBounds = { minX: -175, maxX: 200, minZ: -655, maxZ: 410 };

export type DistrictId = 'financial' | 'downtown' | 'midtown' | 'upper-west' | 'upper-east' | 'harlem' | 'washington-heights' | 'inwood';
export type DistrictTeleport = { id: DistrictId; label: string; subtitle: string; position: MapPoint };

export const DISTRICT_TELEPORTS: readonly DistrictTeleport[] = [
  { id: 'financial', label: 'Financial District', subtitle: 'Battery Park · WTC', position: LANDMARK_CENTERS.wtc },
  { id: 'downtown', label: 'SoHo / Greenwich Village', subtitle: 'Tribeca · Hudson piers', position: projectLonLat(-74.001, 40.728) },
  { id: 'midtown', label: 'Midtown', subtitle: 'Empire State · Chrysler', position: LANDMARK_CENTERS.empire },
  { id: 'upper-west', label: 'Upper West Side', subtitle: 'Riverside · Central Park', position: projectLonLat(-73.985, 40.789) },
  { id: 'upper-east', label: 'Upper East Side', subtitle: 'Park Avenue · East River', position: projectLonLat(-73.958, 40.779) },
  { id: 'harlem', label: 'Harlem', subtitle: '125th Street · East River', position: projectLonLat(-73.946, 40.810) },
  { id: 'washington-heights', label: 'Washington Heights', subtitle: 'George Washington Bridge', position: projectLonLat(-73.947, 40.848) },
  { id: 'inwood', label: 'Inwood', subtitle: 'Northern tip · Spuyten Duyvil', position: projectLonLat(-73.926, 40.872) },
];

export const DATA_COVERAGE = {
  southLatitude: 40.70,
  northLatitude: 40.90,
  sourceBuildingDataset: '5zhs-2jue',
  sourceBoundaryDataset: 'gthc-hcne',
} as const;

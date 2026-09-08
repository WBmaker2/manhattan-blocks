import * as THREE from 'three';
import {
  addBand,
  addBox,
  addCylinder,
  addFacadeWindows,
  addFacetedWtcShell,
  createWtcFacetedGeometry,
  addInstancedBoxes,
  addSteppedArc,
  addTriangle,
  type BoxRecord,
  type Face,
} from './landmarkGeometry';

export const LANDMARK_UNIT_METERS = 25;
export const MANHATTAN_ORIGIN = { lon: -73.98, lat: 40.76 } as const;
export const MANHATTAN_ROTATION_DEGREES = 29;

export type LandmarkId = 'empire' | 'chrysler' | 'wtc';
export type ProjectedCoordinate = { x: number; z: number };
export type LandmarkFootprint = { id: LandmarkId; x: number; z: number; w: number; d: number; h: number };
export type LandmarkMetadata = {
  id: LandmarkId;
  name: string;
  longitude: number;
  latitude: number;
  position: ProjectedCoordinate;
  roofHeightMeters: number;
  tipHeightMeters: number;
  roofHeightUnits: number;
  tipHeightUnits: number;
  cameraTarget: { x: number; y: number; z: number };
  footprint: LandmarkFootprint;
};

export type LandmarkScene = THREE.Group & {
  userData: THREE.Group['userData'] & {
    coordinateSystem?: string;
    landmarks?: Record<LandmarkId, LandmarkMetadata>;
    footprints?: LandmarkFootprint[];
  };
};

export type LandmarkBundle = {
  group: LandmarkScene;
  footprints: LandmarkFootprint[];
  metadata: Record<LandmarkId, LandmarkMetadata>;
};

export type CreateLandmarksOptions = {
  project?: (longitude: number, latitude: number) => ProjectedCoordinate;
};

type LandmarkMaterials = {
  limestone: THREE.MeshStandardMaterial;
  limestoneLight: THREE.MeshStandardMaterial;
  limestoneShadow: THREE.MeshStandardMaterial;
  empireWindow: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  whiteMasonry: THREE.MeshStandardMaterial;
  chryslerWindow: THREE.MeshStandardMaterial;
  chryslerSteel: THREE.MeshStandardMaterial;
  chryslerShadow: THREE.MeshStandardMaterial;
  wtcGlass: THREE.MeshStandardMaterial;
  wtcGlassDark: THREE.MeshStandardMaterial;
  wtcMullion: THREE.MeshStandardMaterial;
  spire: THREE.MeshStandardMaterial;
};

function makeMaterials(): LandmarkMaterials {
  const doubleSided = { side: THREE.DoubleSide } as const;
  return {
    limestone: new THREE.MeshStandardMaterial({ color: 0xc9b690, roughness: 0.84 }),
    limestoneLight: new THREE.MeshStandardMaterial({ color: 0xe3d1aa, roughness: 0.7 }),
    limestoneShadow: new THREE.MeshStandardMaterial({ color: 0x796b58, roughness: 0.9 }),
    empireWindow: new THREE.MeshStandardMaterial({ color: 0x1e343b, roughness: 0.26, metalness: 0.28, emissive: 0x9c652f, emissiveIntensity: 0.12 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xb9c1bd, roughness: 0.36, metalness: 0.34 }),
    whiteMasonry: new THREE.MeshStandardMaterial({ color: 0xe4e0d5, roughness: 0.7 }),
    chryslerWindow: new THREE.MeshStandardMaterial({ color: 0x182c36, roughness: 0.25, metalness: 0.4, ...doubleSided }),
    chryslerSteel: new THREE.MeshStandardMaterial({ color: 0xd9dedf, roughness: 0.36, metalness: 0.32, emissive: 0x252a2a, emissiveIntensity: 0.04 }),
    chryslerShadow: new THREE.MeshStandardMaterial({ color: 0x142b35, roughness: 0.34, metalness: 0.28, ...doubleSided }),
    wtcGlass: new THREE.MeshStandardMaterial({ color: 0x4a8eaa, roughness: 0.28, metalness: 0.22, emissive: 0x18526a, emissiveIntensity: 0.12 }),
    wtcGlassDark: new THREE.MeshStandardMaterial({ color: 0x173d55, roughness: 0.18, metalness: 0.65, ...doubleSided }),
    wtcMullion: new THREE.MeshStandardMaterial({ color: 0xb8d0d2, roughness: 0.35, metalness: 0.3 }),
    spire: new THREE.MeshStandardMaterial({ color: 0xd4d8cc, roughness: 0.36, metalness: 0.34 }),
  };
}

function addFourFaceWindows(
  group: THREE.Group,
  material: THREE.Material,
  width: number,
  depth: number,
  baseY: number,
  floors: number,
  columns: number,
  name: string,
): void {
  const records: BoxRecord[] = [];
  for (const face of ['front', 'back', 'left', 'right'] as Face[]) addFacadeWindows(group, records, face, 0, width, depth, baseY, floors, columns, material);
  addInstancedBoxes(group, name, records, material);
}

// Height and crown references: https://www.esbnyc.com/about/facts-figures and
// https://www.esbnyc.com/about/architecture-design
function createEmpire(materials: LandmarkMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'landmark-empire-state';

  addBox(group, 'empire-podium', 0, 0, 0, 3.9, 1.55, 3.45, materials.limestone);
  addBox(group, 'empire-podium-cap', 0, 1.55, 0, 3.55, 0.18, 3.14, materials.limestoneLight);
  addBox(group, 'empire-base-setback', 0, 1.73, 0, 3.28, 2.0, 2.92, materials.limestone);
  addBox(group, 'empire-second-setback', 0, 3.73, 0, 2.84, 1.85, 2.56, materials.limestone);
  addBox(group, 'empire-shaft', 0, 5.58, 0, 2.22, 6.08, 2.05, materials.limestone);
  addBox(group, 'empire-upper-setback', 0, 11.66, 0, 1.78, 1.45, 1.66, materials.limestone);
  addBox(group, 'empire-observation-setback', 0, 13.11, 0, 1.5, 1.1, 1.38, materials.limestone);
  addBox(group, 'empire-crown', 0, 14.21, 0, 1.18, 1.03, 1.12, materials.limestoneLight);
  for (const y of [1.55, 3.73, 5.58, 11.66, 13.11, 14.21, 15.18]) addBand(group, `empire-setback-band-${y}`, y, Math.max(1.18, 3.9 - y * 0.17), Math.max(1.1, 3.45 - y * 0.15), materials.limestoneLight);

  addFourFaceWindows(group, materials.empireWindow, 3.24, 2.88, 1.92, 3, 10, 'empire-base-window-grid');
  addFourFaceWindows(group, materials.empireWindow, 2.78, 2.52, 3.92, 3, 8, 'empire-second-window-grid');
  addFourFaceWindows(group, materials.empireWindow, 2.16, 2.0, 5.74, 10, 6, 'empire-shaft-window-grid');
  addFourFaceWindows(group, materials.empireWindow, 1.7, 1.58, 11.82, 2, 5, 'empire-upper-window-grid');
  const ribs: BoxRecord[] = [];
  for (let index = 0; index < 7; index += 1) {
    const offset = -0.86 + index * 0.287;
    ribs.push({ x: offset, y: 5.6, z: -1.09, w: 0.075, h: 7.35, d: 0.09 });
    ribs.push({ x: offset, y: 5.6, z: 1.09, w: 0.075, h: 7.35, d: 0.09 });
    ribs.push({ x: -1.09, y: 5.6, z: offset, w: 0.09, h: 7.35, d: 0.075 });
    ribs.push({ x: 1.09, y: 5.6, z: offset, w: 0.09, h: 7.35, d: 0.075 });
  }
  addInstancedBoxes(group, 'empire-art-deco-vertical-piers', ribs, materials.limestoneLight);
  addCylinder(group, 'empire-observation-rim', 0, 15.24, 0, 0.56, 0.18, materials.steel, 8);
  addBox(group, 'empire-mooring-mast-base', 0, 15.42, 0, 0.32, 0.62, 0.32, materials.steel);
  addCylinder(group, 'empire-mooring-mast-lower', 0, 16.04, 0, 0.105, 0.95, materials.steel, 8);
  addCylinder(group, 'empire-mooring-mast-upper', 0, 16.99, 0, 0.065, 0.65, materials.steel, 8);
  addCylinder(group, 'empire-antenna', 0, 17.64, 0, 0.028, 0.088, materials.spire, 6);
  return group;
}

// Crown references: https://chryslerbuilding.com/history/ and
// https://www.govinfo.gov/content/pkg/GOVPUB-NF3-PURL-gpo8041/pdf/GOVPUB-NF3-PURL-gpo8041.pdf
function addChryslerSunburst(group: THREE.Group, materials: LandmarkMaterials): void {
  const faces: Face[] = ['front', 'back', 'left', 'right'];
  for (const face of faces) {
    for (let tier = 0; tier < 7; tier += 1) {
      const radius = 1.3 - tier * 0.17;
      const centerY = 8.1 + tier * 0.28;
      const faceOffset = radius * 0.95;
      addSteppedArc(group, `chrysler-${face}-rising-arch-${tier + 1}`, face, radius, centerY, materials.chryslerSteel, 13, faceOffset);
      const wedges = tier < 2 ? 5 : 3;
      for (let wedge = 0; wedge < wedges; wedge += 1) {
        const start = Math.PI - (wedge + 1) * Math.PI / (wedges + 1);
        const end = Math.PI - (wedge + 2) * Math.PI / (wedges + 1);
        const innerRadius = radius * 0.8;
        addTriangle(
          group,
          `chrysler-${face}-tier-${tier + 1}-sunburst-${wedge + 1}`,
          face,
          [0, centerY + 0.02],
          [Math.cos(start) * innerRadius, centerY + Math.sin(start) * innerRadius],
          [Math.cos(end) * innerRadius, centerY + Math.sin(end) * innerRadius],
          materials.chryslerShadow,
          faceOffset,
        );
      }
    }
  }
}

function addChryslerEagle(group: THREE.Group, x: number, z: number, rotation: number, materials: LandmarkMaterials): void {
  addBox(group, 'chrysler-eagle-body', x, 9.23, z, 0.22, 0.4, 0.2, materials.chryslerSteel, rotation);
  addBox(group, 'chrysler-eagle-left-wing', x - Math.cos(rotation) * 0.27, 9.4, z - Math.sin(rotation) * 0.27, 0.42, 0.1, 0.1, materials.chryslerSteel, rotation - 0.45);
  addBox(group, 'chrysler-eagle-right-wing', x + Math.cos(rotation) * 0.27, 9.4, z + Math.sin(rotation) * 0.27, 0.42, 0.1, 0.1, materials.chryslerSteel, rotation + 0.45);
}

function createChrysler(materials: LandmarkMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'landmark-chrysler-building';
  addBox(group, 'chrysler-white-base', 0, 0, 0, 3.72, 1.55, 3.28, materials.whiteMasonry);
  addBox(group, 'chrysler-main-tower', 0, 1.55, 0, 3.18, 5.15, 2.86, materials.whiteMasonry);
  addBox(group, 'chrysler-setback', 0, 6.7, 0, 2.62, 1.12, 2.4, materials.whiteMasonry);
  addBox(group, 'chrysler-crown-base', 0, 7.82, 0, 2.44, 0.72, 2.25, materials.whiteMasonry);
  for (let tier = 0; tier < 7; tier += 1) {
    const radius = 1.3 - tier * 0.17;
    const crownTier = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(0.12, radius * 0.86), radius * 1.04, 0.48, 8), materials.chryslerSteel);
    crownTier.name = `chrysler-solid-crown-tier-${tier + 1}`;
    crownTier.position.y = 8.1 + tier * 0.28;
    crownTier.castShadow = true;
    crownTier.receiveShadow = true;
    group.add(crownTier);
  }
  addFourFaceWindows(group, materials.chryslerWindow, 3.08, 2.76, 1.72, 9, 9, 'chrysler-thin-window-grids');
  const masonryBands: BoxRecord[] = [];
  for (let index = 0; index < 9; index += 1) {
    const y = 1.63 + index * 0.56;
    masonryBands.push({ x: 0, y, z: -1.62, w: 3.18, h: 0.06, d: 0.06 });
    masonryBands.push({ x: 0, y, z: 1.62, w: 3.18, h: 0.06, d: 0.06 });
    masonryBands.push({ x: -1.59, y, z: 0, w: 0.06, h: 0.06, d: 2.86 });
    masonryBands.push({ x: 1.59, y, z: 0, w: 0.06, h: 0.06, d: 2.86 });
  }
  addInstancedBoxes(group, 'chrysler-white-window-mullions', masonryBands, materials.whiteMasonry);
  addChryslerSunburst(group, materials);
  const eagleCorners: Array<[number, number, number]> = [[-1.25, -1.25, 0], [1.25, -1.25, Math.PI / 2], [1.25, 1.25, Math.PI], [-1.25, 1.25, -Math.PI / 2]];
  for (const [x, z, rotation] of eagleCorners) addChryslerEagle(group, x, z, rotation, materials);
  addCylinder(group, 'chrysler-crown-ring', 0, 10.0, 0, 0.7, 0.18, materials.chryslerSteel, 8);
  addCylinder(group, 'chrysler-needle-lower', 0, 10.18, 0, 0.14, 0.6, materials.chryslerSteel, 8);
  addCylinder(group, 'chrysler-needle-middle', 0, 10.78, 0, 0.1, 1.0, materials.chryslerSteel, 8);
  addCylinder(group, 'chrysler-needle-tip', 0, 11.78, 0, 0.055, 0.98, materials.spire, 6);
  return group;
}

function addWtcMullions(group: THREE.Group, materials: LandmarkMaterials): void {
  // EdgesGeometry is generated from the same closed convex hull as the glass,
  // so every visible blue mullion lies on a real faceted surface.
  const edges = new THREE.EdgesGeometry(createWtcFacetedGeometry(), 0.35);
  const lines = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: materials.wtcMullion.color }));
  lines.name = 'wtc-faceted-glass-mullions';
  lines.renderOrder = 2;
  group.add(lines);
}

// Faceted massing and communication spire reference:
// https://www.som.com/projects/one-world-trade-center/
function createWtc(materials: LandmarkMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'landmark-one-world-trade-center';
  addBox(group, 'wtc-cubic-podium', 0, 0, 0, 2.44, 1.2, 2.44, materials.wtcGlassDark);
  addBox(group, 'wtc-podium-glass-cap', 0, 1.08, 0, 2.34, 0.18, 2.34, materials.wtcGlass);
  addFacetedWtcShell(group, materials.wtcGlass);
  addWtcMullions(group, materials);
  addCylinder(group, 'wtc-communications-ring', 0, 16.68, 0, 0.86, 0.22, materials.wtcMullion, 8);
  addCylinder(group, 'wtc-communications-ring-upper', 0, 16.94, 0, 0.61, 0.18, materials.wtcMullion, 8);
  addCylinder(group, 'wtc-spire-lower-mast', 0, 17.12, 0, 0.105, 1.6, materials.spire, 8);
  addCylinder(group, 'wtc-spire-middle-mast', 0, 18.72, 0, 0.082, 1.5, materials.spire, 8);
  addCylinder(group, 'wtc-spire-upper-mast', 0, 20.22, 0, 0.06, 1.1, materials.spire, 8);
  addCylinder(group, 'wtc-spire-tip', 0, 21.32, 0, 0.026, 0.332, materials.spire, 6);
  for (const [y, radius] of [[17.24, 0.2], [18.8, 0.15], [20.28, 0.11]] as Array<[number, number]>) addCylinder(group, `wtc-spire-communication-ring-${y}`, 0, y, 0, radius, 0.045, materials.wtcMullion, 8);
  return group;
}

const LANDMARK_DEFINITIONS: Record<LandmarkId, Omit<LandmarkMetadata, 'position' | 'cameraTarget' | 'footprint' | 'roofHeightUnits' | 'tipHeightUnits'>> = {
  empire: { id: 'empire', name: 'Empire State Building', longitude: -73.9857, latitude: 40.7484, roofHeightMeters: 381, tipHeightMeters: 443.2 },
  chrysler: { id: 'chrysler', name: 'Chrysler Building', longitude: -73.9754, latitude: 40.7516, roofHeightMeters: 282, tipHeightMeters: 319 },
  wtc: { id: 'wtc', name: 'One World Trade Center', longitude: -74.0134, latitude: 40.7127, roofHeightMeters: 417, tipHeightMeters: 541.3 },
};

export function projectManhattanCoordinate(longitude: number, latitude: number): ProjectedCoordinate {
  const radians = MANHATTAN_ROTATION_DEGREES * Math.PI / 180;
  const easting = (longitude - MANHATTAN_ORIGIN.lon) * 84380;
  const northing = (latitude - MANHATTAN_ORIGIN.lat) * 111320;
  return {
    x: (easting * Math.cos(radians) - northing * Math.sin(radians)) / LANDMARK_UNIT_METERS,
    z: -(northing * Math.cos(radians) + easting * Math.sin(radians)) / LANDMARK_UNIT_METERS,
  };
}

function buildMetadata(id: LandmarkId, project: (longitude: number, latitude: number) => ProjectedCoordinate): LandmarkMetadata {
  const definition = LANDMARK_DEFINITIONS[id];
  const position = project(definition.longitude, definition.latitude);
  const tipHeightUnits = definition.tipHeightMeters / LANDMARK_UNIT_METERS;
  const roofHeightUnits = definition.roofHeightMeters / LANDMARK_UNIT_METERS;
  const size = id === 'wtc' ? 2.44 : id === 'empire' ? 3.9 : 3.72;
  const footprint = { id, x: position.x, z: position.z, w: size, d: size, h: tipHeightUnits };
  return { ...definition, position, roofHeightUnits, tipHeightUnits, cameraTarget: { x: position.x, y: roofHeightUnits * 0.58, z: position.z }, footprint };
}

export function createLandmarkBundle(options: CreateLandmarksOptions = {}): LandmarkBundle {
  const project = options.project ?? projectManhattanCoordinate;
  const materials = makeMaterials();
  const group = new THREE.Group() as LandmarkScene;
  group.name = 'manhattan-detailed-landmarks';
  group.userData.coordinateSystem = 'lon/lat -> easting,northing -> 29deg rotation -> 25m units';
  const metadata = {} as Record<LandmarkId, LandmarkMetadata>;
  const footprints: LandmarkFootprint[] = [];
  const builders: Record<LandmarkId, () => THREE.Group> = {
    empire: () => createEmpire(materials),
    chrysler: () => createChrysler(materials),
    wtc: () => createWtc(materials),
  };
  for (const id of ['empire', 'chrysler', 'wtc'] as LandmarkId[]) {
    const detail = builders[id]();
    const data = buildMetadata(id, project);
    const localBounds = new THREE.Box3().setFromObject(detail);
    if (Math.abs(localBounds.max.y - data.tipHeightUnits) > 0.12) {
      throw new Error(`${data.name} geometry tip ${localBounds.max.y.toFixed(3)}u does not match metadata ${data.tipHeightUnits.toFixed(3)}u`);
    }
    detail.position.set(data.position.x, 0, data.position.z);
    detail.userData.landmarkId = id;
    detail.userData.cameraTarget = data.cameraTarget;
    detail.userData.roofHeightMeters = data.roofHeightMeters;
    detail.userData.tipHeightMeters = data.tipHeightMeters;
    detail.userData.localBounds = { minY: localBounds.min.y, maxY: localBounds.max.y };
    group.add(detail);
    metadata[id] = data;
    footprints.push(data.footprint);
  }
  group.userData.landmarks = metadata;
  group.userData.footprints = footprints;
  return { group, footprints, metadata };
}

/** Convenience API for runtimes that only need the named landmark group. */
export function createLandmarks(options: CreateLandmarksOptions = {}): LandmarkScene {
  return createLandmarkBundle(options).group;
}

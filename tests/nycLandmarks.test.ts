import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { LANDMARKS, REGIONS } from '../src/city/cityData';
import { LIBERTY_ISLAND_CENTER, TIMES_SQUARE_CENTER, projectLonLat } from '../src/city/geography';
import { addTimesSquare } from '../src/city/timesSquare';
import { addBrooklynBridge, BROOKLYN_BRIDGE_FOCUS, BROOKLYN_BRIDGE_FROM, BROOKLYN_BRIDGE_TO, isBrooklynBridgeGround, brooklynBridgeGroundHeight } from '../src/city/brooklynBridge';
import { addHighLine, HIGH_LINE_FOCUS, isHighLineGround, highLineGroundHeight } from '../src/city/highLine';
import { addGrandCentralTerminal, addRockefellerCenter, GRAND_CENTRAL_TERMINAL_METADATA, SOUTH_FACADE_FRONT_VECTOR } from '../src/city/civicLandmarks';
import { isDedicatedModelReplacementFootprint } from '../src/city/worldData';
import { isLibertyGround, libertyGroundHeight } from '../src/city/liberty';
import { addDumbo, DUMBO_CAMERA_OFFSET, DUMBO_CENTER, DUMBO_FOCUS, DUMBO_SAFE_ANCHOR, DUMBO_WAREHOUSE_FOOTPRINTS, dumboGroundHeight, isDumboGround } from '../src/city/dumbo';
import { createWorld } from '../src/city/world';

describe('expanded Manhattan destination contract', () => {
  it('exposes one full-island region and twelve geographic destinations', () => {
    expect(REGIONS.map(({ id }) => id)).toEqual(['full']);
    expect(LANDMARKS.map(({ id }) => id)).toEqual(['empire', 'chrysler', 'wtc', 'central-park', 'liberty', 'times-square', 'rockefeller-center', 'grand-central', 'high-line', 'brooklyn-bridge', 'manhattan-bridge', 'dumbo']);
    expect(LANDMARKS.find(({ id }) => id === 'central-park')?.height).toBeUndefined();
  });

  it('keeps the new anchors tied to the shared projection', () => {
    expect(TIMES_SQUARE_CENTER[0]).toBeCloseTo(projectLonLat(-73.9855, 40.7580)[0], 6);
    expect(TIMES_SQUARE_CENTER[1]).toBeCloseTo(projectLonLat(-73.9855, 40.7580)[1], 6);
    expect(isLibertyGround(LIBERTY_ISLAND_CENTER[0], LIBERTY_ISLAND_CENTER[1])).toBe(true);
    expect(libertyGroundHeight(LIBERTY_ISLAND_CENTER[0], LIBERTY_ISLAND_CENTER[1])).toBeCloseTo(0.3, 5);
  });

  it('builds Times Square facades and a grounded plaza around the anchor', () => {
    const root = new THREE.Group();
    addTimesSquare(root);
    expect(root.getObjectByName('times-square-pedestrian-plaza')).toBeDefined();
    expect(root.getObjectByName('times-square-broadway-diagonal')).toBeDefined();
    expect(root.getObjectByName('times-square-tkts-step-6')).toBeDefined();
    expect(root.getObjectByName('times-square-facade-tower-4')).toBeDefined();
    expect((root.userData.timesSquareFootprints as unknown[]).length).toBe(4);
  });

  it('builds the civic studies with stable facade and architectural anchors', () => {
    const root = new THREE.Group();
    const rockefeller = addRockefellerCenter(root);
    const grandCentral = addGrandCentralTerminal(root);
    expect(rockefeller.getObjectByName('rockefeller-tower-shaft')).toBeDefined();
    expect(grandCentral.getObjectByName('grand-central-monumental-arch-2')).toBeDefined();
    expect(grandCentral.getObjectByName('grand-central-tiffany-clock')).toBeDefined();
  });

  it('keeps the High Line as an elevated, walkable deck corridor', () => {
    const root = new THREE.Group();
    addHighLine(root);
    expect(root.getObjectByName('high-line-elevated-corridor')).toBeDefined();
    expect(isHighLineGround(HIGH_LINE_FOCUS.x, HIGH_LINE_FOCUS.z)).toBe(true);
    expect(highLineGroundHeight(HIGH_LINE_FOCUS.x, HIGH_LINE_FOCUS.z)).toBeGreaterThan(0.28);
  });

  it('replaces the old Brooklyn primitive with the detailed bridge model and ground', () => {
    const root = new THREE.Group();
    addBrooklynBridge(root);
    expect(root.getObjectByName('brooklyn-bridge-dedicated')).toBeDefined();
    expect(root.getObjectByName('brooklyn-bridge-masonry-tower-1')).toBeDefined();
    expect(root.getObjectByName('brooklyn-bridge-main-cable-left')).toBeDefined();
    expect(isBrooklynBridgeGround(BROOKLYN_BRIDGE_FOCUS.x, BROOKLYN_BRIDGE_FOCUS.z)).toBe(true);
    expect(brooklynBridgeGroundHeight(BROOKLYN_BRIDGE_FOCUS.x, BROOKLYN_BRIDGE_FOCUS.z)).toBeCloseTo(1.78, 5);
    const dx = BROOKLYN_BRIDGE_TO[0] - BROOKLYN_BRIDGE_FROM[0]; const dz = BROOKLYN_BRIDGE_TO[1] - BROOKLYN_BRIDGE_FROM[1]; const length = Math.hypot(dx, dz);
    expect(brooklynBridgeGroundHeight(BROOKLYN_BRIDGE_FOCUS.x - dz / length * 0.45, BROOKLYN_BRIDGE_FOCUS.z + dx / length * 0.45)).toBeCloseTo(1.6, 5);
    const destination = LANDMARKS.find(({ id }) => id === 'brooklyn-bridge');
    expect(destination?.safeX).toBeCloseTo(BROOKLYN_BRIDGE_FOCUS.x, 6);
    expect(destination?.safeZ).toBeCloseTo(BROOKLYN_BRIDGE_FOCUS.z, 6);
  });

  it('uses narrow dedicated replacement exclusions while preserving nearby source buildings', () => {
    expect(isDedicatedModelReplacementFootprint({ x: BROOKLYN_BRIDGE_FOCUS.x, z: BROOKLYN_BRIDGE_FOCUS.z, w: 1, d: 1, h: 3 })).toBe(false);
    expect(isDedicatedModelReplacementFootprint({ x: HIGH_LINE_FOCUS.x, z: HIGH_LINE_FOCUS.z, w: 0.4, d: 0.4, h: 3 })).toBe(true);
    expect(isDedicatedModelReplacementFootprint({ x: GRAND_CENTRAL_TERMINAL_METADATA.position[0] + SOUTH_FACADE_FRONT_VECTOR.x * 7, z: GRAND_CENTRAL_TERMINAL_METADATA.position[1] + SOUTH_FACADE_FRONT_VECTOR.z * 7, w: 1, d: 1, h: 3 })).toBe(true);
    expect(isDedicatedModelReplacementFootprint({ x: GRAND_CENTRAL_TERMINAL_METADATA.position[0] + 6, z: GRAND_CENTRAL_TERMINAL_METADATA.position[1] - 6, w: 1, d: 1, h: 3 })).toBe(false);
  });

  it('keeps DUMBO warehouses grounded, collidable, and framed toward the bridge street', () => {
    const root = new THREE.Group();
    const dumbo = addDumbo(root);
    expect(DUMBO_WAREHOUSE_FOOTPRINTS.length).toBeGreaterThanOrEqual(2);
    expect(dumbo.getObjectByName('dumbo-washington-street-cobblestone')).toBeDefined();
    for (const footprint of DUMBO_WAREHOUSE_FOOTPRINTS) {
      expect(footprint.polygon).toHaveLength(4);
      const warehouse = dumbo.getObjectByName(`dumbo-warehouse-${footprint.seed}`);
      expect(warehouse).toBeDefined();
      const row0 = dumbo.getObjectByName(`dumbo-${footprint.seed}-front-window-0-0`);
      const row1 = dumbo.getObjectByName(`dumbo-${footprint.seed}-front-window-1-0`);
      if (row0 && row1) expect(row1.position.y).toBeGreaterThan(row0.position.y);
      const course = dumbo.getObjectByName(`dumbo-${footprint.seed}-brick-course-1`);
      const cornice = dumbo.getObjectByName(`dumbo-${footprint.seed}-cornice`);
      expect(course?.position.y ?? Infinity).toBeLessThan(cornice?.position.y ?? -Infinity);
    }
    expect(isDumboGround(DUMBO_SAFE_ANCHOR[0], DUMBO_SAFE_ANCHOR[1])).toBe(true);
    expect(dumboGroundHeight(DUMBO_SAFE_ANCHOR[0], DUMBO_SAFE_ANCHOR[1])).toBeCloseTo(.28, 5);
    expect(isDumboGround(DUMBO_CENTER[0] - 12, DUMBO_CENTER[1] - 12)).toBe(false);
    const world = createWorld();
    expect(world.allBuildingFootprints.some((footprint) => footprint.x === DUMBO_WAREHOUSE_FOOTPRINTS[0].x && footprint.z === DUMBO_WAREHOUSE_FOOTPRINTS[0].z)).toBe(true);
    const destination = LANDMARKS.find(({ id }) => id === 'dumbo');
    expect(destination?.focusX).toBeCloseTo(DUMBO_FOCUS.x, 6);
    expect(destination?.cameraOffsetX).toBeCloseTo(DUMBO_CAMERA_OFFSET.x, 6);
    expect(destination?.safeX).toBeCloseTo(DUMBO_SAFE_ANCHOR[0], 6);
  });
});

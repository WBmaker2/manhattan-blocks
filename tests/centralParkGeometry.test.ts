import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  CENTRAL_PARK_FEATURES, HARLEM_MEER, PARK_PATHS, PARK_WATER,
  RESERVOIR, THE_LAKE,
} from '../src/city/centralParkData';
import { addCentralPark, CENTRAL_PARK_GROUND_HEIGHT, centralParkGroundHeight, isCentralParkGround } from '../src/city/centralPark';

describe('Central Park geographic detail', () => {
  it('keeps the major waters distinct and gives the reservoir a real running loop', () => {
    expect(PARK_WATER).toHaveLength(4);
    expect(RESERVOIR.length).toBeGreaterThanOrEqual(12);
    expect(PARK_PATHS[0].length).toBeGreaterThanOrEqual(10);
    expect(PARK_PATHS[0][0][0]).toBeCloseTo(PARK_PATHS[0].at(-1)?.[0] ?? 0, 5);
    expect(PARK_PATHS[0][0][1]).toBeCloseTo(PARK_PATHS[0].at(-1)?.[1] ?? 0, 5);
    expect(HARLEM_MEER.length).toBeGreaterThanOrEqual(8);
    expect(THE_LAKE.length).toBeGreaterThanOrEqual(12);
  });

  it('keeps water non-walkable while raised park land remains above city ground', () => {
    const waterPoint = RESERVOIR[0];
    expect(isCentralParkGround(waterPoint[0], waterPoint[1])).toBe(false);
    expect(centralParkGroundHeight(waterPoint[0], waterPoint[1])).toBe(Number.NEGATIVE_INFINITY);
    expect(isCentralParkGround(-4, -160)).toBe(true);
    expect(centralParkGroundHeight(-4, -160)).toBe(CENTRAL_PARK_GROUND_HEIGHT);
  });

  it('builds seeded vegetation and upward-facing surfaces with Korean feature labels', () => {
    const root = new THREE.Group();
    addCentralPark(root);
    const detailed = root.getObjectByName('central-park-detailed') as THREE.Group;
    expect(detailed.userData.treeCount).toBeGreaterThanOrEqual(900);
    expect(detailed.getObjectByName('central-park-reservoir')).toBeDefined();
    expect(detailed.getObjectByName('central-park-harlem-meer')).toBeDefined();
    expect(detailed.getObjectByName('central-park-great-lawn-ballfield-2')).toBeDefined();
    expect((detailed.userData.features as Array<{ name: string }>).every(({ name }) => /[가-힣]/.test(name))).toBe(true);
    const position = detailed.getObjectByName('central-park-reservoir')?.geometry.getAttribute('position');
    expect(position).toBeDefined();
    const normal = detailed.getObjectByName('central-park-reservoir')?.geometry.getAttribute('normal');
    expect(normal).toBeDefined();
    expect(normal?.getY(0)).toBeGreaterThan(0.9);
  });
});

import { describe, expect, it } from 'vitest';
import { LANDMARK_CENTERS, MAP_UNIT_METERS, projectLonLat } from '../src/city/geography';
import { createBuildingSpecs, MANHATTAN_FOOTPRINT_BOUNDS } from '../src/city/worldData';

describe('full-island geographic data contract', () => {
  it('loads the local footprint snapshot across the complete latitude span', () => {
    const buildings = createBuildingSpecs();
    expect(buildings.length).toBeGreaterThan(40_000);
    expect(MANHATTAN_FOOTPRINT_BOUNDS.minZ).toBeLessThan(-540);
    expect(MANHATTAN_FOOTPRINT_BOUNDS.maxZ).toBeGreaterThan(275);
    expect(buildings.every((building) => building.h >= 0 && building.polygon.length >= 3)).toBe(true);
  });

  it('keeps landmark projection and height units tied to the shared 25m scale', () => {
    expect(LANDMARK_CENTERS.empire[0]).toBeCloseTo(projectLonLat(-73.9857, 40.7484)[0], 5);
    expect(LANDMARK_CENTERS.empire[1]).toBeCloseTo(projectLonLat(-73.9857, 40.7484)[1], 5);
    expect(443.2 / MAP_UNIT_METERS).toBeCloseTo(17.728, 3);
    expect(319 / MAP_UNIT_METERS).toBeCloseTo(12.76, 3);
    expect(541.3 / MAP_UNIT_METERS).toBeCloseTo(21.652, 3);
  });
});

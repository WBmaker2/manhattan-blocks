import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { CityScene, type CityFootprint, type Mode } from '../src/city/CityScene';
import { circleIntersectsFootprint } from '../src/city/collision';

type RuntimeFixture = {
  mode: Mode;
  yaw: number;
  pitch: number;
  player: THREE.Vector3;
  camera: THREE.PerspectiveCamera;
  keys: Set<string>;
  world: {
    group: THREE.Group;
    allBuildingFootprints: CityFootprint[];
    bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
    isGround: (x: number, z: number) => boolean;
    groundHeight: (x: number, z: number) => number;
  };
  editFootprints: CityFootprint[];
  collisionGrid: Map<string, CityFootprint[]>;
  collisionSource?: CityFootprint[];
  positionElapsed: number;
  lastPosition: THREE.Vector2;
  disposed: boolean;
  callbacks: { onPosition: ReturnType<typeof vi.fn>; onMode: ReturnType<typeof vi.fn> };
  controls: { enabled: boolean; target: THREE.Vector3; update: ReturnType<typeof vi.fn> };
  move: (delta: number) => void;
  setMode: (mode: Mode) => void;
  teleport: (x: number, z: number) => void;
};

function fixture(options: { mode?: Mode; footprints?: CityFootprint[]; ground?: (x: number, z: number) => boolean } = {}): RuntimeFixture {
  const runtime = Object.create(CityScene.prototype) as RuntimeFixture;
  runtime.mode = options.mode ?? 'walk';
  runtime.yaw = 0;
  runtime.pitch = 0;
  runtime.player = new THREE.Vector3(0, 1.7, 0);
  runtime.camera = new THREE.PerspectiveCamera();
  runtime.keys = new Set<string>();
  runtime.editFootprints = [];
  runtime.collisionGrid = new Map();
  runtime.collisionSource = undefined;
  runtime.world = {
    group: new THREE.Group(),
    allBuildingFootprints: options.footprints ?? [],
    bounds: { minX: -180, maxX: 180, minZ: -460, maxZ: 460 },
    isGround: options.ground ?? (() => true),
    groundHeight: () => 0,
  };
  runtime.callbacks = { onPosition: vi.fn(), onMode: vi.fn() };
  runtime.positionElapsed = 100;
  runtime.lastPosition = new THREE.Vector2(Number.NaN, Number.NaN);
  runtime.disposed = false;
  runtime.controls = { enabled: false, target: new THREE.Vector3(), update: vi.fn() };
  return runtime;
}

function move(runtime: RuntimeFixture, seconds = 0.05): void {
  runtime.move(seconds);
}

describe('CityScene runtime traversal', () => {
  it('keeps W aligned with camera yaw in both directions', () => {
    const left = fixture();
    left.yaw = Math.PI / 2;
    left.keys.add('w');
    move(left);
    expect(left.player.x).toBeLessThan(0);
    expect(Math.abs(left.player.z)).toBeLessThan(0.01);

    const right = fixture();
    right.yaw = -Math.PI / 2;
    right.keys.add('w');
    move(right);
    expect(right.player.x).toBeGreaterThan(0);
    expect(Math.abs(right.player.z)).toBeLessThan(0.01);
  });

  it('uses camera pitch for flight and allows crossing water or buildings at altitude', () => {
    const flight = fixture({ mode: 'fly', footprints: [{ x: 0, z: -0.32, w: 0.2, d: 0.2, h: 1.6 }] });
    flight.player.set(0, 0.88, 0);
    flight.pitch = Math.PI / 6;
    flight.keys.add('w');
    move(flight, 0.4);
    expect(flight.player.z).toBeLessThan(-0.2);
    expect(flight.player.y).toBeGreaterThan(0.88);

    const water = fixture({ mode: 'fly', ground: () => false });
    water.player.set(0, 0.8, 0);
    water.keys.add('w');
    move(water, 0.5);
    expect(water.player.z).toBeLessThan(-0.05);
    expect(Number.isFinite(water.player.y)).toBe(true);
  });

  it('stops walking at a generic building footprint and slides along it', () => {
    const building = fixture({ footprints: [{ x: 0, z: -0.16, w: 0.16, d: 0.16, h: 0.8 }] });
    building.keys.add('w');
    for (let step = 0; step < 20; step += 1) move(building);
    expect(building.player.z).toBeGreaterThan(-0.14);
  });

  it('uses the source polygon after the AABB broad phase', () => {
    const triangle: CityFootprint = {
      x: 0, z: 0, w: 2, d: 2, h: 2,
      polygon: [[-1, -1], [1, -1], [-1, 1]],
    };
    expect(circleIntersectsFootprint(0.7, 0.7, 0.05, triangle)).toBe(false);
    expect(circleIntersectsFootprint(-0.2, -0.2, 0.05, triangle)).toBe(true);
  });

  it('teleports to a nearby walkable point when the destination is occupied', () => {
    const building = fixture({ footprints: [{ x: 0, z: 0, w: 0.16, d: 0.16, h: 0.8 }] });
    building.teleport(0, 0);
    expect(Math.abs(building.player.x) > 0.11 || Math.abs(building.player.z) > 0.11).toBe(true);
    expect(building.player.y).toBeCloseTo(0.068, 5);
    expect(building.callbacks.onPosition).toHaveBeenCalled();
  });

  it('resets orbit to a whole-city overview even when already in orbit mode', () => {
    const runtime = fixture({ mode: 'orbit' });
    runtime.setMode('orbit');
    expect(runtime.camera.position.length()).toBeGreaterThan(900);
    expect(runtime.controls.target.toArray()).toEqual([0, 0, 0]);
    expect(runtime.controls.update).toHaveBeenCalled();
  });
});

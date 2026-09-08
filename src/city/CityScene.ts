import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createWorld } from './world';
import { MANHATTAN_BOUNDS } from './geography';
import { circleIntersectsFootprint } from './collision';
import type { FocusOptions } from './citySceneTypes';
export type Mode = 'orbit' | 'walk' | 'fly';
export type SceneCallbacks = {
  onMode: (mode: Mode) => void;
  onPosition: (x: number, z: number) => void;
  onBlock: (count: number) => void;
  onError?: (message: string) => void;
};
export type CityFootprint = { x: number; z: number; w: number; d: number; h?: number; polygon?: readonly (readonly [number, number])[]; userBlock?: boolean };
export type WorldBounds = { minX: number; maxX: number; minZ: number; maxZ: number };
export type { FocusOptions } from './citySceneTypes';

type WorldBundle = {
  group: THREE.Group;
  footprints?: CityFootprint[];
  buildingFootprints?: CityFootprint[];
  allBuildingFootprints?: CityFootprint[];
  bounds?: WorldBounds;
  overviewBounds?: WorldBounds;
  stats?: Record<string, number>;
  /** Optional spatial index supplied by the full-island world builder. */
  queryBuildings?: (x: number, z: number, radius: number) => CityFootprint[];
  isGround: (x: number, z: number) => boolean;
  groundHeight: (x: number, z: number) => number;
  dispose?: () => void;
};
type EditBlock = { mesh: THREE.Mesh; footprint: CityFootprint };

const BOX = new THREE.BoxGeometry(1, 1, 1);
const EDIT_MATERIAL = new THREE.MeshStandardMaterial({ color: 0xb86b51, roughness: 0.82 });
/** World units are 25 metres. Keep these values in metres for readability. */
const WORLD_UNIT_METRES = 25;
const PLAYER_RADIUS = 0.62 / WORLD_UNIT_METRES;
const WALK_EYE = 1.7 / WORLD_UNIT_METRES;
const WALK_SPEED = 4 / WORLD_UNIT_METRES;
const SPRINT_SPEED = 7 / WORLD_UNIT_METRES;
const FLIGHT_SPEED = 2.4;
const FLIGHT_BOOST = 10;
const WORLD_CEILING = 80;
const POSITION_RATE_MS = 100;

/** Runtime for the generated city. World geometry and collision data come from world.ts. */
export class CityScene {
  public readonly scene = new THREE.Scene();
  public readonly camera = new THREE.PerspectiveCamera(45, 1, 0.01, 5000);
  public readonly renderer: THREE.WebGLRenderer;
  public readonly root = new THREE.Group();
  public readonly editGroup = new THREE.Group();
  public readonly player = new THREE.Vector3(0, WALK_EYE, 240 / WORLD_UNIT_METRES);
  public readonly keys = new Set<string>();
  public mode: Mode = 'orbit';
  public yaw = 0;
  public pitch = -0.18;
  public locked = false;
  public paused = false;
  public count = 0;
  public world?: WorldBundle;

  private readonly callbacks: SceneCallbacks;
  private readonly canvas: HTMLCanvasElement;
  private readonly controls: OrbitControls;
  private readonly raycaster = new THREE.Raycaster();
  private readonly ndc = new THREE.Vector2(0, 0);
  private readonly edits: EditBlock[] = [];
  private readonly editFootprints: CityFootprint[] = [];
  private readonly collisionGrid = new Map<string, CityFootprint[]>();
  private collisionSource?: CityFootprint[];
  private readonly sun: THREE.DirectionalLight;
  private readonly sky: THREE.HemisphereLight;
  private readonly materials = new Map<THREE.Material, { color?: THREE.Color; emissive?: THREE.Color; intensity?: number }>();
  private readonly clock = new THREE.Clock();
  private readonly resizeObserver: ResizeObserver | undefined;
  private animationFrame = 0;
  private disposed = false;
  private positionElapsed = POSITION_RATE_MS;
  private lastPosition = new THREE.Vector2(Number.NaN, Number.NaN);
  private lastPointer = new THREE.Vector2(Number.NaN, Number.NaN);
  private dragging = false;
  private readonly onResize = () => this.resize();
  private readonly onContextLost = (event: Event) => {
    event.preventDefault();
    this.callbacks.onError?.('WebGL context lost. Please reload the city view.');
  };

  constructor(canvas: HTMLCanvasElement, callbacks: SceneCallbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: true, powerPreference: 'high-performance' });
    } catch {
      callbacks.onError?.('WebGL is unavailable in this browser.');
      throw new Error('WebGL unavailable');
    }
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene.background = new THREE.Color(0xd9e4df);
    this.scene.fog = new THREE.Fog(0xd9e4df, 2500, 5000);

    this.world = createWorld() as WorldBundle;
    this.root.add(this.world.group, this.editGroup);
    this.scene.add(this.root);
    this.sky = new THREE.HemisphereLight(0xf3f0df, 0x294545, 2.1);
    this.sun = new THREE.DirectionalLight(0xffe2b5, 2.8);
    this.sun.position.set(-50, 100, 55);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 260;
    this.sun.shadow.camera.left = -100;
    this.sun.shadow.camera.right = 100;
    this.sun.shadow.camera.top = 100;
    this.sun.shadow.camera.bottom = -100;
    this.scene.add(this.sky, this.sun);
    this.captureMaterialState(this.world.group);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.enablePan = false;
    this.controls.minDistance = 0.2;
    this.controls.maxDistance = 2000;
    this.setOverview();

    canvas.addEventListener('webglcontextlost', this.onContextLost, false);
    window.addEventListener('resize', this.onResize);
    this.resizeObserver = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(this.onResize);
    this.resizeObserver?.observe(canvas);
    this.resize();
    this.emitPosition(true);
    this.loop();
  }

  private captureMaterialState(object: THREE.Object3D): void {
    object.traverse((child) => {
      const material = (child as THREE.Mesh).material;
      const list = Array.isArray(material) ? material : material ? [material] : [];
      for (const item of list) {
        if (!this.materials.has(item)) {
          const standard = item as THREE.MeshStandardMaterial;
          this.materials.set(item, { color: standard.color?.clone(), emissive: standard.emissive?.clone(), intensity: standard.emissiveIntensity });
        }
      }
    });
  }

  private get baseFootprints(): CityFootprint[] {
    return this.world?.allBuildingFootprints ?? this.world?.buildingFootprints ?? this.world?.footprints ?? [];
  }

  private get bounds(): WorldBounds {
    if (this.world?.overviewBounds) return this.world.overviewBounds;
    if (this.world?.bounds && this.world.bounds.minZ > -630) return this.world.bounds;
    return MANHATTAN_BOUNDS;
  }

  private indexedFootprints(x: number, z: number, radius: number): CityFootprint[] {
    const source = this.baseFootprints;
    if (this.collisionSource !== source) {
      this.collisionGrid.clear(); this.collisionSource = source;
      for (const building of source) {
        const minX = Math.floor((building.x - building.w / 2) / 8);
        const maxX = Math.floor((building.x + building.w / 2) / 8);
        const minZ = Math.floor((building.z - building.d / 2) / 8);
        const maxZ = Math.floor((building.z + building.d / 2) / 8);
        for (let gx = minX; gx <= maxX; gx += 1) for (let gz = minZ; gz <= maxZ; gz += 1) {
          const key = `${gx}:${gz}`; const bucket = this.collisionGrid.get(key);
          if (bucket) bucket.push(building); else this.collisionGrid.set(key, [building]);
        }
      }
    }
    const minX = Math.floor((x - radius) / 8); const maxX = Math.floor((x + radius) / 8);
    const minZ = Math.floor((z - radius) / 8); const maxZ = Math.floor((z + radius) / 8);
    const nearby = new Set<CityFootprint>();
    for (let gx = minX; gx <= maxX; gx += 1) for (let gz = minZ; gz <= maxZ; gz += 1) {
      for (const building of this.collisionGrid.get(`${gx}:${gz}`) ?? []) nearby.add(building);
    }
    return [...nearby];
  }

  private collides(x: number, z: number, radius = PLAYER_RADIUS): boolean {
    const indexed = this.world?.queryBuildings?.(x, z, radius + 2) ?? this.indexedFootprints(x, z, radius + 2);
    return [...indexed, ...this.editFootprints].some((building) => circleIntersectsFootprint(x, z, radius, building));
  }

  private canStand(x: number, z: number): boolean {
    return Number.isFinite(x) && Number.isFinite(z) && Boolean(this.world?.isGround(x, z)) && !this.collides(x, z);
  }

  private safePoint(x: number, z: number): THREE.Vector2 {
    if (this.canStand(x, z)) return new THREE.Vector2(x, z);
    for (let radius = 0.5; radius <= 10; radius += 0.5) {
      for (let step = 0; step < 16; step += 1) {
        const angle = step / 16 * Math.PI * 2;
        const candidate = new THREE.Vector2(x + Math.cos(angle) * radius, z + Math.sin(angle) * radius);
        if (this.canStand(candidate.x, candidate.y)) return candidate;
      }
    }
    const center = this.bounds;
    return new THREE.Vector2((center.minX + center.maxX) / 2, (center.minZ + center.maxZ) / 2);
  }

  private applyCameraRotation(): void {
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(this.pitch, this.yaw, 0);
  }

  private setPlayerAt(x: number, z: number): void {
    const safe = this.safePoint(x, z);
    const requestedFloor = this.world?.groundHeight(safe.x, safe.y) ?? 0;
    const floor = Number.isFinite(requestedFloor) ? requestedFloor : 0;
    this.player.set(safe.x, this.mode === 'fly' ? Math.max(floor + 4, this.player.y) : floor + WALK_EYE, safe.y);
    if (this.mode === 'fly') this.player.y = THREE.MathUtils.clamp(this.player.y, floor + 0.5, WORLD_CEILING);
    this.camera.position.copy(this.player);
    this.lastPosition.set(Number.NaN, Number.NaN);
    this.emitPosition(true);
  }

  public resize(): void {
    const canvas = this.renderer.domElement;
    const width = canvas.clientWidth || window.innerWidth || 1;
    const height = canvas.clientHeight || window.innerHeight || 1;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    if (this.mode === 'orbit' && this.controls) this.setOverview();
  }

  public setMode(mode: Mode): void {
    this.clearInput();
    this.releasePointerLock();
    if (this.mode === mode) {
      if (mode === 'orbit') this.setOverview();
      this.focusCanvas();
      this.callbacks.onMode(mode);
      return;
    }
    this.mode = mode;
    if (mode === 'orbit') {
      this.setOverview();
    } else {
      this.controls.enabled = false;
      this.setPlayerAt(this.player.x, this.player.z);
      this.yaw = mode === 'walk' ? 0 : this.yaw;
      this.pitch = mode === 'walk' ? 0 : this.pitch;
      this.applyCameraRotation();
      this.updateCameraClip();
    }
    this.focusCanvas();
    this.callbacks.onMode(mode);
  }

  /** Restore the overview framing so the park, island, and bridges are visible together. */
  public resetOverview(): void {
    this.setOverview();
  }

  private setOverview(): void {
    this.controls.enabled = true;
    const bounds = this.bounds;
    const centerX = (bounds.minX + bounds.maxX) / 2;
    const centerZ = (bounds.minZ + bounds.maxZ) / 2;
    const spanX = Math.max(1, bounds.maxX - bounds.minX);
    const spanZ = Math.max(1, bounds.maxZ - bounds.minZ);
    const aspect = Math.max(0.45, this.camera.aspect || 1);
    const verticalHalf = Math.max(spanZ / 2, spanX / (2 * aspect));
    const distance = Math.min(2000, Math.max(30, verticalHalf / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * 1.18));
    this.controls.target.set(centerX, 0, centerZ);
    this.camera.position.set(centerX + distance * 0.62, distance * 0.78, centerZ + distance * 0.62);
    this.controls.update();
    this.updateCameraClip();
  }

  /** Keep depth precision usable for the 850-unit island overview. */
  private updateCameraClip(): void {
    if (this.mode === 'orbit') {
      const distance = this.camera.position.distanceTo(this.controls.target);
      this.camera.near = THREE.MathUtils.clamp(distance / 800, 0.01, 5);
      this.camera.far = 5000;
    } else {
      this.camera.near = 0.01;
      this.camera.far = 3000;
    }
    this.camera.updateProjectionMatrix();
  }

  public teleport(x: number, z: number, focus: FocusOptions = {}): void {
    this.clearInput();
    this.releasePointerLock();
    this.setPlayerAt(focus.safeX ?? x, focus.safeZ ?? z);
    if (this.mode === 'orbit') {
      const height = Math.max(0, focus.height ?? 2);
      const targetY = Math.max(0, focus.targetY ?? height * 0.42);
      const distance = focus.distance ?? Math.max(2.5, height * 2.1);
      const targetX = focus.focusX ?? this.player.x;
      const targetZ = focus.focusZ ?? this.player.z;
      this.controls.target.set(targetX, targetY, targetZ);
      this.camera.position.set(targetX + (focus.cameraOffsetX ?? distance * 0.7), targetY + (focus.cameraOffsetY ?? distance * 0.55), targetZ + (focus.cameraOffsetZ ?? distance * 0.7));
      this.controls.update();
    }
    this.updateCameraClip();
    this.focusCanvas();
  }

  public toggleNight(night: boolean): void {
    const background = this.scene.background;
    if (background instanceof THREE.Color) background.set(night ? 0x102932 : 0xd9e4df);
    const fog = this.scene.fog;
    if (fog instanceof THREE.Fog) fog.color.set(night ? 0x102932 : 0xd9e4df);
    this.sky.intensity = night ? 0.55 : 2.1;
    this.sun.intensity = night ? 0.7 : 2.8;
    for (const [material, original] of this.materials) {
      const standard = material as THREE.MeshStandardMaterial;
      if (original.color) standard.color.copy(original.color).multiplyScalar(night ? 0.62 : 1);
      if (original.emissive) standard.emissive.copy(original.emissive);
      if (original.intensity !== undefined) standard.emissiveIntensity = night ? Math.max(original.intensity, 0.35) : original.intensity;
      standard.needsUpdate = true;
    }
  }

  private centerRay(): THREE.Intersection | undefined {
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const targets: THREE.Object3D[] = [this.editGroup];
    if (this.world?.group) targets.push(this.world.group);
    return this.raycaster.intersectObjects(targets, true)[0];
  }

  private editTarget(): THREE.Vector2 {
    const hit = this.centerRay();
    if (hit) {
      const normal = hit.face?.normal?.clone();
      if (normal) {
        normal.transformDirection(hit.object.matrixWorld);
        return new THREE.Vector2(hit.point.x + normal.x * 1.1, hit.point.z + normal.z * 1.1);
      }
      return new THREE.Vector2(hit.point.x, hit.point.z);
    }
    const direction = new THREE.Vector2(-Math.sin(this.yaw), -Math.cos(this.yaw));
    return new THREE.Vector2(this.player.x + direction.x * 4, this.player.z + direction.y * 4);
  }

  public addBlock(): void {
    if (this.edits.length >= 32) return;
    const target = this.editTarget();
    const x = Math.round(target.x / 2) * 2;
    const z = Math.round(target.y / 2) * 2;
    const footprint: CityFootprint = { x, z, w: 2, d: 2, h: 3, userBlock: true };
    if (!this.world?.isGround(x, z) || this.collides(x, z, 0.04) || Math.hypot(x - this.player.x, z - this.player.z) < 1.35) return;
    const mesh = new THREE.Mesh(BOX, EDIT_MATERIAL);
    mesh.position.set(x, (this.world.groundHeight(x, z) ?? 0) + 1.5, z);
    mesh.scale.set(2, 3, 2);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.userBlock = true;
    this.editGroup.add(mesh);
    this.edits.push({ mesh, footprint });
    this.editFootprints.push(footprint);
    this.count = this.edits.length;
    this.callbacks.onBlock(this.count);
  }

  public removeBlock(): void {
    const mesh = this.centerRay()?.object;
    const index = mesh ? this.edits.findIndex((edit) => edit.mesh === mesh || edit.mesh === mesh.parent) : -1;
    if (index < 0) return;
    const [edit] = this.edits.splice(index, 1);
    this.editFootprints.splice(index, 1);
    edit.mesh.removeFromParent();
    this.count = this.edits.length;
    this.callbacks.onBlock(this.count);
  }

  public beginPointerDrag(event: PointerEvent): void {
    if (this.mode === 'orbit' || this.disposed || event.pointerType !== 'mouse') return;
    this.dragging = true;
    this.lastPointer.set(event.clientX, event.clientY);
    this.focusCanvas();
  }

  public endPointerDrag(): void {
    this.dragging = false;
    this.lastPointer.set(Number.NaN, Number.NaN);
  }

  public pointer(event: PointerEvent): void {
    const touchDrag = event.pointerType === 'touch' && event.buttons !== 0;
    if (this.mode === 'orbit' || this.disposed || (!this.locked && !this.dragging && !touchDrag)) return;
    const dx = event.movementX || (Number.isFinite(this.lastPointer.x) ? event.clientX - this.lastPointer.x : 0);
    const dy = event.movementY || (Number.isFinite(this.lastPointer.y) ? event.clientY - this.lastPointer.y : 0);
    this.lastPointer.set(event.clientX, event.clientY);
    this.yaw -= dx * 0.0022;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0022, -1.45, 1.45);
    this.applyCameraRotation();
  }

  public clearInput(): void {
    this.keys.clear();
    this.dragging = false;
    this.lastPointer?.set(Number.NaN, Number.NaN);
  }

  private releasePointerLock(): void {
    if (typeof document !== 'undefined' && document.pointerLockElement === this.canvas) document.exitPointerLock?.();
    this.locked = false;
  }

  private focusCanvas(): void {
    this.canvas?.focus({ preventScroll: true });
  }

  private tryMove(dx: number, dz: number): void {
    const fullX = this.player.x + dx;
    const fullZ = this.player.z + dz;
    if (this.canStand(fullX, fullZ)) {
      this.player.x = fullX;
      this.player.z = fullZ;
      return;
    }
    if (this.canStand(fullX, this.player.z)) this.player.x = fullX;
    if (this.canStand(this.player.x, fullZ)) this.player.z = fullZ;
  }

  private move(delta: number): void {
    const speed = this.mode === 'fly' ? (this.keys.has('shift') ? FLIGHT_BOOST : FLIGHT_SPEED) : (this.keys.has('shift') ? SPRINT_SPEED : WALK_SPEED);
    const cosPitch = Math.cos(this.pitch);
    const forward = new THREE.Vector3(-Math.sin(this.yaw) * cosPitch, this.mode === 'fly' ? Math.sin(this.pitch) : 0, -Math.cos(this.yaw) * cosPitch);
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const velocity = new THREE.Vector3();
    if (this.keys.has('w')) velocity.add(forward);
    if (this.keys.has('s')) velocity.sub(forward);
    if (this.keys.has('d')) velocity.add(right);
    if (this.keys.has('a')) velocity.sub(right);
    if (velocity.lengthSq()) velocity.normalize().multiplyScalar(speed * delta);
    if (this.mode === 'fly') {
      const bounds = this.bounds;
      this.player.x = THREE.MathUtils.clamp(this.player.x + velocity.x, bounds.minX - 12, bounds.maxX + 12);
      this.player.z = THREE.MathUtils.clamp(this.player.z + velocity.z, bounds.minZ - 12, bounds.maxZ + 12);
      this.player.y += velocity.y;
    } else {
      this.tryMove(velocity.x, velocity.z);
    }
    const requestedFloor = this.world?.groundHeight(this.player.x, this.player.z) ?? 0;
    const floor = Number.isFinite(requestedFloor) ? requestedFloor : 0;
    if (this.mode === 'fly') {
      if (this.keys.has(' ') || this.keys.has('ascend')) this.player.y += speed * delta;
      if (this.keys.has('descend')) this.player.y -= speed * delta;
      this.player.y = THREE.MathUtils.clamp(this.player.y, floor + 0.5, WORLD_CEILING);
    } else {
      this.player.y = floor + WALK_EYE;
    }
    this.camera.position.copy(this.player);
    this.applyCameraRotation();
    this.updateCameraClip();
    this.emitPosition(false);
  }

  private emitPosition(force: boolean): void {
    const current = new THREE.Vector2(this.player.x, this.player.z);
    if (force || current.distanceToSquared(this.lastPosition) > 0.001) {
      if (force || this.positionElapsed >= POSITION_RATE_MS) {
        this.callbacks.onPosition(this.player.x, this.player.z);
        this.lastPosition.copy(current);
        this.positionElapsed = 0;
      }
    }
  }

  private loop = (): void => {
    if (this.disposed) return;
    this.animationFrame = requestAnimationFrame(this.loop);
    const delta = Math.min(this.clock.getDelta(), 0.05);
    this.positionElapsed += delta * 1000;
    if (!this.paused) {
      if (this.mode === 'orbit') { this.controls.update(); this.updateCameraClip(); }
      else this.move(delta);
    }
    this.renderer.render(this.scene, this.camera);
  };

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.animationFrame);
    this.resizeObserver?.disconnect();
    window.removeEventListener('resize', this.onResize);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.controls.dispose();
    for (const edit of this.edits) edit.mesh.removeFromParent();
    this.world?.dispose?.();
    this.renderer.dispose();
    this.editGroup.clear();
  }
}

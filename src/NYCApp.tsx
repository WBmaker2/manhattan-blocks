import { useEffect, useMemo, useRef, useState } from 'react';
import { CityScene, type Mode } from './city/CityScene';
import { ISLAND_OUTLINE, LANDMARKS, REGIONS, type Landmark } from './city/cityData';
import { CENTRAL_PARK_BOUNDS, MANHATTAN_BOUNDS } from './city/geography';
import { BRIDGES } from './city/worldData';
import { handleMovementKeyDown, handleMovementKeyUp } from './city/input';
import './nyc.css';

const MAP_BOUNDS = MANHATTAN_BOUNDS;
const mapX = (x: number) => x;
const mapY = (z: number) => z;

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const city = useRef<CityScene | undefined>(undefined);
  const [mode, setMode] = useState<Mode>('orbit');
  const [pos, setPos] = useState({ x: 0, z: 0 });
  const [blocks, setBlocks] = useState(0);
  const [night, setNight] = useState(false);
  const [destOpen, setDestOpen] = useState(() => innerWidth > 1000 && innerHeight > 650);
  const [history, setHistory] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const [reference, setReference] = useState(false);
  const [selected, setSelected] = useState<Landmark | undefined>();
  const [activeDestinationId, setActiveDestinationId] = useState<string>('full');
  const modalOpenRef = useRef(false);
  modalOpenRef.current = history || reference || webglError;

  useEffect(() => {
    const el = canvas.current;
    if (!el) return undefined;
    let scene: CityScene;
    try {
      scene = new CityScene(el, { onMode: setMode, onPosition: (x, z) => setPos({ x, z }), onBlock: setBlocks, onError: () => setWebglError(true) });
    } catch {
      setWebglError(true);
      return undefined;
    }
    city.current = scene;
    (window as Window & { __city?: unknown }).__city = {
      scene,
      renderer: scene.renderer,
      getState: () => ({ mode: scene.mode, position: { x: scene.player.x, y: scene.player.y, z: scene.player.z }, camera: scene.camera.position.toArray(), drawCalls: scene.renderer.info.render.calls, objects: scene.scene.children.length, blocks: scene.count, worldStats: scene.world?.stats, bounds: scene.world?.bounds }),
      bounds: scene.world?.bounds,
    };
    const down = (event: KeyboardEvent) => { handleMovementKeyDown(event, scene, modalOpenRef.current); };
    const up = (event: KeyboardEvent) => { handleMovementKeyUp(event, scene); };
    const pointer = (event: PointerEvent) => scene.pointer(event);
    const lock = () => { scene.locked = document.pointerLockElement === el; };
    const blur = () => scene.clearInput();
    const visibility = () => { if (document.hidden) scene.clearInput(); };
    const pointerUp = () => scene.endPointerDrag();
    const lost = () => setWebglError(true);
    el.addEventListener('webglcontextlost', lost);
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    window.addEventListener('pointermove', pointer); window.addEventListener('pointerup', pointerUp); document.addEventListener('pointerlockchange', lock); document.addEventListener('visibilitychange', visibility); window.addEventListener('blur', blur);
    return () => {
      el.removeEventListener('webglcontextlost', lost); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up);
      window.removeEventListener('pointermove', pointer); window.removeEventListener('pointerup', pointerUp); document.removeEventListener('pointerlockchange', lock); document.removeEventListener('visibilitychange', visibility); window.removeEventListener('blur', blur);
      scene.dispose(); city.current = undefined;
    };
  }, []);

  useEffect(() => {
    const paused = history || reference || webglError;
    if (city.current) { city.current.paused = paused; if (paused) city.current.clearInput(); }
  }, [history, reference, webglError]);

  const mapPath = useMemo(() => ISLAND_OUTLINE.map((ring) => ring.map((point, index) => `${index ? 'L' : 'M'}${mapX(point.x).toFixed(2)} ${mapY(point.z).toFixed(2)}`).join(' ') + 'Z').join(' '), []);
  const parkPath = useMemo(() => `M${mapX(CENTRAL_PARK_BOUNDS.minX)} ${mapY(CENTRAL_PARK_BOUNDS.minZ)} H${mapX(CENTRAL_PARK_BOUNDS.maxX)} V${mapY(CENTRAL_PARK_BOUNDS.maxZ)} H${mapX(CENTRAL_PARK_BOUNDS.minX)} Z`, []);
  const bridgePath = useMemo(() => BRIDGES.map((bridge) => `M${mapX(bridge.from[0]).toFixed(2)} ${mapY(bridge.from[1]).toFixed(2)} L${mapX(bridge.to[0]).toFixed(2)} ${mapY(bridge.to[1]).toFixed(2)}`).join(' '), []);
  const setModeSafe = (next: Mode) => {
    document.exitPointerLock?.();
    city.current?.setMode(next);
    setMode(next);
    // Orbit is the full-island view; walk and flight keep the chosen destination.
    if (next === 'orbit') {
      setActiveDestinationId('full');
      setSelected(undefined);
    }
  };
  const goRegion = (id: string) => {
    const region = REGIONS.find((item) => item.id === id);
    if (!region || !city.current) return;
    if (id === 'full') { city.current.setMode('orbit'); setMode('orbit'); city.current.resetOverview(); }
    else city.current.teleport(region.x, region.z, { height: 3, distance: 90 });
    setActiveDestinationId(id);
    setSelected(undefined);
  };
  const goLandmark = (landmark: Landmark) => {
    city.current?.teleport(landmark.x, landmark.z, {
      height: landmark.height ?? 4,
      distance: landmark.focusDistance,
      targetY: landmark.cameraTarget,
      safeX: landmark.safeX,
      safeZ: landmark.safeZ,
      focusX: landmark.focusX,
      focusZ: landmark.focusZ,
      cameraOffsetX: landmark.cameraOffsetX,
      cameraOffsetY: landmark.cameraOffsetY,
      cameraOffsetZ: landmark.cameraOffsetZ,
    });
    setActiveDestinationId(landmark.id);
    setSelected(landmark);
  };
  const showHistory = () => { city.current?.clearInput(); document.exitPointerLock(); setHistory(true); };

  return <main className={`app ${mode}`}>
    <canvas ref={canvas} tabIndex={0} aria-label="New York City exploration scene" onPointerDown={(event) => { if (mode !== 'orbit' && event.pointerType === 'mouse') { city.current?.beginPointerDrag(event.nativeEvent); try { const request = canvas.current?.requestPointerLock?.(); request?.catch(() => undefined); } catch { /* drag look remains available when pointer lock is blocked */ } } }} />
    <header className="topbar"><div className="brand"><span className="brand-mark">▦</span><span>NEW YORK CITY<br /><small>FULL ISLAND</small></span></div><div className="top-actions"><button className="icon-btn" onClick={() => { setNight(!night); city.current?.toggleNight(!night); }} title="Toggle day/night">{night ? '☼' : '◐'}</button><button className="history-btn" onClick={showHistory}>UPDATE HISTORY <span>↗</span></button></div></header>
    <aside className={`destinations ${!destOpen ? 'closed' : ''}`}><button className="collapse" aria-label={destOpen ? 'Hide destinations' : 'Show destinations'} onClick={() => setDestOpen((open) => !open)}>{destOpen ? '‹' : '›'}</button>{destOpen && <div className="destinations-body">
      <div className="eyebrow">EXPLORE THE WHOLE ISLAND</div><h1>Choose a<br /><em>destination</em></h1><p className="muted">Explore Battery to Inwood with contextual shores, district navigation and 45,000+ local building footprints.</p>
      <div className="region-list">{REGIONS.map((region) => <button key={region.id} className={`region ${activeDestinationId === region.id ? 'active gi-pulse' : ''}`} aria-current={activeDestinationId === region.id ? 'true' : undefined} onClick={() => goRegion(region.id)}><span><strong>{region.label}</strong><small>{region.subtitle}</small></span><b>↗</b></button>)}</div>
      <div className="dest-list">{LANDMARKS.map((landmark) => { const active = activeDestinationId === landmark.id; return <button key={landmark.id} className={`dest ${active ? 'active gi-pulse' : ''}`} aria-current={active ? 'true' : undefined} onClick={() => goLandmark(landmark)}><span className="dest-dot" style={{ background: `#${landmark.color.toString(16).padStart(6, '0')}` }} /><span><strong>{landmark.name}</strong><small>{landmark.subtitle}</small></span><b>↗</b></button>; })}</div>
      <button className="reference-note" onClick={() => { city.current?.keys.clear(); document.exitPointerLock(); setReference(true); }}><span>✦</span><span><strong>VIEW ARCHITECTURAL STUDY</strong><br />Generated visual material reference · 08 SEP 2026</span></button>
    </div>}</aside>
    <div className="crosshair" />
    {selected && !destOpen && <aside className="landmark-drawer"><button className="close" aria-label="Close landmark details" onClick={() => setSelected(undefined)}>×</button><div className="eyebrow">{selected.height ? `ARCHITECTURAL DETAIL · ${Math.round(selected.height * 25)}M TIP` : 'GEOGRAPHIC DESTINATION · FULL STUDY'}</div><h2>{selected.name}</h2><p>{selected.description}</p><a href={selected.source} target="_blank" rel="noreferrer">READ SOURCE ↗</a></aside>}
    <div className="map-card"><div className="map-head"><span>MANHATTAN / LIVE</span><b>{mode.toUpperCase()}</b></div><div className="minimap"><svg viewBox={`${MAP_BOUNDS.minX} ${MAP_BOUNDS.minZ} ${MAP_BOUNDS.maxX - MAP_BOUNDS.minX} ${MAP_BOUNDS.maxZ - MAP_BOUNDS.minZ}`} preserveAspectRatio="xMidYMid meet" aria-label="Full Manhattan geographic outline"><path d={mapPath} fill="#416f70" stroke="#d7cfae" strokeWidth="1.2" /><path d={parkPath} fill="#72966a" stroke="#a5b891" strokeWidth=".8" /><path d={bridgePath} fill="none" stroke="#d0b67d" strokeWidth="1.2" />{LANDMARKS.map((landmark) => <circle key={landmark.id} cx={mapX(landmark.x)} cy={mapY(landmark.z)} r={landmark.id === activeDestinationId ? 4 : 2.4} fill={`#${landmark.color.toString(16).padStart(6, '0')}`} stroke={landmark.id === activeDestinationId ? '#fff2ce' : 'none'} strokeWidth="1" />)}<circle cx={mapX(pos.x)} cy={mapY(pos.z)} r="3.5" fill="#e0be76" stroke="#fff2ce" strokeWidth="1" /></svg></div><div className="map-foot"><span>⇣ {Math.round(pos.x)}, {Math.round(pos.z)}</span><span className="status-dot">● ONLINE</span></div></div>
    <footer className="controls"><div className="mode-tabs"><button className={mode === 'orbit' ? 'active gi-pulse' : ''} onClick={() => setModeSafe('orbit')}>ORBIT <small>01</small></button><button className={mode === 'walk' ? 'active gi-pulse' : ''} onClick={() => setModeSafe('walk')}>WALK <small>02</small></button><button className={mode === 'fly' ? 'active gi-pulse' : ''} onClick={() => setModeSafe('fly')}>FREE FLIGHT <small>03</small></button></div><div className="hint">{mode === 'orbit' ? 'Drag to orbit · Scroll to zoom · choose a region or landmark' : <>W A S D <span>move</span> · SHIFT <span>sprint / boost</span> · {mode === 'fly' ? 'SPACE / E rise · Q / CTRL descend · ' : ''}drag or click scene to look · Esc releases</>}</div><div className="edit-controls"><button disabled={mode === 'orbit'} onClick={() => city.current?.addBlock()}>＋ <span>BLOCK</span></button><button disabled={mode === 'orbit'} onClick={() => city.current?.removeBlock()}>− <span>REMOVE</span></button><span className="block-count">{blocks} edits</span></div></footer>
    <div className={`touch-pad ${mode === 'orbit' ? 'hidden' : ''}`}><button onPointerDown={() => city.current?.keys.add('w')} onPointerUp={() => city.current?.keys.clear()} onPointerCancel={() => city.current?.keys.clear()}>▲</button><span><button onPointerDown={() => city.current?.keys.add('a')} onPointerUp={() => city.current?.keys.clear()}>◀</button><button onPointerDown={() => city.current?.keys.add('s')} onPointerUp={() => city.current?.keys.clear()}>▼</button><button onPointerDown={() => city.current?.keys.add('d')} onPointerUp={() => city.current?.keys.clear()}>▶</button></span>{mode === 'fly' && <span><button onPointerDown={() => city.current?.keys.add(' ')} onPointerUp={() => city.current?.keys.clear()}>＋</button><button onPointerDown={() => city.current?.keys.add('descend')} onPointerUp={() => city.current?.keys.clear()}>−</button></span>}</div>
    {webglError && <div className="modal"><div className="modal-inner"><div className="eyebrow">RENDERER PAUSED</div><h2>Scene needs a retry</h2><p className="provenance">The WebGL context was interrupted. Reload the page to restore the city.</p><button className="history-btn" onClick={() => location.reload()}>RELOAD CITY ↗</button></div></div>}
    {reference && <div className="modal" onClick={() => setReference(false)}><div className="modal-inner study" onClick={(event) => event.stopPropagation()}><button className="close" onClick={() => setReference(false)}>×</button><div className="eyebrow">MATERIAL REFERENCE</div><h2>Architectural study</h2><img className="reference-full" src={`${import.meta.env.BASE_URL}nyc-reference.png`} alt="Generated New York architectural material reference" /><p className="provenance">Generated image reference · 08 Sep 2026. Used for the scene palette and silhouette language; geographic coordinates and building heights come from cited source data.</p></div></div>}
    {history && <div className="modal" onClick={() => { document.exitPointerLock(); setHistory(false); }}><div className="modal-inner" onClick={(event) => event.stopPropagation()}><button className="close" onClick={() => { document.exitPointerLock(); setHistory(false); }}>×</button><div className="eyebrow">UPDATE HISTORY</div><h2>Manhattan / Full Island</h2><div className="update"><b>08 SEP 2026</b><span>Landmark navigation pass</span><small>Rockefeller Center, Grand Central, High Line and Brooklyn Bridge models with ten destinations, selection pulse and landmark framing. DUMBO now has a grounded bridge-facing warehouse street study with walkable collision footprints.</small></div><div className="update"><b>08 SEP 2026</b><span>Landmark expansion</span><small>Central Park, Liberty Island and Times Square destinations with geographic framing and a six marker minimap.</small></div><div className="update"><b>08 SEP 2026</b><span>Full island geography</span><small>Geographic bounds, contextual rivers and district navigation from Battery to Inwood.</small></div><div className="update"><b>08 SEP 2026</b><span>Architectural detail pass</span><small>Real building footprints and dedicated Empire State, Chrysler and One World Trade Center studies with source links.</small></div><div className="update"><b>08 SEP 2026</b><span>Exploration controls repair</span><small>Physical WASD mapping for Korean layouts, reliable key release, canvas focus, drag look fallback and safer flight speed.</small></div><p className="data-sources"><a href="https://data.cityofnewyork.us/resource/5zhs-2jue.json" target="_blank" rel="noreferrer">BUILDING FOOTPRINTS ↗</a><br /><a href="https://data.cityofnewyork.us/resource/gthc-hcne.json" target="_blank" rel="noreferrer">BOROUGH BOUNDARIES ↗</a></p></div></div>}
  </main>;
}

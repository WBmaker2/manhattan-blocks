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
    <canvas ref={canvas} tabIndex={0} aria-label="뉴욕 탐험 장면" onPointerDown={(event) => { if (mode !== 'orbit' && event.pointerType === 'mouse') { city.current?.beginPointerDrag(event.nativeEvent); try { const request = canvas.current?.requestPointerLock?.(); request?.catch(() => undefined); } catch { /* drag look remains available when pointer lock is blocked */ } } }} />
    <header className="topbar"><div className="brand"><span className="brand-mark">▦</span><span>뉴욕<br /><small>맨해튼 전체</small></span></div><div className="top-actions"><button className="icon-btn" onClick={() => { setNight(!night); city.current?.toggleNight(!night); }} title="낮과 밤 전환">{night ? '☼' : '◐'}</button><button className="history-btn" onClick={showHistory}>업데이트 내역 <span>↗</span></button></div></header>
    <aside className={`destinations ${!destOpen ? 'closed' : ''}`}><button className="collapse" aria-label={destOpen ? '목적지 숨기기' : '목적지 보이기'} onClick={() => setDestOpen((open) => !open)}>{destOpen ? '‹' : '›'}</button>{destOpen && <div className="destinations-body">
      <div className="eyebrow">맨해튼 전체 탐험</div><h1>목적지를<br /><em>선택하세요</em></h1><p className="muted">배터리에서 인우드까지, 강변과 지구별 풍경을 따라 실제 건물 4만 5천여 개의 위치와 윤곽을 살펴보세요.</p>
      <div className="region-list">{REGIONS.map((region) => <button key={region.id} className={`region ${activeDestinationId === region.id ? 'active gi-pulse' : ''}`} aria-current={activeDestinationId === region.id ? 'true' : undefined} onClick={() => goRegion(region.id)}><span><strong>{region.label}</strong><small>{region.subtitle}</small></span><b>↗</b></button>)}</div>
      <div className="dest-list">{LANDMARKS.map((landmark) => { const active = activeDestinationId === landmark.id; return <button key={landmark.id} className={`dest ${active ? 'active gi-pulse' : ''}`} aria-current={active ? 'true' : undefined} onClick={() => goLandmark(landmark)}><span className="dest-dot" style={{ background: `#${landmark.color.toString(16).padStart(6, '0')}` }} /><span><strong>{landmark.name}</strong><small>{landmark.subtitle}</small></span><b>↗</b></button>; })}</div>
      <button className="reference-note" onClick={() => { city.current?.keys.clear(); document.exitPointerLock(); setReference(true); }}><span>✦</span><span><strong>건축 참고 이미지</strong><br />생성된 시각 자료 · 2026년 9월 8일</span></button>
    </div>}</aside>
    <div className="crosshair" />
    {selected && !destOpen && <aside className="landmark-drawer"><button className="close" aria-label="랜드마크 상세 닫기" onClick={() => setSelected(undefined)}>×</button><div className="eyebrow">{selected.height ? `건축 상세 · ${Math.round(selected.height * 25)}m 높이` : '지역 둘러보기'}</div><h2>{selected.name}</h2><p>{selected.description}</p><a href={selected.source} target="_blank" rel="noreferrer">출처 읽기 ↗</a></aside>}
    <div className="map-card"><div className="map-head"><span>맨해튼 / 실시간</span><b>{mode === 'orbit' ? '둘러보기' : mode === 'walk' ? '걷기' : '자유 비행'}</b></div><div className="minimap"><svg viewBox={`${MAP_BOUNDS.minX} ${MAP_BOUNDS.minZ} ${MAP_BOUNDS.maxX - MAP_BOUNDS.minX} ${MAP_BOUNDS.maxZ - MAP_BOUNDS.minZ}`} preserveAspectRatio="xMidYMid meet" aria-label="맨해튼 전체 지리적 윤곽"><path d={mapPath} fill="#416f70" stroke="#d7cfae" strokeWidth="1.2" /><path d={parkPath} fill="#72966a" stroke="#a5b891" strokeWidth=".8" /><path d={bridgePath} fill="none" stroke="#d0b67d" strokeWidth="1.2" />{LANDMARKS.map((landmark) => <circle key={landmark.id} cx={mapX(landmark.x)} cy={mapY(landmark.z)} r={landmark.id === activeDestinationId ? 4 : 2.4} fill={`#${landmark.color.toString(16).padStart(6, '0')}`} stroke={landmark.id === activeDestinationId ? '#fff2ce' : 'none'} strokeWidth="1" />)}<circle cx={mapX(pos.x)} cy={mapY(pos.z)} r="3.5" fill="#e0be76" stroke="#fff2ce" strokeWidth="1" /></svg></div><div className="map-foot"><span>⇣ {Math.round(pos.x)}, {Math.round(pos.z)}</span><span className="status-dot">● 온라인</span></div></div>
    <footer className="controls"><div className="mode-tabs"><button className={mode === 'orbit' ? 'active gi-pulse' : ''} onClick={() => setModeSafe('orbit')}>둘러보기 <small>01</small></button><button className={mode === 'walk' ? 'active gi-pulse' : ''} onClick={() => setModeSafe('walk')}>걷기 <small>02</small></button><button className={mode === 'fly' ? 'active gi-pulse' : ''} onClick={() => setModeSafe('fly')}>자유 비행 <small>03</small></button></div><div className="hint">{mode === 'orbit' ? '드래그로 둘러보기 · 스크롤로 확대/축소 · 지역이나 랜드마크 선택' : <>W A S D <span>이동</span> · SHIFT <span>달리기 / 가속</span> · {mode === 'fly' ? 'SPACE / E 상승 · Q / CTRL 하강 · ' : ''}장면을 드래그하거나 클릭해 시점 이동 · Esc 잠금 해제</>}</div><div className="edit-controls"><button disabled={mode === 'orbit'} onClick={() => city.current?.addBlock()}>＋ <span>블록 추가</span></button><button disabled={mode === 'orbit'} onClick={() => city.current?.removeBlock()}>− <span>삭제</span></button><span className="block-count">{blocks}개 수정</span></div></footer>
    <div className={`touch-pad ${mode === 'orbit' ? 'hidden' : ''}`}><button aria-label="앞으로 이동" onPointerDown={() => city.current?.keys.add('w')} onPointerUp={() => city.current?.keys.clear()} onPointerCancel={() => city.current?.keys.clear()}>▲</button><span><button aria-label="왼쪽 이동" onPointerDown={() => city.current?.keys.add('a')} onPointerUp={() => city.current?.keys.clear()}>◀</button><button aria-label="뒤로 이동" onPointerDown={() => city.current?.keys.add('s')} onPointerUp={() => city.current?.keys.clear()}>▼</button><button aria-label="오른쪽 이동" onPointerDown={() => city.current?.keys.add('d')} onPointerUp={() => city.current?.keys.clear()}>▶</button></span>{mode === 'fly' && <span><button aria-label="상승" onPointerDown={() => city.current?.keys.add(' ')} onPointerUp={() => city.current?.keys.clear()}>＋</button><button aria-label="하강" onPointerDown={() => city.current?.keys.add('descend')} onPointerUp={() => city.current?.keys.clear()}>−</button></span>}</div>
    {webglError && <div className="modal"><div className="modal-inner"><div className="eyebrow">렌더러 일시정지</div><h2>장면을 다시 불러와야 합니다</h2><p className="provenance">WebGL 연결이 중단되었습니다. 페이지를 새로 고치면 도시를 복원할 수 있습니다.</p><button className="history-btn" onClick={() => location.reload()}>도시 새로 고침 ↗</button></div></div>}
    {reference && <div className="modal" onClick={() => setReference(false)}><div className="modal-inner study" onClick={(event) => event.stopPropagation()}><button className="close" aria-label="자료 닫기" onClick={() => setReference(false)}>×</button><div className="eyebrow">건축 참고 자료</div><h2>건축 연구</h2><img className="reference-full" src={`${import.meta.env.BASE_URL}nyc-reference.png`} alt="생성된 뉴욕 건축 참고 이미지" /><p className="provenance">2026년 9월 8일 생성 이미지 참고 자료입니다. 장면의 색상과 실루엣 표현에 활용했으며, 지리 좌표와 건물 높이는 인용된 원자료를 따릅니다.</p></div></div>}
    {history && <div className="modal" onClick={() => { document.exitPointerLock(); setHistory(false); }}><div className="modal-inner" onClick={(event) => event.stopPropagation()}><button className="close" aria-label="업데이트 내역 닫기" onClick={() => { document.exitPointerLock(); setHistory(false); }}>×</button><div className="eyebrow">업데이트 내역</div><h2>맨해튼 / 전체 섬</h2><div className="update"><b>2026년 9월 8일</b><span>랜드마크 탐색 개선</span><small>록펠러 센터, 그랜드 센트럴, 하이 라인, 브루클린 브리지 모델과 열 개의 목적지, 선택 강조 효과, 랜드마크 구도를 추가했습니다. 덤보에는 맨해튼 브리지를 바라보는 창고 거리와 걸을 수 있는 충돌 영역을 반영했습니다.</small></div><div className="update"><b>2026년 9월 8일</b><span>랜드마크 확장</span><small>센트럴 파크, 리버티 아일랜드, 타임스 스퀘어 목적지와 지리적 구도, 여섯 개 마커 미니맵을 추가했습니다.</small></div><div className="update"><b>2026년 9월 8일</b><span>전체 섬 지리</span><small>배터리에서 인우드까지의 지리적 경계, 주변 강과 지구별 탐색을 반영했습니다.</small></div><div className="update"><b>2026년 9월 8일</b><span>건축 상세 개선</span><small>실제 건물 위치와 윤곽을 반영하고 엠파이어 스테이트, 크라이슬러, 원 월드 트레이드 센터의 전용 연구 장면 및 출처 링크를 추가했습니다.</small></div><div className="update"><b>2026년 9월 8일</b><span>탐색 조작 개선</span><small>한글 입력 상태에서도 물리적 WASD 키를 사용할 수 있도록 하고, 키 해제와 캔버스 포커스, 드래그 시점 이동, 비행 속도를 안정화했습니다.</small></div><div className="update"><b>2026년 9월 8일</b><span>센트럴 파크 및 한국어 표시</span><small>센트럴 파크의 지형 연구와 공원 랜드마크 안내를 보강하고, 앱의 사용자 표시 문구를 한국어로 번역했습니다.</small></div><p className="data-sources"><a href="https://data.cityofnewyork.us/resource/5zhs-2jue.json" target="_blank" rel="noreferrer">건물 위치 원자료 ↗</a><br /><a href="https://data.cityofnewyork.us/resource/gthc-hcne.json" target="_blank" rel="noreferrer">자치구 경계 원자료 ↗</a></p></div></div>}
  </main>;
}

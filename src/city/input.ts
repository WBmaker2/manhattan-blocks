export type MovementKey = 'w' | 'a' | 's' | 'd' | 'shift' | ' ' | 'ascend' | 'descend';

const CODE_TO_MOVEMENT: Readonly<Record<string, MovementKey>> = {
  KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd',
  ShiftLeft: 'shift', ShiftRight: 'shift',
  Space: ' ', KeyE: 'ascend', KeyQ: 'descend',
  ControlLeft: 'descend', ControlRight: 'descend', PageDown: 'descend',
};

export function movementKeyFromCode(code: string): MovementKey | undefined {
  return CODE_TO_MOVEMENT[code];
}

export function isEditableTarget(target: EventTarget | null): boolean {
  return typeof HTMLElement !== 'undefined' && target instanceof HTMLElement && Boolean(target.closest('input, textarea, select, [contenteditable="true"]'));
}

type KeyInput = { code: string; target?: EventTarget | null; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean; preventDefault: () => void };
type KeyState = { keys: Set<string> };

/** Shared browser handler. Using KeyboardEvent.code keeps controls stable with Korean layouts. */
export function handleMovementKeyDown(event: KeyInput, state: KeyState, modalOpen = false): boolean {
  const bareControl = event.code === 'ControlLeft' || event.code === 'ControlRight';
  if (modalOpen || isEditableTarget(event.target ?? null) || (event.ctrlKey && !bareControl) || event.metaKey || event.altKey) return false;
  const key = movementKeyFromCode(event.code);
  if (!key) return false;
  event.preventDefault();
  state.keys.add(key);
  return true;
}

export function handleMovementKeyUp(event: KeyInput, state: KeyState): boolean {
  const key = movementKeyFromCode(event.code);
  if (!key) return false;
  state.keys.delete(key);
  return true;
}

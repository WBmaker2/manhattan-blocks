import { describe, expect, it, vi } from 'vitest';
import { handleMovementKeyDown, handleMovementKeyUp } from '../src/city/input';

function event(code: string, extra: Record<string, unknown> = {}) {
  return { code, target: null, preventDefault: vi.fn(), ...extra };
}

describe('NYC exploration keyboard handler', () => {
  it('uses physical code for Korean layouts and releases the same movement key', () => {
    const state = { keys: new Set<string>() };
    const down = event('KeyW');
    expect(handleMovementKeyDown(down, state)).toBe(true);
    expect(state.keys).toEqual(new Set(['w']));
    expect(down.preventDefault).toHaveBeenCalledOnce();

    const up = event('KeyW');
    expect(handleMovementKeyUp(up, state)).toBe(true);
    expect(state.keys.size).toBe(0);
  });

  it('keeps vertical flight controls symmetric across alternate keys', () => {
    const state = { keys: new Set<string>() };
    handleMovementKeyDown(event('Space'), state);
    handleMovementKeyDown(event('KeyQ'), state);
    handleMovementKeyDown(event('ControlLeft'), state);
    expect(state.keys).toEqual(new Set([' ', 'descend']));
    handleMovementKeyUp(event('KeyQ'), state);
    handleMovementKeyUp(event('ControlLeft'), state);
    expect(state.keys).toEqual(new Set([' ']));
    handleMovementKeyUp(event('Space'), state);
    expect(state.keys.size).toBe(0);
  });

  it('does not steal shortcuts or modal input', () => {
    const state = { keys: new Set<string>() };
    expect(handleMovementKeyDown(event('KeyW', { ctrlKey: true }), state)).toBe(false);
    expect(handleMovementKeyDown(event('KeyW'), state, true)).toBe(false);
    expect(state.keys.size).toBe(0);
  });
});

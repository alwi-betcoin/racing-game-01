// Keyboard and mouse state for menus and driving.
export function createInput() {
  const keys = new Set();
  const state = { keys, mouseX: 0, mouseY: 0, clicked: false, anyKey: false };
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      keys.add(e.code); state.anyKey = true;
    });
    window.addEventListener('keyup', (e) => keys.delete(e.code));
    window.addEventListener('mousemove', (e) => { state.mouseX = e.clientX; state.mouseY = e.clientY; });
    window.addEventListener('mousedown', () => { state.clicked = true; state.anyKey = true; });
  }
  return state;
}
export function driveInput(input) {
  const k = input.keys;
  return {
    throttle: (k.has('ArrowUp') || k.has('KeyW')) ? 1 : 0,
    brake: (k.has('ArrowDown') || k.has('KeyS')) ? 1 : 0,
    steer: ((k.has('ArrowRight') || k.has('KeyD')) ? 1 : 0) - ((k.has('ArrowLeft') || k.has('KeyA')) ? 1 : 0),
    drift: k.has('Space') || k.has('ShiftLeft') || k.has('ShiftRight'),
  };
}
export function consumeClick(input) { const c = input.clicked; input.clicked = false; return c; }

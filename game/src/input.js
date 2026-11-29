// Keyboard input for two local players on one keyboard.
// P1 (Bram): A/D move, W jump, S block, F light, G heavy, H special.
// P2 (Vesk): arrows move/jump/block, , light, . heavy, / special.

const down = new Set();
const pressed = new Set();

export function initInput() {
  addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (!down.has(e.code)) pressed.add(e.code);
    down.add(e.code);
    if (window.__duelSfx) window.__duelSfx();
  });
  addEventListener('keyup', (e) => down.delete(e.code));
}

export function readControls(player) {
  const p = player === 1
    ? { left: 'KeyA', right: 'KeyD', up: 'KeyW', block: 'KeyS', light: 'KeyF', heavy: 'KeyG', special: 'KeyH' }
    : { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', block: 'ArrowDown', light: 'Comma', heavy: 'Period', special: 'Slash' };
  return {
    left: down.has(p.left), right: down.has(p.right),
    up: down.has(p.up), block: down.has(p.block),
    light: pressed.has(p.light), heavy: pressed.has(p.heavy), special: pressed.has(p.special),
  };
}

export function endFrame() { pressed.clear(); }
export function wasPressed(code) { return pressed.has(code); }

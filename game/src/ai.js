// A simple CPU opponent for player 2: approach, keep a spacing band,
// attack in range with a mix of light/heavy/special, sometimes block.

export function aiControls(ai, foe, frame) {
  const c = { left: false, right: false, up: false, block: false, light: false, heavy: false, special: false };
  const dx = foe.x - ai.x;
  const dist = Math.abs(dx);
  const toward = dx > 0 ? 'right' : 'left';
  const away = dx > 0 ? 'left' : 'right';
  // deterministic-ish variety from the frame counter
  const r = ((frame * 2654435761) >>> 8) % 100;
  if (ai.state === 'idle') {
    if (foe.state === 'attack' && dist < 190 && r < 42) { c.block = true; return c; }
    if (dist > 165) {
      c[toward] = true;
      if (dist > 330 && r < 10) c.special = true; // dash-through from range
    } else if (dist < 95) {
      if (r < 55) c.light = true;
      else if (r < 66) c[away] = true;
    } else {
      if (r < 34) c.heavy = true;
      else if (r < 52) c.light = true;
      else if (r < 58) c.special = true;
      else if (r < 70) c[toward] = true;
    }
    if (foe.y < -40 && r < 20) c.up = true;
  }
  return c;
}

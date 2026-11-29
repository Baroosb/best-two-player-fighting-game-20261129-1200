// Combat resolution: attack phases, hit detection, hitstop, sparks,
// screen shake, chip damage on blocked heavies, and generated sound.

export const GROUND_Y = 600;
export const ARENA = { left: 70, right: 1210 };

const sfx = {
  ctx: null,
  ensure() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },
  blip(freq, dur, type, gain) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * 0.4), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t); o.stop(t + dur);
  },
  swing() { this.blip(300, 0.08, 'sawtooth', 0.05); },
  hit(heavy) { this.blip(heavy ? 90 : 140, heavy ? 0.16 : 0.1, 'square', 0.12); },
  block() { this.blip(520, 0.06, 'triangle', 0.08); },
  ko() { this.blip(60, 0.5, 'sawtooth', 0.14); },
};
export { sfx };

export function startMove(f, kind) {
  const mv = f.def.moves[kind];
  f.state = 'attack'; f.stateT = 0;
  f.move = mv; f.moveKind = kind; f.hasHit = false;
  if (mv.leap) { f.vx = f.facing * 4.4; f.vy = -11.5; }
  if (mv.lunge) { f.vx = f.facing * 7.5; }
  if (mv.dash) { f.vx = f.facing * 13; }
  sfx.swing();
}

// One fixed step of combat for both fighters. Returns events via fx.
export function stepCombat(a, b, fx) {
  for (const [f, foe] of [[a, b], [b, a]]) {
    f.stateT++;
    if (f.flash > 0) f.flash--;
    // gravity / air
    if (f.y < 0 || f.vy !== 0) {
      f.x += f.vx; f.y += f.vy; f.vy += 0.7;
      if (f.y >= 0) { f.y = 0; f.vy = 0; f.vx = 0; }
    }
    if (f.state === 'attack' && f.move) {
      const mv = f.move;
      const phase = f.stateT;
      if (phase > mv.startup && phase <= mv.startup + mv.active && !f.hasHit) {
        tryHit(f, foe, mv, fx);
      }
      if (phase >= mv.startup + mv.active + mv.recovery) {
        f.state = 'idle'; f.stateT = 0; f.move = null; f.moveKind = null;
        if (!mv.dash) f.vx = 0;
      }
      if (mv.dash && phase > mv.startup + mv.active) f.vx = 0;
    }
    if (f.state === 'hit' && f.stateT > 14) { f.state = 'idle'; f.stateT = 0; }
    if (f.state === 'blocked' && f.stateT > 9) { f.state = 'idle'; f.stateT = 0; }
    // arena clamp + body separation
    f.x = Math.max(ARENA.left, Math.min(ARENA.right, f.x));
  }
  // push apart if overlapping
  const minGap = (a.def.width + b.def.width) / 2 - 6;
  const d = b.x - a.x;
  if (Math.abs(d) < minGap && a.y === 0 && b.y === 0) {
    const push = (minGap - Math.abs(d)) / 2 * Math.sign(d || 1);
    a.x -= push; b.x += push;
    a.x = Math.max(ARENA.left, Math.min(ARENA.right, a.x));
    b.x = Math.max(ARENA.left, Math.min(ARENA.right, b.x));
  }
}

function tryHit(f, foe, mv, fx) {
  if (foe.state === 'ko') return;
  const reach = f.x + f.facing * (f.def.width / 2 + mv.range);
  const near = f.x + f.facing * (f.def.width / 2 - 10);
  const lo = Math.min(near, reach), hi = Math.max(near, reach);
  const foeLo = foe.x - foe.def.width / 2, foeHi = foe.x + foe.def.width / 2;
  const vertOk = Math.abs((GROUND_Y + f.y) - (GROUND_Y + foe.y)) < 150;
  if (!vertOk || foeHi < lo || foeLo > hi) return;
  f.hasHit = true;
  const hitX = foe.x - foe.facing * foe.def.width / 2;
  const hitY = GROUND_Y + foe.y - foe.def.height * 0.62;
  if (foe.block) {
    const chip = mv.chip || 0;
    foe.hp = Math.max(0, foe.hp - chip);
    foe.state = 'blocked'; foe.stateT = 0;
    foe.x += f.facing * (mv.push * 0.6);
    fx.sparks.push({ x: hitX, y: hitY, color: '#9fd8ff', n: 7, block: true });
    fx.hitstop = Math.max(fx.hitstop, 3);
    sfx.block();
    if (foe.hp <= 0) foe.state = 'ko';
  } else {
    foe.hp = Math.max(0, foe.hp - mv.damage);
    foe.state = foe.hp <= 0 ? 'ko' : 'hit'; foe.stateT = 0;
    foe.flash = 6;
    foe.x += f.facing * mv.push;
    fx.sparks.push({ x: hitX, y: hitY, color: f.def.accent, n: mv.damage >= 10 ? 16 : 10 });
    fx.hitstop = Math.max(fx.hitstop, mv.hitstop);
    if (mv.shake) fx.shake = Math.max(fx.shake, mv.shake);
    sfx.hit(mv.damage >= 10);
    if (foe.state === 'ko') sfx.ko();
  }
}

// Bram vs Vesk — a two-player arena fighter on one keyboard.
// Round state machine: intro (ROUND n / FIGHT) -> fight -> KO -> next
// round or match end. Best of 3 rounds, 60 second timer.

import { FIGHTERS, makeFighter } from './fighters.js';
import { stepCombat, startMove, sfx, ARENA } from './combat.js';
import { drawStage, drawFighter, drawSparks, drawHud, drawBannerText, drawControlsHint } from './render.js';
import { initInput, readControls, endFrame, wasPressed } from './input.js';
import { aiControls } from './ai.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;

const game = {
  p1: makeFighter(FIGHTERS.bram, 380, 1),
  p2: makeFighter(FIGHTERS.vesk, 900, -1),
  round: 1, phase: 'intro', phaseT: 0,
  timer: 60, frame: 0, cpu: true,
  fx: { hitstop: 0, shake: 0, sparks: [] },
  sparks: [], shotBanner: null, frozen: false,
};

function resetRound() {
  const w1 = game.p1.wins, w2 = game.p2.wins;
  game.p1 = makeFighter(FIGHTERS.bram, 380, 1);
  game.p2 = makeFighter(FIGHTERS.vesk, 900, -1);
  game.p1.wins = w1; game.p2.wins = w2;
  game.timer = 60; game.phase = 'intro'; game.phaseT = 0;
  game.sparks = []; game.fx.hitstop = 0; game.fx.shake = 0;
}

function applyControls(f, foe, c) {
  if (f.state === 'ko') return;
  f.block = false;
  if (f.state !== 'idle') return;
  f.facing = foe.x >= f.x ? 1 : -1;
  if (c.block && f.y === 0) { f.block = true; return; }
  if (c.light) return startMove(f, 'light');
  if (c.heavy) return startMove(f, 'heavy');
  if (c.special) return startMove(f, 'special');
  if (c.left) f.x -= f.def.speed;
  if (c.right) f.x += f.def.speed;
  if (c.up && f.y === 0) { f.vy = -13.5; f.y = -0.1; }
  f.x = Math.max(ARENA.left, Math.min(ARENA.right, f.x));
}

function step() {
  game.frame++;
  game.phaseT++;
  const { p1, p2, fx } = game;
  if (fx.hitstop > 0) { fx.hitstop--; return; }
  if (game.phase === 'intro') {
    if (game.phaseT > 110) { game.phase = 'fight'; game.phaseT = 0; }
    return;
  }
  if (game.phase === 'fight') {
    const c1 = readControls(1);
    const c2 = game.cpu ? aiControls(p2, p1, game.frame) : readControls(2);
    applyControls(p1, p2, c1);
    applyControls(p2, p1, c2);
    stepCombat(p1, p2, fx);
    game.timer -= 1 / 60;
    if (p1.state === 'ko' || p2.state === 'ko' || game.timer <= 0) {
      const winner = p1.state === 'ko' ? p2 : p2.state === 'ko' ? p1 : (p1.hp >= p2.hp ? p1 : p2);
      const loser = winner === p1 ? p2 : p1;
      if (game.timer <= 0 && loser.state !== 'ko') loser.state = 'hit';
      winner.wins++;
      game.phase = winner.wins >= 2 ? 'matchEnd' : 'roundEnd';
      game.phaseT = 0;
      game.winner = winner;
    }
  } else if (game.phase === 'roundEnd') {
    stepCombat(p1, p2, fx);
    if (game.phaseT > 170) { game.round++; resetRound(); }
  } else if (game.phase === 'matchEnd') {
    stepCombat(p1, p2, fx);
  }
  // expand + age sparks
  for (const s of fx.sparks) {
    const parts = [];
    for (let i = 0; i < s.n; i++) {
      const a = (i / s.n) * Math.PI * 2 + game.frame * 0.37;
      parts.push({ vx: Math.cos(a) * (0.6 + (i % 4) * 0.3), vy: Math.sin(a) * (0.6 + (i % 3) * 0.3), life: 6 });
    }
    game.sparks.push({ ...s, parts, life: 6 });
  }
  fx.sparks = [];
  for (const s of game.sparks) { s.life--; for (const p of s.parts) p.life--; }
  game.sparks = game.sparks.filter((s) => s.life > 0);
  if (fx.shake > 0) fx.shake *= 0.85;
}

function render(t) {
  ctx.save();
  if (game.fx.shake > 0.4) {
    ctx.translate((Math.random() - 0.5) * game.fx.shake, (Math.random() - 0.5) * game.fx.shake);
  }
  drawStage(ctx, W, H, t);
  drawFighter(ctx, game.p2, t);
  drawFighter(ctx, game.p1, t);
  drawSparks(ctx, game.sparks);
  ctx.restore();
  drawHud(ctx, W, game.p1, game.p2, game.round, game.timer, game.cpu);
  if (game.phase === 'intro') {
    if (game.phaseT < 62) drawBannerText(ctx, W, H, `ROUND ${game.round}`, 'First to win 2 rounds takes the forge');
    else drawBannerText(ctx, W, H, 'FIGHT!', '');
  }
  if (game.phase === 'roundEnd') drawBannerText(ctx, W, H, 'K.O.!', `${game.winner.def.name} takes the round`);
  if (game.phase === 'matchEnd') drawBannerText(ctx, W, H, `${game.winner.def.name} WINS`, 'Press R for a rematch');
  if (game.shotBanner) drawBannerText(ctx, W, H, game.shotBanner[0], game.shotBanner[1]);
  drawControlsHint(ctx, W, H);
}

function loop(t) {
  if (!game.frozen) step();
  if (wasPressed('KeyC') && !game.frozen) game.cpu = !game.cpu;
  if (wasPressed('KeyR') && game.phase === 'matchEnd') {
    game.p1.wins = 0; game.p2.wins = 0; game.round = 1; resetRound();
  }
  render(t);
  endFrame();
  requestAnimationFrame(loop);
}

// ---- screenshot poses (also handy for the kit's shots.json) ----
function pose(name) {
  const { p1, p2 } = game;
  game.frozen = true; game.phase = 'fight'; game.shotBanner = null;
  if (name === 'cover') {
    p1.x = 400; p2.x = 880; game.shotBanner = ['BRAM vs VESK', 'Two fighters. One forge. One keyboard.'];
  } else if (name === 'fight') {
    p1.x = 520; p2.x = 640; p1.hp = 96; p2.hp = 58;
    p1.facing = 1; p2.facing = -1;
    startMove(p1, 'heavy'); p1.stateT = p1.move.startup + 2; p1.hasHit = true;
    p2.state = 'hit'; p2.stateT = 2; p2.flash = 5;
    game.sparks.push({
      x: 618, y: 600 - p2.def.height * 0.62, color: '#ffb347', block: false,
      parts: Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        return { vx: Math.cos(a) * (0.7 + (i % 4) * 0.3), vy: Math.sin(a) * 0.8, life: 6 };
      }),
      life: 6,
    });
  } else if (name === 'ko') {
    p1.x = 480; p2.x = 700; p2.hp = 0; p2.state = 'ko'; p1.wins = 2; p2.wins = 0;
    game.phase = 'matchEnd'; game.winner = p1;
  }
}
window.DUEL = { game, pose };
window.__duelSfx = () => sfx.ensure();

initInput();
const shot = new URLSearchParams(location.search).get('shot');
if (shot) pose(shot === 'start' ? 'cover' : shot === 'play' ? 'fight' : shot === 'end' ? 'ko' : shot);
requestAnimationFrame(loop);

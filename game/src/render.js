// Canvas rendering: forge-arena stage, two distinct fighter silhouettes
// with pose-driven weapons, health bars, timer, round pips, banners,
// hit sparks and block shields.

import { GROUND_Y } from './combat.js';

export function drawStage(ctx, W, H, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2b1d16'); g.addColorStop(0.55, '#4a2c1c'); g.addColorStop(1, '#1c130e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // back wall planks + banners
  ctx.fillStyle = '#3a2417';
  for (let x = 0; x < W; x += 90) ctx.fillRect(x, 60, 4, GROUND_Y - 60);
  banner(ctx, 250, 84, '#b8452c', 'B');
  banner(ctx, W - 250, 84, '#274b8f', 'V');
  // forge glow
  const fg = ctx.createRadialGradient(W / 2, GROUND_Y - 40, 30, W / 2, GROUND_Y - 40, 420);
  fg.addColorStop(0, 'rgba(255,150,50,0.20)'); fg.addColorStop(1, 'rgba(255,150,50,0)');
  ctx.fillStyle = fg; ctx.fillRect(0, 120, W, GROUND_Y);
  // anvil silhouette centre-back
  ctx.fillStyle = '#191008';
  ctx.fillRect(W / 2 - 46, GROUND_Y - 54, 92, 16);
  ctx.fillRect(W / 2 - 16, GROUND_Y - 38, 32, 22);
  ctx.fillRect(W / 2 - 34, GROUND_Y - 16, 68, 16);
  // floor
  ctx.fillStyle = '#241811'; ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.fillStyle = '#5a3d24';
  for (let x = 20; x < W; x += 120) ctx.fillRect(x, GROUND_Y + 26, 70, 5);
  ctx.fillStyle = 'rgba(255,170,80,0.25)'; ctx.fillRect(0, GROUND_Y, W, 3);
  // drifting embers
  ctx.fillStyle = 'rgba(255,180,90,0.7)';
  for (let i = 0; i < 14; i++) {
    const ex = (i * 173 + t * (0.3 + (i % 5) * 0.07)) % W;
    const ey = GROUND_Y - 30 - ((i * 97 + t * 0.5) % 380);
    ctx.fillRect(ex, ey, 3, 3);
  }
}

function banner(ctx, x, y, color, letter) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - 34, y); ctx.lineTo(x + 34, y); ctx.lineTo(x + 34, y + 120);
  ctx.lineTo(x, y + 96); ctx.lineTo(x - 34, y + 120); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 40px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(letter, x, y + 62);
}

function attackPose(f) {
  // returns weapon extension 0..1 across startup/active/recovery
  if (f.state !== 'attack' || !f.move) return 0;
  const { startup, active, recovery } = f.move;
  const t = f.stateT;
  if (t <= startup) return (t / startup) * 0.45;         // wind-up pulls back a little
  if (t <= startup + active) return 1;                    // full extension
  const k = (t - startup - active) / recovery;
  return Math.max(0, 1 - k);                              // retract
}

export function drawFighter(ctx, f, t) {
  const d = f.def;
  const x = f.x, baseY = GROUND_Y + f.y;
  const dir = f.facing;
  const ko = f.state === 'ko';
  ctx.save();
  ctx.translate(x, baseY);
  if (ko) { ctx.rotate(dir * 0.42); ctx.translate(0, -26); }
  ctx.scale(dir, 1);
  const bob = f.state === 'idle' ? Math.sin(t / 280 + x) * 2.5 : 0;
  const flash = f.flash > 0;
  const body = flash ? '#ffffff' : d.body;
  const h = d.height, w = d.width;
  const hipY = -h * 0.48 + bob, shoulderY = -h * 0.86 + bob;
  // legs
  ctx.strokeStyle = d.trim; ctx.lineWidth = d.id === 'bram' ? 15 : 10; ctx.lineCap = 'round';
  const stride = f.state === 'idle' ? 0 : 8;
  ctx.beginPath();
  ctx.moveTo(-w * 0.16, hipY); ctx.lineTo(-w * 0.2 - stride, 0);
  ctx.moveTo(w * 0.16, hipY); ctx.lineTo(w * 0.2 + stride, 0);
  ctx.stroke();
  // torso
  ctx.fillStyle = body;
  roundRect(ctx, -w / 2, shoulderY, w, hipY - shoulderY + 14, 12); ctx.fill();
  if (d.id === 'bram') {
    // apron + belt
    ctx.fillStyle = flash ? '#fff' : '#5a4632';
    roundRect(ctx, -w * 0.34, shoulderY + 26, w * 0.68, hipY - shoulderY - 8, 8); ctx.fill();
    ctx.fillStyle = '#ffb347'; ctx.fillRect(-w / 2, hipY - 8, w, 7);
  } else {
    // sash + cape
    ctx.fillStyle = flash ? '#fff' : '#7fd4ff';
    ctx.save(); ctx.rotate(0.5); ctx.fillRect(-6, shoulderY + 12, 12, hipY - shoulderY); ctx.restore();
    ctx.fillStyle = 'rgba(20,30,60,0.85)';
    ctx.beginPath(); ctx.moveTo(-w / 2, shoulderY + 4); ctx.lineTo(-w / 2 - 20, hipY + 26); ctx.lineTo(-w / 2 + 12, hipY + 20); ctx.closePath(); ctx.fill();
  }
  // head
  ctx.fillStyle = flash ? '#fff' : d.skin;
  ctx.beginPath(); ctx.arc(0, shoulderY - 16, d.id === 'bram' ? 17 : 14, 0, Math.PI * 2); ctx.fill();
  if (d.id === 'bram') { // beard + headband
    ctx.fillStyle = flash ? '#fff' : '#6e4526';
    ctx.beginPath(); ctx.arc(2, shoulderY - 8, 13, 0.15 * Math.PI, 0.95 * Math.PI); ctx.fill();
    ctx.fillStyle = '#b8452c'; ctx.fillRect(-17, shoulderY - 30, 34, 6);
  } else { // swept hair
    ctx.fillStyle = flash ? '#fff' : '#20242c';
    ctx.beginPath(); ctx.arc(-2, shoulderY - 22, 13, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(-15, shoulderY - 24, 26, 6);
  }
  drawWeapon(ctx, f, shoulderY, flash);
  ctx.restore();
  // block shield (drawn unmirrored, in front)
  if (f.block || f.state === 'blocked') {
    ctx.save();
    ctx.translate(x + f.facing * (f.def.width / 2 + 14), GROUND_Y + f.y - f.def.height * 0.55);
    ctx.strokeStyle = 'rgba(140,210,255,0.95)'; ctx.lineWidth = 5;
    ctx.fillStyle = 'rgba(120,190,255,0.18)';
    ctx.beginPath(); ctx.arc(0, 0, 52, -1.15, 1.15, f.facing < 0);
    ctx.lineTo(0, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}

function drawWeapon(ctx, f, shoulderY, flash) {
  const d = f.def;
  const ext = attackPose(f);
  const kind = f.moveKind;
  ctx.strokeStyle = flash ? '#fff' : d.trim;
  ctx.lineCap = 'round';
  if (d.id === 'bram') {
    // hammer arm: winds overhead, slams down-forward
    const wind = f.state === 'attack' && f.stateT <= (f.move?.startup ?? 0);
    const ang = f.state === 'attack'
      ? (kind === 'light' ? -0.5 + ext * 1.5 : wind ? -2.4 : -2.4 + ext * 2.6)
      : -0.4;
    const ax = 10, ay = shoulderY + 16;
    const hx = ax + Math.cos(ang) * 34, hy = ay + Math.sin(ang) * 34;
    ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(0, ay); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.strokeStyle = '#7a5b36'; ctx.lineWidth = 7;
    const wx = hx + Math.cos(ang) * 30, wy = hy + Math.sin(ang) * 30;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(wx, wy); ctx.stroke();
    ctx.fillStyle = flash ? '#fff' : d.weapon;
    ctx.save(); ctx.translate(wx, wy); ctx.rotate(ang);
    ctx.fillRect(-6, -13, 24, 26); ctx.restore();
  } else {
    // rapier: thrusts straight out with extension
    const reach = 26 + ext * 74;
    const ay = shoulderY + 20 + (kind === 'heavy' ? 4 : 0);
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(0, ay); ctx.lineTo(20, ay + 2); ctx.stroke();
    ctx.strokeStyle = flash ? '#fff' : d.weapon; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(18, ay + 2); ctx.lineTo(18 + reach, ay + 2); ctx.stroke();
    ctx.fillStyle = '#d8b25a';
    ctx.beginPath(); ctx.arc(20, ay + 2, 6, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawSparks(ctx, sparks) {
  for (const s of sparks) {
    ctx.strokeStyle = s.color; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (const p of s.parts) {
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x + p.vx * p.life * 6, s.y + p.vy * p.life * 6);
      ctx.stroke();
    }
    if (s.block) {
      ctx.strokeStyle = 'rgba(160,220,255,0.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(s.x, s.y, 20 + (6 - s.life) * 5, 0, Math.PI * 2); ctx.stroke();
    }
  }
}

export function drawHud(ctx, W, p1, p2, round, timer, cpuOn) {
  // health bars
  bar(ctx, 46, 30, 520, p1, true);
  bar(ctx, W - 46 - 520, 30, 520, p2, false);
  // round pips
  pips(ctx, 46 + 6, 104, p1.wins); pips(ctx, W - 46 - 6, 104, p2.wins, true);
  // timer
  ctx.fillStyle = '#17100b';
  roundRect(ctx, W / 2 - 42, 22, 84, 58, 10); ctx.fill();
  ctx.strokeStyle = '#c9a25e'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = timer <= 10 ? '#ff6b57' : '#f5e7c8';
  ctx.font = 'bold 38px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(timer))), W / 2, 64);
  // names
  ctx.fillStyle = '#f5e7c8'; ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.fillText(`${p1.def.name} · ${p1.def.title}`, 46, 100);
  ctx.textAlign = 'right'; ctx.fillText(`${p2.def.name} · ${p2.def.title}`, W - 46, 100);
  ctx.font = '13px system-ui, sans-serif'; ctx.fillStyle = 'rgba(245,231,200,0.75)';
  ctx.textAlign = 'center';
  ctx.fillText(`ROUND ${round} — first to 2${cpuOn ? ' — CPU plays VESK (C toggles)' : ''}`, W / 2, 100);
}

function bar(ctx, x, y, w, f, leftSide) {
  ctx.fillStyle = '#17100b'; roundRect(ctx, x - 3, y - 3, w + 6, 26, 6); ctx.fill();
  const frac = Math.max(0, f.hp / f.def.hp);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, '#ffd34d'); grad.addColorStop(1, '#ff8a3c');
  ctx.fillStyle = '#571f16'; ctx.fillRect(x, y, w, 20);
  ctx.fillStyle = grad;
  if (leftSide) ctx.fillRect(x, y, w * frac, 20);
  else ctx.fillRect(x + w * (1 - frac), y, w * frac, 20);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = leftSide ? 'left' : 'right';
  ctx.fillText(`${Math.ceil(f.hp)} HP`, leftSide ? x + 6 : x + w - 6, y + 15);
}

function pips(ctx, x, y, wins, rightSide = false) {
  for (let i = 0; i < 2; i++) {
    const cx = rightSide ? x - i * 22 : x + i * 22;
    ctx.beginPath(); ctx.arc(cx + 7, y + 16, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < wins ? '#ffd34d' : 'rgba(255,255,255,0.22)';
    ctx.fill();
  }
}

export function drawBannerText(ctx, W, H, big, small, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10,6,4,0.45)'; ctx.fillRect(0, H * 0.3, W, 150);
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 12;
  ctx.fillText(big, W / 2, H * 0.3 + 88);
  ctx.shadowBlur = 0;
  if (small) {
    ctx.fillStyle = '#f5e7c8'; ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(small, W / 2, H * 0.3 + 128);
  }
  ctx.restore();
}

export function drawControlsHint(ctx, W, H) {
  ctx.fillStyle = 'rgba(10,6,4,0.55)'; ctx.fillRect(0, H - 64, W, 64);
  ctx.fillStyle = '#f5e7c8'; ctx.font = '15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('BRAM: A/D move · W jump · S block · F light · G heavy · H special', W / 2, H - 38);
  ctx.fillText('VESK: ←/→ move · ↑ jump · ↓ block · , light · . heavy · / special — C: CPU on/off · R: rematch', W / 2, H - 16);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

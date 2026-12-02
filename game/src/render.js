// All canvas drawing for Tideline GP: track layer, cars, HUD, screens.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, TRACK_HALF, RACE_LAPS, PLAYER_CARS, COLORS } from './config.js';
import { formatTime, playerCar } from './world.js';
import { pointAt } from './track.js';

let trackCanvas = null, trackKey = '';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function buildTrackLayer(world) {
  const key = `t${world.seed}`;
  if (trackCanvas && trackKey === key) return trackCanvas;
  const c = document.createElement('canvas'); c.width = WORLD_W; c.height = WORLD_H;
  const g = c.getContext('2d');
  const tr = world.track, s = tr.samples, n = tr.count;
  // Sea along the east / top edge, sand fringe, then grass.
  g.fillStyle = COLORS.grass; g.fillRect(0, 0, WORLD_W, WORLD_H);
  g.fillStyle = COLORS.grassDark;
  for (let i = 0; i < 260; i++) { const x = ((i * 733) % WORLD_W), y = ((i * 389) % WORLD_H); g.fillRect(x, y, 26, 10); }
  g.fillStyle = COLORS.seaDeep; g.fillRect(1980, 0, WORLD_W - 1980, WORLD_H);
  g.fillStyle = COLORS.sea; g.fillRect(2020, 0, WORLD_W - 2020, WORLD_H);
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3;
  for (let y = 60; y < WORLD_H; y += 90) { g.beginPath(); g.moveTo(2060, y); g.lineTo(2160, y + 18); g.lineTo(2260, y); g.stroke(); }
  g.fillStyle = COLORS.sand; g.fillRect(1935, 0, 95, WORLD_H);
  // Sand patches near the coast corners.
  g.beginPath(); g.ellipse(1980, 1250, 90, 190, 0.2, 0, Math.PI * 2); g.fill();
  const tracePath = (width, style) => {
    g.strokeStyle = style; g.lineWidth = width; g.lineJoin = 'round'; g.lineCap = 'round';
    g.beginPath(); g.moveTo(s[0].x, s[0].y);
    for (let i = 1; i <= n; i++) g.lineTo(s[i % n].x, s[i % n].y);
    g.stroke();
  };
  tracePath(TRACK_HALF * 2 + 26, COLORS.sand);
  tracePath(TRACK_HALF * 2 + 10, COLORS.asphaltEdge);
  tracePath(TRACK_HALF * 2, COLORS.asphalt);
  // Kerbs on corners: alternating red/white segments where curvature is high.
  for (let i = 0; i < n; i += 4) {
    const sm = s[i]; if (sm.curvature < 0.028) continue;
    const seg = Math.floor(i / 4) % 2 === 0;
    for (const side of [-1, 1]) {
      const nx = -Math.sin(sm.angle) * side, ny = Math.cos(sm.angle) * side;
      const x1 = sm.x + nx * (TRACK_HALF + 2), y1 = sm.y + ny * (TRACK_HALF + 2);
      const x2 = sm.x + nx * (TRACK_HALF + 13), y2 = sm.y + ny * (TRACK_HALF + 13);
      g.strokeStyle = seg ? COLORS.kerbRed : COLORS.kerbWhite; g.lineWidth = 5;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    }
  }
  // Centre dashes.
  g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 4; g.setLineDash([26, 34]);
  g.beginPath(); g.moveTo(s[0].x, s[0].y);
  for (let i = 1; i <= n; i++) g.lineTo(s[i % n].x, s[i % n].y);
  g.stroke(); g.setLineDash([]);
  // Start/finish checkers across the road at dist 0.
  const st = pointAt(tr, 0);
  g.save(); g.translate(st.x, st.y); g.rotate(st.angle);
  const sq = TRACK_HALF * 2 / 8;
  for (let r = 0; r < 3; r++) for (let col = 0; col < 8; col++) {
    g.fillStyle = (r + col) % 2 === 0 ? '#111111' : '#ffffff';
    g.fillRect(20 + r * 10, -TRACK_HALF + col * sq, 10, sq);
  }
  g.restore();
  // Gantry over the start line.
  g.save(); g.translate(st.x, st.y); g.rotate(st.angle);
  g.fillStyle = '#22262d'; g.fillRect(-6, -TRACK_HALF - 36, 12, 22); g.fillRect(-6, TRACK_HALF + 14, 12, 22);
  g.fillStyle = '#073b4c'; g.fillRect(-13, -TRACK_HALF - 40, 26, TRACK_HALF * 2 + 80);
  g.fillStyle = '#ffd166'; g.font = 'bold 16px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.save(); g.rotate(Math.PI / 2); g.fillText('T I D E L I N E   G P', 0, 5); g.restore();
  g.restore();
  // Decor: palms and rocks.
  for (const d of tr.decor) {
    g.save(); g.translate(d.x, d.y); g.scale(d.flip * d.scale, d.scale);
    if (d.kind === 'palm') {
      g.strokeStyle = '#7f5539'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 10); g.quadraticCurveTo(4, -8, 9, -20); g.stroke();
      g.strokeStyle = '#2a9d8f'; g.lineWidth = 5;
      for (const a of [-0.5, 0.1, 0.7, 1.3, 1.9]) { g.beginPath(); g.moveTo(9, -20); g.quadraticCurveTo(9 + Math.cos(a) * 16, -20 + Math.sin(a) * 10 - 6, 9 + Math.cos(a) * 28, -20 + Math.sin(a) * 16); g.stroke(); }
    } else { g.fillStyle = '#8d99ae'; g.beginPath(); g.ellipse(0, 0, 15, 10, 0.4, 0, Math.PI * 2); g.fill(); }
    g.restore();
  }
  // Grandstand near the start straight.
  const gs = pointAt(tr, tr.totalLength - 190);
  g.save(); g.translate(gs.x - Math.sin(gs.angle) * -0 + 0, gs.y); g.translate(-Math.sin(gs.angle) * (TRACK_HALF + 78) * 0 + Math.cos(gs.angle) * 0, 0);
  g.restore();
  const gx = gs.x + (-Math.sin(gs.angle)) * (TRACK_HALF + 82), gy = gs.y + (Math.cos(gs.angle)) * (TRACK_HALF + 82);
  g.save(); g.translate(gx, gy); g.rotate(gs.angle);
  g.fillStyle = '#495057'; roundRect(g, -95, -30, 190, 60, 8); g.fill();
  const crowd = ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#f8f9fa'];
  for (let r = 0; r < 4; r++) for (let i = 0; i < 22; i++) { g.fillStyle = crowd[(r * 7 + i * 3) % crowd.length]; g.beginPath(); g.arc(-82 + i * 7.6, -20 + r * 13, 3.1, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#ffffff'; g.font = 'bold 12px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('MAIN STAND', 0, 46);
  g.restore();
  trackCanvas = c; trackKey = key;
  return c;
}

function drawCar(ctx, car, isFocus) {
  ctx.save(); ctx.translate(car.x, car.y); ctx.rotate(car.angle);
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; roundRect(ctx, -15, -9, 32, 20, 7); ctx.fill();
  ctx.fillStyle = car.color;
  if (car.shape === 'round') { roundRect(ctx, -17, -10, 34, 20, 10); ctx.fill(); }
  else if (car.shape === 'spoiler') {
    roundRect(ctx, -17, -10, 34, 20, 6); ctx.fill();
    ctx.fillStyle = car.accent; ctx.fillRect(-19, -12, 5, 24);
  } else { ctx.beginPath(); ctx.moveTo(19, 0); ctx.lineTo(6, -10); ctx.lineTo(-17, -10); ctx.lineTo(-17, 10); ctx.lineTo(6, 10); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = car.accent; ctx.fillRect(-4, -10, 7, 20);
  ctx.fillStyle = '#bde0fe'; roundRect(ctx, 3, -6, 8, 12, 3); ctx.fill();
  ctx.fillStyle = '#14161a'; ctx.fillRect(-13, -13, 9, 5); ctx.fillRect(-13, 8, 9, 5); ctx.fillRect(8, -13, 9, 5); ctx.fillRect(8, 8, 9, 5);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 10px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(car.isPlayer ? 'P' : car.name[0], -8, 0.5);
  if (isFocus) { ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(-8, -19); ctx.lineTo(8, -19); ctx.closePath(); ctx.stroke(); }
  ctx.restore();
}

function drawMinimap(ctx, world, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(7,25,40,0.82)'; roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5; roundRect(ctx, x, y, w, h, 10); ctx.stroke();
  const s = world.track.samples, n = world.track.count;
  const sx = (wx) => x + 12 + (wx / WORLD_W) * (w - 24);
  const sy = (wy) => y + 10 + (wy / WORLD_H) * (h - 20);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5; ctx.beginPath();
  ctx.moveTo(sx(s[0].x), sy(s[0].y));
  for (let i = 4; i <= n; i += 4) ctx.lineTo(sx(s[i % n].x), sy(s[i % n].y));
  ctx.closePath(); ctx.stroke();
  for (const car of world.cars) {
    ctx.fillStyle = car.color; ctx.beginPath(); ctx.arc(sx(car.x), sy(car.y), car.isPlayer ? 5 : 3.6, 0, Math.PI * 2); ctx.fill();
    if (car.isPlayer) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ctx.stroke(); }
  }
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 10px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillText('TIDECOIL CIRCUIT', x + 12, y + h - 8);
  ctx.restore();
}

function drawHUD(ctx, world) {
  const p = playerCar(world);
  ctx.fillStyle = 'rgba(7,25,40,0.88)'; ctx.fillRect(0, 0, VIEW_W, 54);
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 19px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('TIDELINE GP', 16, 28);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 21px system-ui, sans-serif';
  const lapShown = Math.min(p.lap, RACE_LAPS);
  ctx.fillText(`POS ${p.place || 8}/8`, 220, 28);
  ctx.fillText(`LAP ${lapShown}/${RACE_LAPS}`, 380, 28);
  const kmh = Math.round(Math.abs(p.speedMag || 0) * 0.92);
  ctx.fillText(`${kmh} km/h`, 545, 28);
  ctx.font = 'bold 16px system-ui, sans-serif'; ctx.fillStyle = '#bde0fe';
  ctx.fillText(`TIME ${formatTime(world.raceTime)}`, 730, 28);
  ctx.fillText(`LAST ${formatTime(p.lastLap)}  BEST ${formatTime(p.bestLap)}`, 940, 28);
  if (p.offTrack) { ctx.fillStyle = '#ffb703'; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.fillText('OFF TRACK', 220, 70); }
  if (p.drifting) { ctx.fillStyle = '#ffd166'; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.fillText('DRIFT!', 320, 70); }
}

export function cameraFor(world) {
  const p = playerCar(world);
  const look = 0.32;
  return { x: p.x + (p.vx || 0) * look, y: p.y + (p.vy || 0) * look };
}

export function drawRace(ctx, world) {
  const layer = buildTrackLayer(world);
  const cam = cameraFor(world);
  const cx = Math.min(Math.max(cam.x, VIEW_W / 2 - 60), WORLD_W - VIEW_W / 2 + 60);
  const cy = Math.min(Math.max(cam.y, VIEW_H / 2 - 40), WORLD_H - VIEW_H / 2 + 40);
  ctx.fillStyle = COLORS.sea; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save(); ctx.translate(VIEW_W / 2 - cx, VIEW_H / 2 - cy);
  ctx.drawImage(layer, 0, 0);
  // Skid marks.
  for (const m of world.skidMarks) { ctx.fillStyle = `rgba(20,20,20,${Math.min(0.55, m.life / 900 * 0.55)})`; ctx.fillRect(m.x - 3, m.y - 3, 6, 6); }
  // Speed streaks when the player is fast.
  const p = playerCar(world);
  const sorted = [...world.cars].sort((a, b) => a.y - b.y);
  for (const car of sorted) drawCar(ctx, car, car.isPlayer);
  for (const pt of world.particles) {
    if (pt.kind === 'smoke') { ctx.fillStyle = `rgba(230,230,230,${(pt.life / pt.max) * 0.5})`; ctx.beginPath(); ctx.arc(pt.x, pt.y, 6 + (pt.max - pt.life) * 0.5, 0, Math.PI * 2); ctx.fill(); }
    else { ctx.fillStyle = '#ffd166'; ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4); }
  }
  ctx.restore();
  if ((p.speedMag || 0) > 215) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      const y = 90 + ((i * 67 + world.stepCount * 7) % 560);
      const x = (i * 173) % VIEW_W;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 42, y); ctx.stroke();
    }
  }
  drawHUD(ctx, world);
  drawMinimap(ctx, world, VIEW_W - 252, VIEW_H - 178, 236, 162);
  if (world.phase === 'countdown') drawCountdown(ctx, world);
}

export function drawCountdown(ctx, world) {
  const lit = Math.min(3, Math.floor(world.phaseSteps / 70) + (world.phaseSteps > 0 ? 0 : 0));
  const stage = world.phaseSteps < 6 ? 0 : Math.min(3, Math.floor((world.phaseSteps - 1) / 70) + 1);
  ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#14161a'; roundRect(ctx, VIEW_W / 2 - 130, 84, 260, 92, 14); ctx.fill();
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < stage ? '#e63946' : '#3a3f46';
    ctx.beginPath(); ctx.arc(VIEW_W / 2 - 70 + i * 70, 130, 27, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
  }
  void lit;
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 26px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('GET READY', VIEW_W / 2, 215);
}

export function drawTitle(ctx, world, selected) {
  const layer = buildTrackLayer(world);
  ctx.drawImage(layer, 0, 0, WORLD_W, WORLD_H, 0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(4,20,32,0.62)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('TIDELINE GP', VIEW_W / 2, 118);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText('Tidecoil Circuit - 3 laps - 8 cars - coastal pretzel loop', VIEW_W / 2, 158);
  drawMinimap(ctx, world, VIEW_W / 2 - 150, 178, 300, 196);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('CHOOSE YOUR CAR  (arrow keys, then Enter)', VIEW_W / 2, 424);
  PLAYER_CARS.forEach((car, i) => {
    const x = VIEW_W / 2 - 330 + i * 240, y = 448;
    ctx.fillStyle = i === selected ? 'rgba(255,209,102,0.95)' : 'rgba(255,255,255,0.88)';
    roundRect(ctx, x, y, 210, 128, 12); ctx.fill();
    ctx.fillStyle = car.color; roundRect(ctx, x + 55, y + 16, 100, 42, 10); ctx.fill();
    ctx.fillStyle = '#073b4c'; ctx.font = 'bold 17px system-ui, sans-serif'; ctx.fillText(car.name, x + 105, y + 80);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`Top ${Math.round(car.topSpeed * 0.92)} km/h - Grip ${car.grip.toFixed(1)}`, x + 105, y + 102);
    ctx.fillText(car.desc, x + 105, y + 120);
  });
  ctx.fillStyle = '#bde0fe'; ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Drive: arrows / WASD - Drift: Space or Shift - Brake for corners, grass slows you down', VIEW_W / 2, 622);
  ctx.fillText('Enter: start race - R: restart - M: mute', VIEW_W / 2, 650);
}

export function drawResults(ctx, world) {
  drawRaceBase(ctx, world);
  ctx.fillStyle = 'rgba(4,20,32,0.78)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 44px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('RACE RESULTS', VIEW_W / 2, 92);
  const rows = [...world.cars].sort((a, b) => a.place - b.place);
  ctx.fillStyle = 'rgba(255,255,255,0.94)'; roundRect(ctx, VIEW_W / 2 - 360, 118, 720, 420, 14); ctx.fill();
  ctx.fillStyle = '#073b4c'; ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('PLACE', VIEW_W / 2 - 330, 152); ctx.fillText('DRIVER', VIEW_W / 2 - 250, 152);
  ctx.fillText('TOTAL TIME', VIEW_W / 2 + 30, 152); ctx.fillText('BEST LAP', VIEW_W / 2 + 200, 152);
  rows.forEach((car, i) => {
    const y = 190 + i * 42;
    if (car.isPlayer) { ctx.fillStyle = 'rgba(255,209,102,0.55)'; roundRect(ctx, VIEW_W / 2 - 345, y - 24, 690, 36, 8); ctx.fill(); }
    ctx.fillStyle = car.color; ctx.beginPath(); ctx.arc(VIEW_W / 2 - 300, y - 11, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14161a'; ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(`${i + 1}`, VIEW_W / 2 - 330, y);
    ctx.fillText(car.isPlayer ? `YOU (${PLAYER_CARS[world.playerCarIdx].name})` : car.name, VIEW_W / 2 - 250, y);
    ctx.fillText(formatTime(car.totalTime || car.finishTime), VIEW_W / 2 + 30, y);
    ctx.fillText(formatTime(car.bestLap), VIEW_W / 2 + 200, y);
  });
  const p = playerCar(world);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 22px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`You finished P${p.place} - press R to race again`, VIEW_W / 2, 596);
}
function drawRaceBase(ctx, world) {
  const layer = buildTrackLayer(world);
  const cam = cameraFor(world);
  const cx = Math.min(Math.max(cam.x, VIEW_W / 2), WORLD_W - VIEW_W / 2);
  const cy = Math.min(Math.max(cam.y, VIEW_H / 2), WORLD_H - VIEW_H / 2);
  ctx.save(); ctx.translate(VIEW_W / 2 - cx, VIEW_H / 2 - cy); ctx.drawImage(layer, 0, 0);
  for (const car of world.cars) drawCar(ctx, car, car.isPlayer);
  ctx.restore();
  drawHUD(ctx, world);
  drawMinimap(ctx, world, VIEW_W - 252, VIEW_H - 178, 236, 162);
}

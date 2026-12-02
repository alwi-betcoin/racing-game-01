// Tideline GP simulation: arcade physics, AI, laps, positions, phases.
// Pure logic - no DOM, no timers, fully deterministic for a given seed.
import { PLAYER_CARS, AI_ROSTER, AI_BASE, PHYS, RACE_LAPS, COUNTDOWN_STEPS } from './config.js';
import { buildTrack, pointAt, nearestNear } from './track.js';
import { mulberry32, clamp } from './random.js';

export function createWorld(seed = 1, playerCarIdx = 0) {
  const track = buildTrack(seed);
  const rng = mulberry32(seed * 104729 + 7);
  const spec = PLAYER_CARS[playerCarIdx];
  const cars = [];
  // Grid: two columns behind the start line (dist 0), player in slot 3.
  const gridOrder = [];
  const aiCars = AI_ROSTER.map((r, i) => ({
    name: r.name, color: r.color, accent: r.accent, shape: r.shape,
    topSpeed: AI_BASE.topSpeed * r.skill, accel: AI_BASE.accel * (0.92 + rng() * 0.14),
    grip: AI_BASE.grip, skill: r.skill, offset: r.offset, isPlayer: false,
  }));
  const player = { name: 'YOU', color: spec.color, accent: spec.accent, shape: spec.shape, topSpeed: spec.topSpeed, accel: spec.accel, grip: spec.grip, skill: 1, offset: 0, isPlayer: true };
  gridOrder.push(aiCars[0], aiCars[1], player, ...aiCars.slice(2));
  gridOrder.forEach((c, slot) => {
    const row = Math.floor(slot / 2), col = slot % 2;
    const back = 46 + row * 44;
    const startPt = pointAt(track, track.totalLength - back);
    const nx = -Math.sin(startPt.angle), ny = Math.cos(startPt.angle);
    const lat = col === 0 ? -26 : 26;
    cars.push({
      ...c, x: startPt.x + nx * lat, y: startPt.y + ny * lat, angle: startPt.angle,
      vx: 0, vy: 0, speed: 0, steerVis: 0, drifting: false, scraping: false, offTrack: false,
      hint: startPt.index, hintDist: track.totalLength - back, progress: -back, lap: 1, lapStart: 0, lastLap: 0, bestLap: 0,
      totalTime: 0, finished: false, finishTime: 0, place: 0, smoke: 0, seedJitter: rng(),
    });
  });
  const world = {
    track, cars, seed, playerCarIdx, phase: 'countdown', phaseSteps: 0,
    countdownTotal: COUNTDOWN_STEPS, stepCount: 0, raceTime: 0,
    events: [], skidMarks: [], particles: [], winner: null,
  };
  computePlaces(world);
  return world;
}

function carInput(world, car) {
  // AI: aim at a point ahead on the centreline shifted by the driver's offset.
  const lookDist = 55 + car.speed * 0.55;
  const targetDist = car.hintDist + lookDist;
  const pt = pointAt(world.track, targetDist);
  const nx = -Math.sin(pt.angle), ny = Math.cos(pt.angle);
  // Racing line: cut corners by offsetting against curvature direction.
  const s = world.track.samples[pt.index];
  const lineOff = car.offset * 0.6;
  const tx = pt.x + nx * lineOff, ty = pt.y + ny * lineOff;
  const want = Math.atan2(ty - car.y, tx - car.x);
  let diff = want - car.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const steer = clamp(diff * 1.7, -1, 1);
  // Brake for sharp corners ahead.
  let maxCurve = 0;
  for (let k = 0; k < 14; k += 3) {
    const sm = world.track.samples[(pt.index + k) % world.track.count];
    if (sm.curvature > maxCurve) maxCurve = sm.curvature;
  }
  const cornerSpeed = maxCurve > 0.06 ? 138 : maxCurve > 0.045 ? 178 : maxCurve > 0.03 ? 228 : 999;
  // Rubber-banding: AI eases off when far ahead of the player, pushes when behind.
  const player = world.cars.find((c) => c.isPlayer);
  let band = 1;
  if (player) {
    const gap = car.progress - player.progress;
    if (gap > 420) band = 0.88; else if (gap > 200) band = 0.94;
    else if (gap < -420) band = 1.08; else if (gap < -200) band = 1.04;
  }
  const topTarget = Math.min(car.topSpeed * band, cornerSpeed);
  const throttle = car.speed < topTarget ? 1 : 0;
  const brake = car.speed > topTarget + 26 ? 1 : 0;
  const drift = Math.abs(diff) > 0.62 && car.speed > 205 && maxCurve > 0.045;
  return { throttle, brake, steer, drift };
}

export function autopilotInput(world, car) { return carInput(world, car); }

function stepCar(world, car, input, dt) {
  const near = nearestNear(world.track, car.x, car.y, car.hint);
  car.hint = near.index; car.hintDist = near.dist;
  car.offTrack = Math.abs(near.lateral) > world.track.halfWidth;
  const scraping = Math.abs(near.lateral) > world.track.halfWidth + 26;
  car.scraping = scraping && car.speed > 60;
  if (car.scraping && world.stepCount % 4 === 0) {
    world.particles.push({ x: car.x, y: car.y, vx: -car.vx * 0.2, vy: -car.vy * 0.2, life: 14, max: 14, kind: 'spark' });
  }
  const grip = car.grip * (car.offTrack ? 0.62 : 1);
  const steerInput = clamp(input.steer, -1, 1);
  car.steerVis = steerInput;
  car.drifting = !!input.drift && car.speed > 90 && !car.offTrack;
  const steerRate = (car.drifting ? PHYS.driftSteer : PHYS.steerRate) * (car.speed > 8 ? 1 : 0);
  const speedFactor = clamp(car.speed / 120, 0.25, 1);
  car.angle += steerInput * steerRate * speedFactor * dt * (car.speed >= 0 ? 1 : -1) * (grip / 4.4);
  // Velocity: blend toward heading (grip), drift keeps more momentum sideways.
  const fx = Math.cos(car.angle), fy = Math.sin(car.angle);
  const fwd = car.vx * fx + car.vy * fy;
  const latX = car.vx - fx * fwd, latY = car.vy - fy * fwd;
  const keep = car.drifting ? 0.965 : clamp(1 - grip * dt * 2.4, 0.8, 0.99);
  car.vx = fx * fwd + latX * keep; car.vy = fy * fwd + latY * keep;
  let spd = fwd;
  if (input.throttle) spd += car.accel * dt;
  if (input.brake) spd -= PHYS.brake * dt;
  const top = car.offTrack ? Math.min(car.topSpeed, PHYS.grassTop + 60) : car.topSpeed;
  const dragK = PHYS.drag + (car.offTrack ? PHYS.grassDrag * 0.12 : 0);
  spd -= spd * dragK * dt;
  if (!input.throttle && !input.brake) spd -= Math.sign(spd) * Math.min(Math.abs(spd), PHYS.rollDrag * 14 * dt);
  if (car.scraping) spd -= Math.sign(spd) * Math.min(Math.abs(spd), 190 * dt);
  spd = clamp(spd, -PHYS.reverseTop, top + 30);
  if (input.brake && spd < 4 && !input.throttle) spd = Math.max(spd - 60 * dt, -PHYS.reverseTop);
  const nf = car.vx * fx + car.vy * fy;
  car.vx += fx * (spd - nf); car.vy += fy * (spd - nf);
  car.x += car.vx * dt; car.y += car.vy * dt;
  car.speed = Math.hypot(car.vx, car.vy) * Math.sign(car.vx * fx + car.vy * fy || 1);
  car.speedMag = Math.hypot(car.vx, car.vy);
  if (car.drifting && world.stepCount % 2 === 0) {
    world.skidMarks.push({ x: car.x - fx * 10, y: car.y - fy * 10, life: 900 });
    if (world.skidMarks.length > 700) world.skidMarks.splice(0, world.skidMarks.length - 700);
    world.particles.push({ x: car.x - fx * 12, y: car.y - fy * 12, vx: -car.vx * 0.08, vy: -car.vy * 0.08, life: 26, max: 26, kind: 'smoke' });
  }
}

function updateProgress(world, car) {
  const L = world.track.totalLength;
  let prog = (car.lap - 1) * L + car.hintDist;
  // Cars begin just before dist 0, so early progress reads negative.
  if (car.hintDist > L - 320 && car.crossings === 0) prog = car.hintDist - L;
  car.progress = prog;
  if (car.prevDist !== undefined) {
    let delta = car.hintDist - car.prevDist;
    if (delta < -L / 2) delta += L;
    if (delta > L / 2) delta -= L;
    if (delta > 0) car.travelled = (car.travelled || 0) + delta;
    const crossed = car.prevDist > L - 200 && car.hintDist < 200;
    if (crossed && (car.travelled || 0) > L * 0.7) {
      car.travelled = 0;
      car.crossings = (car.crossings || 0) + 1;
      if (car.crossings === 1) {
        // First crossing only starts lap 1 timing (grid sits behind the line).
        car.lapStart = world.raceTime;
      } else {
        const lapTime = world.raceTime - car.lapStart;
        car.lastLap = lapTime;
        if (car.bestLap === 0 || lapTime < car.bestLap) car.bestLap = lapTime;
        car.lapStart = world.raceTime;
        car.lap += 1;
        if (car.isPlayer) world.events.push({ type: 'lap' });
        if (car.lap > RACE_LAPS && !car.finished) {
          car.finished = true; car.finishTime = world.raceTime; car.totalTime = world.raceTime;
          if (!world.winner) world.winner = car;
        }
      }
    }
  }
  car.prevDist = car.hintDist;
}

export function computePlaces(world) {
  const sorted = [...world.cars].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1; if (b.finished) return 1;
    return b.progress - a.progress;
  });
  sorted.forEach((c, i) => { c.place = i + 1; });
  return sorted;
}

export function stepWorld(world, playerInput, dt = 1 / 60) {
  world.events.length = 0;
  world.stepCount += 1;
  if (world.phase === 'countdown') {
    world.phaseSteps += 1;
    const prevLight = Math.ceil((world.countdownTotal - world.phaseSteps + 1) / 70);
    if (world.phaseSteps % 70 === 0 && world.phaseSteps < world.countdownTotal) world.events.push({ type: 'beep', final: false });
    if (world.phaseSteps >= world.countdownTotal) {
      world.phase = 'racing'; world.phaseSteps = 0;
      world.events.push({ type: 'beep', final: true });
      for (const c of world.cars) c.lapStart = 0;
    }
    void prevLight;
    return world;
  }
  if (world.phase === 'finished') return world;
  world.raceTime += dt;
  for (const car of world.cars) {
    const input = car.isPlayer ? (playerInput || { throttle: 0, brake: 0, steer: 0, drift: false }) : carInput(world, car);
    if (car.finished) { stepCar(world, car, { throttle: 0.4, brake: 0, steer: input.steer, drift: false }, dt); }
    else stepCar(world, car, input, dt);
  }
  // Soft car-car collision: push apart overlapping pairs.
  for (let i = 0; i < world.cars.length; i++) for (let j = i + 1; j < world.cars.length; j++) {
    const a = world.cars[i], b = world.cars[j];
    const dx = b.x - a.x, dy = b.y - a.y;
    const d2 = dx * dx + dy * dy, min = PHYS.carRadius * 2;
    if (d2 > 0.01 && d2 < min * min) {
      const d = Math.sqrt(d2), push = (min - d) / 2;
      const ux = dx / d, uy = dy / d;
      a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push;
      const rel = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
      if (rel < 0) { a.vx += ux * rel * 0.4; a.vy += uy * rel * 0.4; b.vx -= ux * rel * 0.4; b.vy -= uy * rel * 0.4; }
    }
  }
  for (const car of world.cars) updateProgress(world, car);
  computePlaces(world);
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i]; p.life -= 1; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.skidMarks.length - 1; i >= 0; i--) { world.skidMarks[i].life -= 1; if (world.skidMarks[i].life <= 0) world.skidMarks.splice(i, 1); }
  const player = world.cars.find((c) => c.isPlayer);
  if (player.finished && !world.resultsAt) {
    world.resultsAt = world.stepCount + 150;
  }
  if (world.resultsAt && world.stepCount >= world.resultsAt) {
    world.phase = 'finished';
    for (const c of world.cars) if (!c.finished) { c.finished = true; c.finishTime = c.totalTime || world.raceTime + (8 - c.place) * 2; c.totalTime = c.finishTime; }
    computePlaces(world);
    world.events.push({ type: 'finish' });
  }
  return world;
}

export function playerCar(world) { return world.cars.find((c) => c.isPlayer); }
export function formatTime(sec) {
  if (sec === undefined || sec === null || Number.isNaN(sec)) return '--:--.---';
  if (sec <= 0) return '0:00.000';
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60), ms = Math.floor((sec % 1) * 1000);
  return `${m}:${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

// Tidecoil Circuit: a coastal pretzel loop built from control points,
// expanded with Catmull-Rom sampling into a dense centreline.
import { mulberry32 } from './random.js';
import { TRACK_HALF } from './config.js';

// Pretzel shape: a big outer sweep that folds back through the middle,
// crossing near the centre so the outline reads instantly on a minimap.
// Ordered so the first point sits mid-way along the flat bottom straight:
// the start/finish line and grid live there, under the gantry.
const CONTROL = [
  [1180, 1500], [1560, 1620], [2050, 1520], [2280, 1180], [2100, 800],
  [1680, 760], [1500, 430], [1080, 330], [640, 420], [380, 760],
  [560, 1080], [980, 1120], [1420, 1010], [1780, 1120], [1960, 1330],
  [1620, 1420], [1150, 1280], [700, 1220], [430, 1240], [420, 1450],
  [760, 1560],
];

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

export function buildTrack(seed = 1) {
  const n = CONTROL.length;
  const samples = [];
  const perSeg = 26;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL[(i - 1 + n) % n], p1 = CONTROL[i];
    const p2 = CONTROL[(i + 1) % n], p3 = CONTROL[(i + 2) % n];
    for (let j = 0; j < perSeg; j++) {
      const t = j / perSeg;
      samples.push({ x: catmull(p0[0], p1[0], p2[0], p3[0], t), y: catmull(p0[1], p1[1], p2[1], p3[1], t) });
    }
  }
  const count = samples.length;
  const cum = [0];
  for (let i = 1; i <= count; i++) {
    const a = samples[i - 1], b = samples[i % count];
    cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const totalLength = cum[count];
  for (let i = 0; i < count; i++) {
    const a = samples[(i - 1 + count) % count], b = samples[(i + 1) % count];
    samples[i].angle = Math.atan2(b.y - a.y, b.x - a.x);
    samples[i].dist = cum[i];
    const prev = samples[(i - 1 + count) % count], next = samples[(i + 1) % count];
    let da = next.angle - prev.angle;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    samples[i].curvature = Math.abs(da);
  }
  // Decor: palms and rocks placed off-road using the seed.
  const rng = mulberry32(seed * 7919 + 13);
  const decor = [];
  for (let i = 0; i < count; i += 7) {
    const s = samples[i];
    const side = rng() > 0.5 ? 1 : -1;
    const off = TRACK_HALF + 55 + rng() * 130;
    const nx = -Math.sin(s.angle) * side, ny = Math.cos(s.angle) * side;
    const x = s.x + nx * off, y = s.y + ny * off;
    if (x < 40 || y < 40 || x > 2560 || y > 1860) continue;
    decor.push({ x, y, kind: rng() > 0.28 ? 'palm' : 'rock', scale: 0.75 + rng() * 0.7, flip: rng() > 0.5 ? 1 : -1 });
  }
  return { samples, count, totalLength, decor, halfWidth: TRACK_HALF };
}

export function pointAt(track, dist) {
  const L = track.totalLength;
  let d = ((dist % L) + L) % L;
  const s = track.samples;
  let lo = 0, hi = track.count - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (s[mid].dist <= d) lo = mid; else hi = mid - 1; }
  const a = s[lo], b = s[(lo + 1) % track.count];
  const segLen = Math.max(1, (b.dist > a.dist ? b.dist - a.dist : track.totalLength - a.dist + b.dist));
  const t = Math.min(1, (d - a.dist) / segLen);
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, angle: a.angle, index: lo };
}

// Nearest centreline sample near a hint index (fast local search).
export function nearestNear(track, x, y, hint) {
  const n = track.count;
  let best = hint, bestD = Infinity;
  for (let k = -30; k <= 30; k++) {
    const i = ((hint + k) % n + n) % n;
    const s = track.samples[i];
    const d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
    if (d < bestD) { bestD = d; best = i; }
  }
  // widen if the local window missed (teleports / shot staging)
  if (bestD > 220 * 220) {
    for (let i = 0; i < n; i += 3) {
      const s = track.samples[i];
      const d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
      if (d < bestD) { bestD = d; best = i; }
    }
  }
  const s = track.samples[best];
  const nx = -Math.sin(s.angle), ny = Math.cos(s.angle);
  const lateral = (x - s.x) * nx + (y - s.y) * ny;
  return { index: best, dist: s.dist, lateral, sample: s };
}

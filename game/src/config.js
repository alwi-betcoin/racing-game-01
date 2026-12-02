// Tideline GP - shared constants for world, physics and presentation.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 2600;
export const WORLD_H = 1900;
export const TRACK_HALF = 62;
export const RACE_LAPS = 3;
export const FIXED_DT = 1 / 60;
export const COUNTDOWN_STEPS = 210;

export const PLAYER_CARS = [
  { id: 'reef', name: 'Reef Runner', color: '#e63946', accent: '#ffd166', topSpeed: 342, accel: 208, grip: 4.6, shape: 'wedge', desc: 'Balanced all-rounder' },
  { id: 'surge', name: 'Surge GT', color: '#118ab2', accent: '#ffffff', topSpeed: 372, accel: 196, grip: 4.1, shape: 'spoiler', desc: 'Fastest on straights' },
  { id: 'drift', name: 'Driftfin', color: '#06d6a0', accent: '#073b4c', topSpeed: 318, accel: 228, grip: 5.3, shape: 'round', desc: 'Grippy corner carver' },
];

export const AI_ROSTER = [
  { name: 'Mara', color: '#f77f00', accent: '#ffffff', shape: 'spoiler', skill: 0.97, offset: -18 },
  { name: 'Kaito', color: '#8338ec', accent: '#ffbe0b', shape: 'wedge', skill: 0.94, offset: 16 },
  { name: 'Nia', color: '#ff006e', accent: '#ffffff', shape: 'round', skill: 0.91, offset: -8 },
  { name: 'Owen', color: '#3a86ff', accent: '#ffffff', shape: 'wedge', skill: 0.89, offset: 22 },
  { name: 'Lena', color: '#fbff12', accent: '#222222', shape: 'spoiler', skill: 0.87, offset: -24 },
  { name: 'Ravi', color: '#80ed99', accent: '#22577a', shape: 'round', skill: 0.85, offset: 8 },
  { name: 'Sofia', color: '#ffffff', accent: '#e63946', shape: 'wedge', skill: 0.83, offset: -14 },
];

export const AI_BASE = { topSpeed: 330, accel: 200, grip: 4.4 };
export const PHYS = {
  brake: 300, reverseTop: 70, drag: 0.35, rollDrag: 1.1,
  steerRate: 2.55, driftSteer: 3.6, grassDrag: 3.4, grassTop: 120,
  scrapeSlow: 0.55, carRadius: 15,
};
export const COLORS = {
  grass: '#3d9950', grassDark: '#358545', sea: '#1a7a9e', seaDeep: '#14607e',
  sand: '#e9d8a6', asphalt: '#3b3f46', asphaltEdge: '#2c2f34',
  kerbRed: '#d90429', kerbWhite: '#f1faee', line: '#ffffff',
};

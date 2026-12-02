// Deterministic screenshot staging for ?shot=start|play|drift|end.
import { createWorld, stepWorld, autopilotInput, playerCar, computePlaces } from './world.js';
import { COUNTDOWN_STEPS } from './config.js';

function runSteps(world, steps, driftAt = -1) {
  // Skip countdown instantly for staged scenes except the start shot.
  if (world.phase === 'countdown') { world.phase = 'racing'; world.phaseSteps = 0; }
  for (let i = 0; i < steps; i++) {
    const p = playerCar(world);
    const input = autopilotInput(world, p);
    if (driftAt >= 0 && i >= driftAt && i < driftAt + 55) input.drift = true;
    if (world.phase === 'finished') break;
    stepWorld(world, input);
  }
}

export function stageShot(kind, seed = 1) {
  if (kind === 'start') {
    const world = createWorld(seed, 0);
    world.phaseSteps = 90; // two red lights lit, grid under the gantry
    return { world, screen: 'race' };
  }
  if (kind === 'play') {
    const world = createWorld(seed, 0);
    runSteps(world, 60 * 52);
    // Force a readable mid-race HUD state if the autopilot is still on lap 1.
    const p = playerCar(world);
    if (p.lap < 2) { p.lap = 2; p.lastLap = 78.4; p.bestLap = 76.9; }
    computePlaces(world);
    return { world, screen: 'race' };
  }
  if (kind === 'drift') {
    const world = createWorld(seed, 2);
    runSteps(world, 60 * 34, 60 * 34 - 40);
    const p = playerCar(world);
    p.drifting = true;
    return { world, screen: 'race' };
  }
  // end: run a shortened full race by simulating until the player finishes.
  const world = createWorld(seed, 0);
  world.phase = 'racing';
  let guard = 0;
  while (world.phase !== 'finished' && guard < 60 * 60 * 6) {
    const p = playerCar(world);
    stepWorld(world, autopilotInput(world, p));
    guard++;
    if (playerCar(world).finished && !world.resultsAt) world.resultsAt = world.stepCount + 2;
  }
  world.phase = 'finished';
  for (const c of world.cars) {
    if (!c.totalTime) c.totalTime = c.finishTime || world.raceTime + c.place * 1.7;
    if (!c.bestLap) c.bestLap = 74 + c.place * 1.3;
  }
  computePlaces(world);
  return { world, screen: 'results' };
}
export { COUNTDOWN_STEPS };

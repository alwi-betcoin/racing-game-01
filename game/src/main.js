// Boot and screen flow for Tideline GP.
import { VIEW_W, VIEW_H } from './config.js';
import { createWorld, stepWorld, playerCar } from './world.js';
import { createInput, driveInput, consumeClick } from './input.js';
import { createAudio } from './audio.js';
import { drawRace, drawTitle, drawResults } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 1) || 1;
const audio = createAudio();
const input = createInput();

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H, 1.4);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', fitCanvas); fitCanvas();

if (shot) {
  const staged = stageShot(shot, seed);
  if (staged.screen === 'results') drawResults(ctx, staged.world);
  else drawRace(ctx, staged.world);
  if (status) status.textContent = `Tideline GP screenshot ${shot}`;
} else {
  let screen = 'title';
  let selected = 0;
  let world = createWorld(seed, selected);
  let acc = 0, last = performance.now();
  let leftWas = false, rightWas = false, enterWas = false;
  function newRace() { world = createWorld(seed, selected); screen = 'race'; }
  function frame(now) {
    requestAnimationFrame(frame);
    let frameMs = now - last; last = now;
    if (frameMs > 120) frameMs = 120;
    acc += frameMs / 1000;
    const left = input.keys.has('ArrowLeft') || input.keys.has('KeyA');
    const right = input.keys.has('ArrowRight') || input.keys.has('KeyD');
    const enter = input.keys.has('Enter');
    if (input.keys.has('KeyM')) { input.keys.delete('KeyM'); audio.toggleMute(); }
    if (screen === 'title') {
      if (left && !leftWas) selected = (selected + 2) % 3;
      if (right && !rightWas) selected = (selected + 1) % 3;
      if ((enter && !enterWas) || consumeClick(input)) { audio.unlock(); world = createWorld(seed, selected); screen = 'race'; }
      else world = world && world.seed === seed ? world : createWorld(seed, selected);
      // Keep a fresh grid world behind the title for the preview.
      if (world.playerCarIdx !== selected) world = createWorld(seed, selected);
      drawTitle(ctx, world, selected);
    } else if (screen === 'race') {
      audio.unlock();
      while (acc >= 1 / 60) {
        acc -= 1 / 60;
        stepWorld(world, driveInput(input));
        for (const ev of world.events) {
          if (ev.type === 'beep') audio.beep(ev.final);
          if (ev.type === 'lap') audio.lap();
          if (ev.type === 'finish') audio.finish();
        }
        if (world.phase === 'finished') { screen = 'results'; break; }
      }
      const p = playerCar(world);
      audio.update(Math.min(1, (p.speedMag || 0) / 340), p.drifting);
      if (input.keys.has('KeyR')) { input.keys.delete('KeyR'); newRace(); }
      drawRace(ctx, world);
      if (status) status.textContent = `Lap ${p.lap} of 3, position ${p.place} of 8`;
    } else {
      if (input.keys.has('KeyR')) { input.keys.delete('KeyR'); newRace(); screen = 'race'; }
      drawResults(ctx, world);
    }
    leftWas = left; rightWas = right; enterWas = enter;
  }
  requestAnimationFrame(frame);
}

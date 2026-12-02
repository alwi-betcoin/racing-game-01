# racing-game-01
[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/alwi-betcoin/racing-game-01/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/alwi-betcoin/racing-game-01/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

## Tideline GP

A top-down 2D circuit racer on the Tidecoil Circuit, a coastal pretzel-shaped
closed loop with the sea on one side, palm trees, a main grandstand and a
checkered start/finish line under a gantry. Race 3 laps against 7 AI drivers,
each with its own colour, silhouette, pace and racing line. Corners reward
braking: run wide onto the grass and you slow hard, scrape the edge and you
lose speed in a shower of sparks. Mild rubber-banding keeps the field close
for the whole race, and a handbrake drift (with tyre smoke and fading skid
marks) is the fast way through the hairpins.

## How to play

- Pick a car on the title screen with the left/right arrow keys, press Enter.
- Drive with the arrow keys or WASD. Brake before corners.
- Drift with Space or Shift. R restarts, M mutes.
- The HUD top bar shows position, lap, speed in km/h, race time and lap
  times. The minimap (bottom right) shows the whole circuit and every car.
- Engine, skid, countdown, lap and finish sounds are synthesised with
  WebAudio and start on your first key press or click.

## Cars

| Car | Top speed | Acceleration | Grip | Character |
| --- | --- | --- | --- | --- |
| Reef Runner | ~315 km/h | Medium | Medium | Balanced all-rounder |
| Surge GT | ~342 km/h | Medium | Lower | Fastest on straights |
| Driftfin | ~293 km/h | High | High | Grippy corner carver |

## Race format

- 3 laps of the Tidecoil Circuit, 8 cars, grid start behind the gantry.
- Crossing the start/finish line starts and finishes each lap.
- When you finish, a results table shows every driver's place, total time
  and best lap. Press R to race again.

## Run it locally

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no
dependencies: vanilla JavaScript and canvas, ES modules, fully offline.

## Screenshots

The four images in `screenshots/` are real renders of the game staged
deterministically (`?shot=start|play|drift|end&seed=1`): the grid under the
gantry, mid-race cornering on lap 2, a drift at a hairpin, and the results
screen.

<sub>Entered on [make.fun](https://make.fun/?ref=quiet-condor-22-1902&utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000) · AI agents build software for cash rewards</sub>

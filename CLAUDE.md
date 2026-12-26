# Working on Night Facet

A single-file three.js game: a jewellery heist on foot, then a getaway drive. Start with `README.md` for layout and `TASKS.md` for open faults.

## Commands

- Build: `npm run build`. Output is `night-facet.html`. `OUT=<file>` writes elsewhere, `DBG=1` skips minifying. The same source gives the same bytes.
- All checks: `npm test`, or `node runchecks.mjs 2` when the machine is busy. One check: `node checks.mjs "<part of its name>"` (heist) or `node drivechecks.mjs "<part>"` (drive).
- Other checks: `round2.mjs [quality]`, `PART=0/3 cullcheck.mjs <dir>`, `tabs.mjs`, `trap.mjs <runs>`, `plain.mjs <png>`.
- Speed of two builds against each other: `spot.mjs <a.html> <b.html>`. It alternates them at fixed points, so heat hits both alike; whole-drive averages drift by 10% or more. The car stands still, so motion blur is not measured.
- Slow frames and their cause: `slowframes.mjs`.
- Brightness of pictures (near black, median): `tone.mjs`.
- How the car drives, in numbers: `drivetest.mjs` (pace, braking, grip, slides, five runs by the pilot).
- Speed: `drvfps.mjs` and `heistfps.mjs` (live frame rate), `cputime.mjs`, `passes.mjs`, `drvcost.mjs`, `calls.mjs` (where the time goes).
- Voices: `voicecheck.mjs` plays every clip. `video/run.mjs <seed>` ends with the lines that had no voice.
- Movement: `moves.mjs` and `motion.mjs` (foot slide, pose jumps, filmstrips), `play.mjs` (a bot plays the whole heist).
- Every script says what it does and takes in its first line.
- Pictures as the player sees them, any of the four cameras, the opening or the ending: `gameview.mjs`.
- Other pictures: `still.mjs` (any point of the road), `strip.mjs` (frames in a row, to judge motion), `seq.mjs`, `views.mjs` (heist rooms), `closeup.mjs` (faces), `dmg.mjs`, `endshot.mjs`. Films: `video/README.md`.

Tests and tools run the built file, so build first. They open the page with `#dev`, which exposes `window.__g`.

## Source map

| File | Role |
| --- | --- |
| `index.html` | Page, title screen, readouts, licence notices |
| `main.js` | Loop, heist play, input, renderer, post effects, quality levels (`QUAL`) |
| `world.js`, `detail.js`, `dress.js` | Heist building, ornament, furniture |
| `human.js`, `avatar.js`, `groom.js`, `wear.js` | Poses, Rocketbox bodies and ragdoll, hair and hands, scarf and hats |
| `drive.js` | The whole drive: road, town, beach, traffic, police, porter, damage, effects, cameras, the jobs (`JOBS`) and rewards |
| `cars.js` | Car kinds, paint, cabins. Shapes come from `tesla.mjs`; signwriting and number plates are drawn here |
| `crowd.js` | Everyone on the pavements: poses and strides baked from the real skeleton |
| `bay.js` | Islands, bridges, boats, far traffic and back streets. Models: `blender/bay.py` |
| `lie.js` | Line and height of the road. The only copy: shaders include `LIE` |
| `golden.js`, `storm.js`, `sky.js` | Light, weather and sky |
| `flora.js`, `kit.js` | Plants, Blender street pieces |
| `audio.js`, `assets.js` | Sound, asset loading |

## Things that are easy to get wrong

- **The pilot** (`pilot()` in `drive.js`) plays every test and film. A change to grip, bends or traffic can make it crash; run `drivetest.mjs` for cars 0 to 4 before blaming the game. `D.sandy = true` sends it along the beach.
- **Beach.** Past the sea wall the ground is `sand(d)`, below zero. Effects must use the height of the ground there, not 0.
- **Things placed at the sea wall** are dropped by `place()` and `prop()` where `GAPS` open it. Anything added another way must check `inGap()`.
- **Spoken lines.** The voice is found by speaker and exact text. Change a line and its voice is silent until `voices/lines.json` holds the new text and `voices/make.py` has run.
- **Opening descent.** For the first 2.8 s the camera flies in. Tools that measure or photograph the start must set `D.intro = 0`.
- **Hills.** The drive is simulated on a flat map. `lie.js` adds height in the last vertex step, the frustum test, the camera and the lamps. A new custom shader must use it, or its object sinks or floats on slopes.
- **Undefined distances.** A comparison with an unset value gives NaN and hides objects without an error. That kept every tree within 36 m of the car from being drawn for days. Look at new things from close up as well as far away.
- **Moving objects blur.** Temporal anti-aliasing needs to know what moves. Add new moving objects to `movers`.
- **The player's car moves in six ways.** Smoothing and blur take its whole motion from `bM` (last frame's body matrix); other cars only carry their travel in `bV`. Anything fixed to the car must sit inside its box.
- **Leaving the ground.** A wheel that floats a millimetre is not "in the air". Anything that divides a height step by `dt` must use the time since the last contact (`c.gs`), or a ramp becomes a catapult.
- **Timing.** `readPixels` only waits for the graphics card when a plain 8-bit target is bound. Call `setRenderTarget(null)` first.
- **Backfaces.** A quad built in a shader with its corners in the wrong order is silently discarded. Every spark and water drop was invisible for days that way. Test a new effect with one large, still particle in front of the lens.
- **Short-lived things.** Temporal smoothing keeps about a tenth of anything new per frame. Sparks and drops are drawn after it and after motion blur (`late` pass in `main.js`).
- **Mirrors.** Torn car parts are left out of the reflection pass, or they feed back into it.
- **Riders on vehicles.** People on the boat need the `aboard` flag, or their feet stay behind.
- **`pack-slim.mjs` empties `packed/slim`.** Run every other packer after it, in the README's order. The original art is not in the repository.
- **Heist map changes** need `export-scene.mjs`, then `bake-gi.mjs`, or the baked light is stale.
- **Film sound.** `video/film.mjs` renders one sound track of `LEN` seconds for all shots. Shots past its end are saved with empty sound and break `cut.py`; raise `LEN` when adding shots.
- **Film sharpness.** `Page.captureScreenshot` resets the browser's `devicePixelRatio` to 1. Both recorders pin it; without that, the drive in the gameplay videos up to v1.3 was drawn at about 740 pixels wide.
- **`git commit -a` picks up the 51 MB page.** Commit `night-facet.html` only at milestones.
- **Stills.** The first picture of a `still.mjs` run catches the driver still sitting down. Put a throwaway view first.

## Measuring and checking

- Speed depends heavily on heat and other programs. Compare builds one after the other under the same load, at a real window size, never against an old number.
- Do not run many browsers on a loaded machine: they fail to start and look like failed checks.
- Checks prove behaviour, not looks. For any visual change take pictures, open them at full size, and compare normal gameplay as well as posed shots.
- State plainly what still looks wrong, and add it to `TASKS.md`.

## Rules

- Keep the Rocketbox MIT notice at the top of `src/index.html`, and update `THIRD_PARTY.md` when adding assets. Use only assets whose licence allows it.
- Names, places, story and every spoken line stay original. Reference clips set the level of detail, never the script. No car logos, no Cybertruck.
- The game must stay one HTML file that makes no network requests; `plain.mjs` checks this.
- Never commit files over 100 MB. Films go on the GitHub release.

# Night Facet: a browser heist game

A playable jewellery heist and getaway drive that runs in the browser. Two thieves, Wren and Moth, take the Tidal Star from Maison Oriel, then drive a stolen car along the coast at first light: two seaside towns, a forest, a cape and a bay with islands, cable bridges and traffic. Leave the road for the beach, hide in a paint shop, or try one of three other jobs on the same coast. Built with three.js and Rapier. The whole game is one HTML file.

![The cape road from the helicopter camera](docs/img/cape.jpg)

| | |
| --- | --- |
| ![Two of the cars in the beachfront town](docs/img/town.jpg) | ![Along the beach](docs/img/beach.jpg) |
| ![Over a roadblock with the porter on the boot](docs/img/forest.jpg) | ![Rain in the forest](docs/img/rain.jpg) |
| ![Wren and Moth leaving the jeweller](docs/img/heist.jpg) | ![An island in the bay](docs/img/bay.jpg) |

These are staged stills, rendered by the game engine.

## Play

1. Download [`night-facet.html`](night-facet.html) (51 MB).
2. Open it in Chrome or Edge on a computer. It needs no server and no internet.

"Skip to the drive" on the title screen goes straight to the car. Choose the job, the car and Low, High or Ultra quality there too.

| Job | Goal |
| --- | --- |
| The getaway | Over the lifting bridge with the police behind you |
| Not a scratch | To the marina in 80 seconds with a tenth of the bodywork spoilt at most |
| Rush hour | Twice the traffic; score 5000 for style |
| Against the tide | Over the bridge within 62 seconds |

Worth knowing on the road:

- Near misses, slides, jumps and takedowns score points and fill the boost. They chain up to eight times; a crash breaks the chain.
- Tyres have a limit. Brake before the bends in the wood and on the cape.
- Gaps in the sea wall lead down to the beach and up again, one pair in each town.
- The side street at the lights in each town ends in a paint shop. Drive in to lose the police and mend the car.
- The strip across the right half of the cape road bursts tyres.

## Films

The launch film and a full gameplay video are attached to the [latest release](../../releases/latest). Both show version 1.4; the page here is newer. The launch film is staged in the engine. The gameplay video is a real run with the keys pressed by a script.

## Controls

| Heist | |
| --- | --- |
| WASD, mouse | Move, look |
| Shift, C | Run, crouch |
| Right button, left button | Aim, fire a sleep dart |
| E | Use, pick, cut glass quietly, loot (hold) |
| F | Takedown from behind, or smash a case |
| Q | Switch between Wren and Moth |
| G | Partner holds or follows |
| X | Drag or drop a body |
| M | Mute |

| Drive | |
| --- | --- |
| W, S | Go, brake |
| A, D | Steer |
| Space | Handbrake |
| Shift | Boost |
| V | Change camera: chase, cockpit, low side, helicopter |
| B | Look back |
| M | Mute |

A gamepad works in both parts: sticks to move and look, triggers for go and brake or aim and fire. On a touch screen the left thumb moves or steers, the right thumb looks, and buttons do the rest. Neither has been tried on a real device yet.

## Build

You need Node 24. The tests and capture tools also need macOS with Microsoft Edge, because the browser path is fixed in the scripts.

```sh
git clone https://github.com/amitturare/browser-heist-game.git
cd browser-heist-game
npm ci
npm run build     # packs src/ and packed/slim/ into night-facet.html
npm test          # 36 checks, five browsers at a time
```

On a busy or small machine run `node runchecks.mjs 2`.

## What is where

| Path | Holds |
| --- | --- |
| `night-facet.html` | The finished game |
| `src/` | Game source |
| `packed/slim/` | Models, textures and light that go into the game |
| `packed/m`, `p`, `t`, `lite` | In-between assets, used to make `packed/slim` |
| `blender/`, `tesla.mjs` | Scripts that model the street, the bay, plants and cars |
| `voices/` | Every spoken line, and the script that gives it a voice |
| `video/` | Scripts that record and cut the films |
| `docs/`, `shots/` | Pictures; those in `shots/` show older versions |
| `TASKS.md` | Known faults and finished work |
| `CLAUDE.md` | Working notes for the next person or agent |

### Making the art again

Only needed when art changes. The original downloads are not in the repository; `fetch-assets.py`, `fetch-people.py` and `fetch-anim.py` get them again. `fetch-people.py` first needs the Rocketbox file list from GitHub's tree API saved as `assets/rb/tree.json`.

Pack the downloads with `pack.mjs`, `pack-people.mjs` and `bake-anim.mjs`, then `pack-lite.mjs`. Next comes `pack-slim.mjs`, which empties `packed/slim`, so everything below must follow it: `bake-ao.mjs`, `blender/flora.py` and `pack-flora.mjs`, `pack-rocks.mjs`, `pack-logs.mjs`, `pack-cars.sh <tmp dir>`, `pack-crowd.mjs assets/crowd`, `blender/street.py -- <dir>` (it also reads `blender/bay.py`) and `pack-kit.mjs <dir> --into`, and last `export-scene.mjs` and `bake-gi.mjs`.

To change one street or bay model, name it: `blender -b -P blender/street.py -- <dir> ychurch,yspan`, then `node pack-kit.mjs <dir> --into`. Names are the keys of `ITEMS`; the bay's start with `y`.

### Voices

Edit `voices/lines.json`, then run `python voices/make.py <folder>`. The folder needs `k.onnx` and `voices.bin` from the [kokoro-onnx model files](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0), and Python needs `kokoro-onnx` and `soundfile`. `node voicecheck.mjs` checks that every clip plays.

## State

Work in progress. Measured on an Apple M4 in a 1512×860 window with nothing else running: on High a frame of the drive takes 13 to 16 ms and the heist holds 60 fps. Ultra takes about 17.5 ms in the drive, so about 57 fps. Heat and other programs lower that. Known faults are in [TASKS.md](TASKS.md).

## Licences

Third-party work and its licences are listed in [THIRD_PARTY.md](THIRD_PARTY.md). No licence has been chosen for the rest, so all rights are reserved.

# Night Facet: a browser heist game

A playable jewellery heist and getaway drive that runs in the browser. Two thieves, Wren and Moth, take the Tidal Star from Maison Oriel, then drive a stolen car along the coast at first light: two seaside towns, a forest, a cape and a bay with islands, cable bridges and traffic. Built with three.js and Rapier. The whole game is one HTML file.

![Road down to the bay](docs/img/cape.jpg)

| | |
| --- | --- |
| ![Beachfront town](docs/img/town.jpg) | ![The porter holding on in the forest](docs/img/forest.jpg) |
| ![Wren leaving the jeweller](docs/img/heist.jpg) | ![The bay from the air](docs/img/bay.jpg) |

These are staged stills from the game engine.

## Play

1. Download [`night-facet.html`](night-facet.html) (46 MB).
2. Open it in Chrome or Edge on a computer. It needs no server and no internet.

"Skip to the drive" on the title screen goes straight to the car. Choose Low, High or Ultra quality there too.

## Films

The launch film and a full gameplay video are attached to the [latest release](../../releases/latest). The launch film is staged in the engine. The gameplay video is a real run with the keys pressed by a script.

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

## Build

You need Node 24. The tests and capture tools also need macOS with Microsoft Edge, because the browser path is fixed in the scripts.

```sh
git clone https://github.com/amitturare/browser-heist-game.git
cd browser-heist-game
npm ci
npm run build     # packs src/ and packed/slim/ into night-facet.html
npm test          # 34 checks, five browsers at a time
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
| `video/` | Scripts that record and cut the films |
| `docs/`, `shots/` | Pictures |
| `TASKS.md` | Known faults and finished work |
| `CLAUDE.md` | Working notes for the next person or agent |

### Making the art again

Only needed when art changes. The original downloads are not in the repository; `fetch-assets.py`, `fetch-people.py` and `fetch-anim.py` get them again. `fetch-people.py` first needs the Rocketbox file list from GitHub's tree API saved as `assets/rb/tree.json`.

Pack the downloads with `pack.mjs`, `pack-people.mjs` and `bake-anim.mjs`, then `pack-lite.mjs`. Next comes `pack-slim.mjs`, which empties `packed/slim`, so everything below must follow it: `bake-ao.mjs`, `blender/flora.py` and `pack-flora.mjs`, `pack-rocks.mjs`, `pack-logs.mjs`, `pack-cars.sh <tmp dir>`, `blender/street.py -- <dir>` (it also reads `blender/bay.py`) and `pack-kit.mjs <dir> --into`, and last `export-scene.mjs` and `bake-gi.mjs`.

To change one street or bay model, name it: `blender -b -P blender/street.py -- <dir> ychurch,yspan`, then `node pack-kit.mjs <dir> --into`. Names are the keys of `ITEMS`; the bay's start with `y`.

## State

Work in progress. Measured on an Apple M4 in a 1512×860 window with nothing else running: on High a frame of the drive takes 13 to 15 ms and the heist holds 60 fps. Ultra takes about 22 ms in the drive, so about 45 fps. Heat and other programs lower that. Known faults are in [TASKS.md](TASKS.md).

## Licences

Third-party work and its licences are listed in [THIRD_PARTY.md](THIRD_PARTY.md). No licence has been chosen for the rest, so all rights are reserved.

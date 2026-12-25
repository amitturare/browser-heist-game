# Night Facet: a browser heist game

A playable jewellery heist and getaway drive that runs in the browser. Two thieves, Wren and Moth, take the Tidal Star from Maison Oriel, then drive a stolen car down a stormy coast. Built with three.js and Rapier. The whole game is one HTML file.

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
| V, B | Change camera (chase, cockpit, low side, helicopter), look back |

## Build

You need Node 24. The tests and capture tools also need macOS with Microsoft Edge, because the browser path is fixed in the scripts.

```sh
git clone https://github.com/amitturare/browser-heist-game.git
cd browser-heist-game
npm ci
npm run build     # packs src/ and packed/slim/ into night-facet.html
npm test          # 32 checks, five browsers at a time
```

On a busy or small machine run `node runchecks.mjs 2`.

## What is where

| Path | Holds |
| --- | --- |
| `night-facet.html` | The finished game |
| `src/` | Game source |
| `packed/slim/` | Models, textures and light that go into the game |
| `packed/m`, `p`, `t`, `lite` | In-between assets, used to make `packed/slim` |
| `blender/`, `tesla.mjs` | Scripts that model the street, plants and cars |
| `video/` | Scripts that record and cut the films |
| `docs/`, `shots/` | Pictures |
| `TASKS.md` | Known faults and finished work |
| `CLAUDE.md` | Working notes for the next person or agent |

### Making the art again

Only needed when art changes. The original downloads are not in the repository; `fetch-assets.py`, `fetch-people.py` and `fetch-anim.py` get them again. `fetch-people.py` first needs the Rocketbox file list from GitHub's tree API saved as `assets/rb/tree.json`.

`pack-slim.mjs` empties `packed/slim`, so it goes first. Then run `bake-ao.mjs`, `blender/flora.py` and `pack-flora.mjs`, `pack-rocks.mjs`, `pack-logs.mjs`, `pack-cars.sh <tmp dir>`, `blender/street.py <dir>` and `pack-kit.mjs <dir> --into`, and last `export-scene.mjs` and `bake-gi.mjs`.

## State

Work in progress. On an Apple M4 in a 1512×860 window the drive averages 60 fps or more on High and Ultra with nothing else running, and the heist holds 60 on High. Heat and other programs lower that. Known faults are in [TASKS.md](TASKS.md).

## Licences

Third-party work and its licences are listed in [THIRD_PARTY.md](THIRD_PARTY.md). No licence has been chosen for the rest, so all rights are reserved.

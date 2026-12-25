# Films

Both recorders use one virtual clock for motion, timers and sound, so a frame may take as long as it needs. They play the built `night-facet.html`; build first. The finished films are not in the repository, only on its releases.

## Gameplay video

1. Rehearse without pictures until a run ends in `drive won`: `node video/run.mjs <seed>`. A changed game often needs another seed. v1.4 and v1.5 used seed 4.
2. Record: `node video/run.mjs <seed> <out>`. It stops with `RUN LOST` if the crew is caught.
3. Join, at the loudness other clips have (-14 LUFS), `<out>.v.mkv` and `<out>.pcm` (s16le, 48 kHz, stereo):

```sh
ffmpeg -i out.v.mkv -f s16le -ar 48000 -ac 2 -i out.pcm -map 0:v -map 1:a -c:v libx264 -crf 19 -maxrate 15M -bufsize 24M -pix_fmt yuv420p -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 -c:a aac -b:a 256k -shortest -movflags +faststart gameplay.mp4
```

## Launch film

`node video/film.mjs drive <dir>`, `node video/film.mjs heist <dir>`, `node video/score.mjs <dir>/music.wav`, `node video/titles.mjs <dir>`, then `python3 -I video/cut.py <dir> <out.mp4>`. A third argument to `film.mjs` records only the named shots.

## Files

| File | Role |
| --- | --- |
| `run.mjs` | Gameplay recorder |
| `director.js`, `story.js` | Play the heist through real key and mouse events |
| `drive-keys.js` | Plays the drive through real key events; also changes the camera |
| `overlay.js` | Shows the keys the page received |
| `film.mjs` | Launch film recorder |
| `shots-drive.mjs`, `shots-heist.mjs` | The shots: place, car, camera, length |
| `story-film.js` | The heist as the film shows it |
| `score.mjs`, `titles.mjs` | Music from the game's own score; title cards |
| `cut.py` | Order, lengths and sound level of the final cut |
| `sheet.py` | Contact sheet of draft stills |

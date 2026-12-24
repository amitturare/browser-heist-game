Launch film: record with `node video/film.mjs heist <dir>` and `node video/film.mjs drive <dir>`, then `video/score.mjs`, `video/titles.mjs`, `python3 -I video/cut.py <dir> <out.mp4>`.
- After a gameplay run, join `<out>.v.mkv` and `<out>.pcm` (s16le, 48 kHz, stereo) with ffmpeg.

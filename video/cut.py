# joins the shots, sound and titles into the launch film: python3 -I cut.py <shotdir> <out.mp4>
import subprocess, sys, os
d, out = sys.argv[1], sys.argv[2]
B = 1.905; C = 240 / 105.6
cut = [('open', 2*B), ('hook', 2*B), ('title', C), ('face', C), ('lock', C), ('takedown', C), ('vault', C), ('star', C), ('smash', B), ('wren', B), ('shoot', B), ('quay', B), ('boat', B), ('moth', B), ('reveal', 2*B)] + [(f'car{k}', B/2) for k in range(6)] + [('sand', 2*B), ('surf', 2*B), ('porter', 2*B), ('leap', B), ('boot', B), ('rain', 2*B), ('chase', 2*B), ('crash', B), ('ramp', 2*B), ('fall', 2*B), ('hitch', 2*B), ('spikes', 2*B), ('bay', 2*B), ('isle', 2*B), ('approach', B), ('jump', 3*B), ('end', 4.6)]
gain = {'reveal': 2.2, 'star': 2, 'vault': 2.4, 'title': 1.2, 'open': 2.2, 'coast': 2, 'porter': 1.5, 'leap': 1.4, 'boot': 1.8, 'rain': 1.4, 'wheel': 1.6, 'hook': 1.6, 'chase': 1.4, 'cockpit': 1.4}
# whole frames only, carried forward so picture and music never drift apart
frames, t, f0, at = [], 0, 0, {}
for n, l in cut:
    at[n] = f0 / 60; t += l; f1 = round(t * 60); frames.append(f1 - f0); f0 = f1
T = f0 / 60; cmd = ['ffmpeg', '-v', 'error', '-y']; fc = ''; k = 0
for n, _ in cut: cmd += ['-i', f'{d}/{n}.mp4', '-f', 's16le', '-ar', '48000', '-ac', '2', '-i', f'{d}/{n}.pcm']
for i, (n, _) in enumerate(cut):
    fr = frames[i]; s = fr / 60
    fc += f'[{2*i}:v]setpts=PTS-STARTPTS,trim=end_frame={fr},setpts=PTS-STARTPTS[v{i}];[{2*i+1}:a]apad,atrim=0:{s:.5f},asetpts=PTS-STARTPTS,volume={gain.get(n,1)},afade=t=in:d=0.012,afade=t=out:st={s-0.03:.5f}:d=0.03[a{i}];'
N = len(cut); fc += ''.join(f'[v{i}][a{i}]' for i in range(N)) + f'concat=n={N}:v=1:a=1[v][fx];'
m = 2 * N; cmd += ['-i', f'{d}/music.wav']
for c in ('title', 'cars', 'end'): cmd += ['-loop', '1', '-framerate', '60', '-t', f'{T:.4f}', '-i', f'{d}/{c}.png']
def card(j, a, b, i, o): return f"[{m+j}:v]format=rgba,fade=t=in:st={a}:d={i}:alpha=1,fade=t=out:st={b-o}:d={o}:alpha=1[c{j}];"
e = at['end']; fc += card(1, at['title'], at['title'] + C, .3, .25) + card(2, at['car0'], at['sand'], .25, .2) + card(3, e + 1.0, T, .7, .01)
fc += f"[v][c1]overlay=enable='between(t,{at['title']},{at['title']+C})'[x1];[x1][c2]overlay=enable='between(t,{at['car0']},{at['sand']})'[x2];[x2][c3]overlay=enable='gte(t,{e+1.0})'[x3];[x3]fade=t=in:d=0.2,fade=t=out:st={T-.7}:d=0.7,format=yuv420p[vo];"
fc += f"[{m}:a]atrim=0:{T:.4f},volume=0.8[mu];[fx]volume=1.25[fy];[mu][fy]amix=inputs=2:normalize=0,afade=t=out:st={T-1.6}:d=1.6[mx]"
raw = d + '/mix.wav'; vid = d + '/cut.mp4'
subprocess.run(cmd + ['-filter_complex', fc, '-map', '[vo]', '-r', '60', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-maxrate', '15M', '-bufsize', '24M', '-profile:v', 'high', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', vid, '-map', '[mx]', '-c:a', 'pcm_f32le', raw], check=True, stdin=subprocess.DEVNULL)
# gain into a limiter until the mix sits at -14 LUFS
import re
lim = 'alimiter=limit=0.66:level=0:attack=2:release=60'
def lufs(af): return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(['ffmpeg', '-hide_banner', '-i', raw, '-af', af + 'ebur128', '-f', 'null', '-'], capture_output=True, text=True, stdin=subprocess.DEVNULL).stderr)[-1])
g = 0
for _ in range(4): g += -14 - lufs(f'volume={g:.2f}dB,{lim},')
af = f'volume={g:.2f}dB,{lim}'; print('gain', round(g, 2), 'LUFS', lufs(af + ','))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', vid, '-i', raw, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', af, '-ar', '48000', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', out], check=True, stdin=subprocess.DEVNULL); print('length', T, {k: round(v, 2) for k, v in at.items()})

# Speaks every line in lines.json with the open Kokoro-82M model (Apache-2.0) and packs the clips into packed/slim/voice.bin.
# Usage: python voices/make.py <folder with k.onnx and voices.bin> [text to match]     needs: pip install kokoro-onnx soundfile, and ffmpeg
import json, sys, os, subprocess, struct, re, tempfile
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
D = sys.argv[1]; only = sys.argv[2] if len(sys.argv) > 2 else None
here = os.path.dirname(os.path.abspath(__file__)); L = json.load(open(here + '/lines.json')); k = Kokoro(D + '/k.onnx', D + '/voices.bin'); cache = D + '/clips'; os.makedirs(cache, exist_ok=True)
RADIO = 'highpass=f=420,lowpass=f=2900,acrusher=bits=9:mix=0.35:mode=log,acompressor=threshold=-22dB:ratio=6:makeup=6,'
out = {}; blob = b''
for who, W in L.items():
    for text in W['lines']:
        t = text; f = cache + '/' + re.sub(r'\W+', '_', who + ' ' + t)[:90] + '.ogg'
        if not os.path.exists(f) or (only and only in t):
            say = t.replace('’', "'"); say = W.get('as', {}).get(t, say)
            a, sr = k.create(say, voice=W['voice'], speed=W.get('speed', 1.08), lang=W.get('lang', 'en-us'))
            a = a / max(1e-4, np.abs(a).max()) * .85; e = np.abs(a) > .012; i = np.flatnonzero(e); a = a[max(0, i[0] - int(.015 * sr)):i[-1] + int(.09 * sr)]
            w = tempfile.mktemp('.wav'); sf.write(w, a, sr); fx = RADIO if W.get('radio') else ('highpass=f=80,' if True else '')
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-af', fx + 'loudnorm=I=-18:TP=-2:LRA=9,aresample=48000', '-c:a', 'libopus', '-b:a', '28k', '-ac', '1', '-application', 'voip', '-f', 'ogg', f], check=True); os.remove(w)
        b = open(f, 'rb').read(); out[who + '|' + text] = [len(blob), len(b)]; blob += b
h = json.dumps(out, ensure_ascii=False, separators=(',', ':')).encode(); open(here + '/../packed/slim/voice.bin', 'wb').write(struct.pack('<I', len(h)) + h + blob); print(len(out), 'lines', len(blob) // 1024, 'KB')

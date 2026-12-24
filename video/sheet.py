# tiles draft stills: sheet.py out.jpg cols dir name name ...
import sys, subprocess, os
out, cols, d, names = sys.argv[1], int(sys.argv[2]), sys.argv[3], sys.argv[4:]
fs = [f"{d}/{n}_{i}.jpg" for n in names for i in range(9) if os.path.exists(f"{d}/{n}_{i}.jpg")]
l = out + '.txt'
open(l, 'w').write(''.join(f"file '{f}'\n" for f in fs))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', l, '-vf', f'scale=640:-1,tile={cols}x{-(-len(fs)//cols)}', '-frames:v', '1', out], check=True, stdin=subprocess.DEVNULL)

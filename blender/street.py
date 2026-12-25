# Night Facet street kit. Run: blender -b -P blender/street.py -- <outdir> [only,names]
# Builds every building, tree and prop of the sea road, then bakes the light that reaches each vertex from sky and
# sunlit ground (Cycles, no direct sun: the game adds that live with shadows). Original designs. X along the road, -Y faces it.
import bpy, math, random, sys, os, json
import numpy as np
from mathutils import Vector, Matrix
argv = sys.argv[sys.argv.index('--') + 1:]; OUT = argv[0]; ONLY = set(argv[1].split(',')) if len(argv) > 1 else None
os.makedirs(OUT, exist_ok=True); PI = math.pi; sin, cos = math.sin, math.cos
MATTE, GLASS, METAL, LEAF, EMIT = range(5)
WHITE = (.86, .84, .78, 0); TINT = (1, 1, 1, 1); DARK = (.05, .05, .055, 0); STEEL = (.42, .43, .44, 0); TERRA = (.52, .20, .11, 0); WOOD = (.30, .17, .09, 0); CONC = (.45, .43, .40, 0); CREAM = (.80, .70, .52, 0); TEAL = (.05, .30, .31, 0); CORAL = (.78, .22, .14, 0); ROSE = (.75, .34, .36, 0); SAGE = (.30, .42, .30, 0); GOLD = (.75, .48, .14, 0)

class Part:
    def __init__(s): s.v = []; s.f = []; s.m = []; s.c = []; s.b = []; s.sm = []
    def add(s, vs, fs, col, mat=MATTE, bev=0, smooth=False):
        o = len(s.v); s.v += [tuple(v) for v in vs]
        for f in fs: s.f.append([o + i for i in f]); s.m.append(mat); s.c.append(col); s.b.append(bev); s.sm.append(smooth)
    def box(s, x, y, z, w, d, h, col, mat=MATTE, bev=.02, rz=0, ry=0, rx=0): # centre x, y; base z
        m = Matrix.Translation((x, y, z + h / 2)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X')
        vs = [m @ Vector((sx * w / 2, sy * d / 2, sz * h / 2)) for sz in (-1, 1) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        s.add(vs, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], col, mat, bev)
    def lathe(s, prof, col, n=16, at=(0, 0, 0), mat=MATTE, axis='Z', arc=2 * PI, caps=True): # profile: (radius, height)
        R = {'Z': Matrix.Identity(4), 'X': Matrix.Rotation(PI / 2, 4, 'Y'), 'Y': Matrix.Rotation(PI / 2, 4, 'X'), 'y': Matrix.Rotation(-PI / 2, 4, 'X')}[axis]; T = Matrix.Translation(at) @ R; vs = []
        for r, h in prof:
            for i in range(n): a = i / n * arc; vs.append(T @ Vector((r * cos(a), r * sin(a), h)))
        fs = []
        for j in range(len(prof) - 1):
            for i in range(n): k = (i + 1) % n; fs.append((j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i))
        if caps and prof[0][0] > 1e-4: fs.append(tuple(reversed(range(n))))
        if caps and prof[-1][0] > 1e-4: fs.append(tuple((len(prof) - 1) * n + i for i in range(n)))
        s.add(vs, fs, col, mat, 0, True)
    def tube(s, pts, r, col, n=6, mat=MATTE, r1=None):
        pts = [Vector(p) for p in pts]; vs = []; up = Vector((0, 0, 1)); N = len(pts)
        for i, p in enumerate(pts):
            t = (pts[min(i + 1, N - 1)] - pts[max(i - 1, 0)]).normalized(); a = t.cross(up if abs(t.z) < .95 else Vector((1, 0, 0))).normalized(); b = t.cross(a); q = r if r1 is None else r + (r1 - r) * i / (N - 1)
            for k in range(n): th = k / n * 2 * PI; vs.append(p + a * cos(th) * q + b * sin(th) * q)
        fs = [(i * n + k, (i + 1) * n + k, (i + 1) * n + (k + 1) % n, i * n + (k + 1) % n) for i in range(N - 1) for k in range(n)]; fs += [tuple(range(n)), tuple((N - 1) * n + k for k in reversed(range(n)))]
        s.add(vs, fs, col, mat, 0, True)
    def quad(s, a, b, c, d, col, mat=MATTE): s.add([a, b, c, d], [(0, 1, 2, 3)], col, mat)

class Facade: # a wall line with rounded corners; everything on a building is swept along it: u metres along, z up, d out of the wall
    def __init__(s, part, w, depth, r):
        s.p = part; s.w = w; s.dep = depth; s.r = r; pts = []; hw = w / 2
        def arc(cx, cy, a0, a1, n): return [(cx + r * cos(a0 + (a1 - a0) * i / n), cy + r * sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
        n = max(1, round(r / .32)) if r > .05 else 1; L = arc(-hw + r, r, PI, 1.5 * PI, n) if r > .05 else [(-hw, 0)]; R = arc(hw - r, r, 1.5 * PI, 2 * PI, n) if r > .05 else [(hw, 0)]
        s.pts = [(-hw, depth)] + L + R + [(hw, depth)]; s.u = [0]
        for a, b in zip(s.pts, s.pts[1:]): s.u.append(s.u[-1] + math.dist(a, b))
        mid = s.u[-1] / 2; s.u = [q - mid for q in s.u]; s.U = mid; s.front = (w - 2 * r) / 2
    def at(s, u, d, z, side=0): # side picks the segment at a sharp corner
        i = 0
        while i < len(s.pts) - 2 and (u > s.u[i + 1] + 1e-6 or (abs(u - s.u[i + 1]) <= 1e-6 and side > 0)): i += 1
        a, b = Vector(s.pts[i]), Vector(s.pts[i + 1]); t = (u - s.u[i]) / max(s.u[i + 1] - s.u[i], 1e-9); p = a.lerp(b, t)
        def nrm(k): q = (Vector(s.pts[k + 1]) - Vector(s.pts[k])).normalized(); return Vector((q.y, -q.x))
        n = nrm(i); k = 1
        for j in ((i - 1) if t < 1e-4 else (i + 1) if t > 1 - 1e-4 else None,):
            if j is not None and 0 <= j < len(s.pts) - 1: m = n + nrm(j); m.normalize(); k = 1 / max(m.dot(n), .3); n = m
        q = p + n * d * k; return (q.x, q.y, z)
    def sw(s, u0, u1, z0, z1, d0, d1, col, mat=MATTE, bev=.025, step=3.2):
        us = [u0] + [q for q in s.u if u0 + 1e-4 < q < u1 - 1e-4] + [u1]; full = [us[0]]
        for a, b in zip(us, us[1:]): n = max(1, math.ceil((b - a) / step)); full += [a + (b - a) * i / n for i in range(1, n + 1)]
        vs = []
        for i, u in enumerate(full): vs += [s.at(u, d0, z0, 1 if i == 0 else 0), s.at(u, d1, z0, 1 if i == 0 else 0), s.at(u, d1, z1, 1 if i == 0 else 0), s.at(u, d0, z1, 1 if i == 0 else 0)]
        fs = []
        for i in range(len(full) - 1):
            o = i * 4
            for k in range(4): j = (k + 1) % 4; fs.append((o + k, o + 4 + k, o + 4 + j, o + j))
        fs += [(0, 1, 2, 3), tuple(len(vs) - 4 + k for k in (3, 2, 1, 0))]; s.p.add(vs, fs, col, mat, bev)
    def pane(s, u0, u1, z0, z1, d, col=(.05, .07, .08, 0), mat=GLASS):
        us = [u0] + [q for q in s.u if u0 + 1e-4 < q < u1 - 1e-4] + [u1]
        for a, b in zip(us, us[1:]): s.p.quad(s.at(a, d, z0, 1), s.at(b, d, z0), s.at(b, d, z1), s.at(a, d, z1, 1), col, mat)
    def cap(s, z, d, col): # flat roof
        pts = [s.at(q, d, z) for q in s.u]; s.p.add(pts, [tuple(range(len(pts)))], col)

FH, GH = 3.2, 4.2
def window(F, u, z, w, h, lod, frame, style, sill=WHITE):
    d = -.24; F.pane(u - w / 2, u + w / 2, z, z + h, d)
    if lod: return
    t = .06
    for a, b, c, e in ((u - w / 2, u + w / 2, z, z + t), (u - w / 2, u + w / 2, z + h - t, z + h), (u - w / 2, u - w / 2 + t, z + t, z + h - t), (u + w / 2 - t, u + w / 2, z + t, z + h - t)): F.sw(a, b, c, e, d - .01, d + .09, frame, bev=0)
    if style == 'cross' or style == 'bars':
        F.sw(u - .025, u + .025, z + t, z + h - t, d, d + .07, frame, bev=0)
        for k in ([.5] if style == 'cross' else [.25, .5, .75]): F.sw(u - w / 2 + t, u + w / 2 - t, z + h * k - .02, z + h * k + .02, d, d + .06, frame, bev=0)
    elif style == 'slide': F.sw(u - .03, u + .03, z + t, z + h - t, d, d + .08, frame, bev=0)
    elif style == 'top': F.sw(u - w / 2 + t, u + w / 2 - t, z + h * .68 - .025, z + h * .68 + .025, d, d + .07, frame, bev=0)
    if sill: F.sw(u - w / 2 - .06, u + w / 2 + .06, z - .07, z, -.2, .09, sill, bev=.015)

def awning(F, u0, u1, z, out, c0, c1, lod):
    n = 1 if lod else max(2, round((u1 - u0) / .42)); w = (u1 - u0) / n
    for i in range(n):
        a, b = u0 + i * w, u0 + (i + 1) * w; col = c0 if lod or i % 2 == 0 else c1; P = [F.at(a, .03, z + .85), F.at(b, .03, z + .85), F.at(b, out, z), F.at(a, out, z), F.at(a, out, z - .24), F.at(b, out, z - .24)]
        F.p.add(P, [(3, 2, 1, 0), (4, 5, 2, 3)], col, LEAF); 
    if not lod: F.sw(u0, u1, z - .01, z + .02, out - .03, out, STEEL, METAL, 0); [F.p.tube([F.at(q, .03, z + .05), F.at(q, out - .02, z)], .014, STEEL, 5, METAL) for q in (u0 + .05, u1 - .05)]

def building(seed, w, floors, r, o, lod):
    rnd = random.Random(seed); p = Part(); dep = 13; F = Facade(p, w, dep, r); top = GH + floors * FH; ac, trim, frame = o.get('accent', TEAL), o.get('trim', WHITE), o.get('frame', DARK); bv = 0 if lod else .03; U = F.U; bay = 3.0; nb = int((w - .6) // bay); us = [(i - (nb - 1) / 2) * bay for i in range(nb)]; front = F.front
    side = [] if r < .05 else [];  sw = lambda *a, **k: F.sw(*a, **{**k, 'bev': 0 if lod else k.get('bev', .03)})
    curved = o.get('wrap') and r > 1.2
    allu = [-(front + r * PI / 4), *[q for q in us if abs(q) < front - .9], front + r * PI / 4] if curved else us
    sides = [s * (front + r * PI / 2 + .9 + 1.4 + k * 3.4) for s in (-1, 1) for k in range(3)]
    # ---- street level: shop windows between piers, door recess, canopy
    sw(-U, U, 0, .45, -.3, .06, o.get('plinth', (.16, .15, .15, 0))); piers = [(a + b) / 2 for a, b in zip(us, us[1:])]
    if o.get('arcade'):
        for q in us:
            n = 5 if lod else 12; R = 1.15; zc = 2.35
            for i in range(n): a0, a1 = PI * i / n, PI * (i + 1) / n; A = [F.at(q - R * cos(t), d, zc + R * sin(t)) for t in (a0, a1) for d in (-.55, .0)]; T0 = [F.at(q - R * cos(t), .0, 3.62) for t in (a0, a1)]; p.add([A[0], A[2], A[3], A[1]], [(0, 1, 2, 3)], TINT); p.add([A[1], A[3], T0[1], T0[0]], [(0, 1, 2, 3)], TINT)
            if not lod: p.tube([F.at(q - (R + .03) * cos(PI * i / 14), .02, zc + (R + .03) * sin(PI * i / 14)) for i in range(15)], .05, trim, 5)
            F.pane(q - 1.15, q + 1.15, .45, 3.5, -.5); sw(q - 1.15, q - 1.08, .45, 3.4, -.5, -.42, frame, bev=0); sw(q + 1.08, q + 1.15, .45, 3.4, -.5, -.42, frame, bev=0); sw(q - .03, q + .03, .45, 3.4, -.5, -.42, frame, bev=0); sw(q - 1.1, q + 1.1, 2.3, 2.37, -.5, -.42, frame, bev=0)
        for q in [us[0] - 1.5, *piers, us[-1] + 1.5]: sw(q - .35, q + .35, .45, 3.62, -.55, 0, TINT); sw(q - .42, q + .42, 2.2, 2.34, -.5, .06, trim)
        for s in (-1, 1): a, b = sorted((s * (us[-1] + 1.85), s * U)); sw(a, b, .45, 3.62, -.3, 0, TINT) if b > a + .02 else None
        sw(-U, U, 3.62, GH, -.3, 0, TINT)
    else:
        door = rnd.randrange(nb)
        for i, q in enumerate(us):
            F.pane(q - 1.32, q + 1.32, .45 if i != door else .06, 3.3, -.32 if i != door else -.75, (.9, .75, .5, 0))
            if lod: continue
            for a, b, c, e in ((q - 1.32, q + 1.32, 2.62, 2.7), (q - 1.32, q + 1.32, 3.24, 3.3), (q - 1.32, q - 1.26, .45, 3.3), (q + 1.26, q + 1.32, .45, 3.3)): sw(a, b, c, e, -.33, -.22, frame, bev=0)
            if i == door:
                for x in (-.5, .5): sw(q + x * 1.0 - .04, q + x * 1.0 + .04, .06, 2.62, -.78, -.68, frame, bev=0)
                sw(q - .03, q + .03, .06, 2.62, -.78, -.68, frame, bev=0); [p.tube([F.at(q + x, -.62, .95), F.at(q + x, -.62, 1.5)], .018, STEEL, 6, METAL) for x in (-.1, .1)]
            elif rnd.random() < .5: sw(q - .025, q + .025, .45, 2.62, -.33, -.24, frame, bev=0)
        for q in [us[0] - 1.5, *piers, us[-1] + 1.5]: sw(q - .18, q + .18, .45, 3.3, -.8, .02, o.get('pier', TINT))
        for s in (-1, 1): a, b = sorted((s * (us[-1] + 1.68), s * U)); sw(a, b, .45, 3.3, -.3, 0, TINT) if b > a + .02 else None
        sw(-U, U, 3.3, GH, -.8, 0, TINT)
    if o.get('canopy'): d = o['canopy']; sw(-front - r * 1.2, front + r * 1.2, 3.55, 3.85, 0, d, trim, step=1.5, bev=.06); sw(-front - r * 1.2, front + r * 1.2, 3.64, 3.76, d, d + .02, ac, bev=0); [p.lathe([(.09, 0), (.09, .02)], (1, .8, .5, 0), 8, F.at(q, d * .6, 3.53), EMIT) for q in us if not lod]
    if o.get('awn'): [awning(F, q - 1.4, q + 1.4, 2.75, 1.5, o['awn'], WHITE, lod) for i, q in enumerate(us) if o.get('canopy') is None and (i + seed) % 3 != 2]
    # ---- upper floors
    pyl = o.get('pylon'); rail = o.get('balcony'); st = o.get('win', 'top'); ww = o.get('ww', 1.7); wh = o.get('wh', 1.75); zs = .75
    for f in range(floors):
        z = GH + f * FH; full = rail == 'full' and f; zb, h = (.12, 2.45) if rail else (zs, wh); sw(-U, U, z, z + zb, -.3, 0, TINT); sw(-U, U, z + zb + h, z + FH, -.3, 0, TINT); edges = -U
        for q in sorted(allu + sides):
            if pyl and abs(q) < pyl: continue
            W = ww if abs(q) <= front else ww * .85
            if abs(q) > front + r * PI / 2 + .3: W = 1.2
            if lod and abs(q) > front + r * PI / 2 + 2: continue
            sw(edges, q - W / 2, z + zb, z + zb + h, -.3, 0, TINT); edges = q + W / 2; window(F, q, z + zb, W, h, lod, frame, st, None if rail else trim)
            if o.get('shutter') and not lod: [sw(q + s * (W / 2 + .24) - .22, q + s * (W / 2 + .24) + .22, z + zb, z + zb + h, .0, .05, ac, bev=.01) for s in (-1, 1)]; [sw(q + s * (W / 2 + .24) - .17, q + s * (W / 2 + .24) + .17, z + zb + .08 + k * .15, z + zb + .13 + k * .15, .05, .07, ac, bev=0) for s in (-1, 1) for k in range(int(h / .15) - 1)]
            if rail == 'juliet' and abs(q) < front: sw(q - W / 2 - .3, q + W / 2 + .3, z - .02, z + .12, 0, .75, trim); railing(F, q - W / 2 - .27, q + W / 2 + .27, z + .12, .7, lod, True)
            if not lod and not rail and rnd.random() < o.get('acu', .22) and abs(q) < front: a = F.at(q, .2, z + zb); p.box(a[0], a[1], z + zb - .02, .66, .5, .42, (.62, .6, .56, 0), bev=.02); [p.box(a[0], a[1] - .255, z + zb + .05 + k * .06, .56, .01, .025, DARK, bev=0) for k in range(5)]
        sw(edges, U, z + zb, z + zb + h, -.3, 0, TINT)
        if o.get('brow'): sw(-front - r * 1.45, front + r * 1.45, z + zb + h + .1, z + zb + h + .24, 0, .62, trim, step=1.4, bev=.05)
        if o.get('bands'): [sw(-U, U, z + .18 + k * .16, z + .24 + k * .16, 0, .05, ac if k % 2 else trim, bev=0) for k in range(3)]
        if rail in ('full', 'glass'): e = front + (r * 1.3 if curved else 0); sw(-e, e, z - .1, z + .1, 0, 1.45, trim, step=1.4, bev=.05); railing(F, -e + .04, e - .04, z + .1, 1.4, lod, rail == 'full')
        if o.get('relief') and not lod: [relief(F, q, z + zb + h + .28, ac, trim) for q in piers if abs(q) > (pyl or 0)]
    # ---- roof line
    pk = o.get('parapet', .9); sw(-U, U, top, top + pk, -.3, .04, TINT); sw(-U, U, top + pk, top + pk + .14, -.36, .12, trim); F.cap(top + .02, -.2, (.34, .33, .32, 0))
    if o.get('steps'): [sw(-(front - 1.1 - k * 1.5), front - 1.1 - k * 1.5, top + pk + k * .55, top + pk + .6 + k * .55, -.34, .08 + k * .07, TINT if k % 2 == 0 else trim) for k in range(3) if front - 1.1 - k * 1.5 > .8]
    if pyl:
        h = top + 3.6; q = pyl - .55; sw(-q, q, 3.4, h, -.2, .55, TINT); [sw(x - .1, x + .1, GH, h + .5 - abs(x) * .55, .55, .85, trim, bev=.03) for x in ([-q * .66, 0, q * .66] if not lod else [0])]; sw(-q - .1, q + .1, h, h + .18, -.24, .62, trim); [sw(s * q - .05, s * q + .05, GH + .4, h - .3, .56, .62, o.get('neon', (1, .25, .35, 0)), EMIT, bev=0) for s in (-1, 1)]
        if not lod: a = F.at(0, .2, h); p.lathe([(.16, 0), (.16, .5), (.07, .7), (.05, 2.4), (0, 2.6)], STEEL, 10, a, METAL)
    if o.get('port'): # round windows
        for s in (-1, 1):
            for f in range(floors): c = F.at(s * (front - .75), .0, GH + f * FH + 1.65); p.lathe([(.44, 0), (.52, .03), (.52, .09), (.40, .11), (.40, .02)], trim, 10 if lod else 24, (c[0], c[1] - .0, c[2]), axis='Y'); p.add([(c[0] + .42 * cos(i / 16 * 2 * PI), c[1] - .035, c[2] + .42 * sin(i / 16 * 2 * PI)) for i in range(16)], [tuple(range(16))], (.05, .07, .08, 0), GLASS)
    if o.get('tiles'):
        n = 2 if lod else 5
        for i in range(n): sw(-U, U, top + pk + .14 + i * .16, top + pk + .32 + i * .16, -.5 - i * .3, .55 - i * .34, TERRA, bev=.05, step=1.2)
    if not lod: # roof plant
        for k in range(rnd.randint(2, 4)): x, y = rnd.uniform(-w / 2 + 2, w / 2 - 2), rnd.uniform(3, dep - 2); p.box(x, y, top, 1.3, 1, .95, (.55, .55, .53, 0), bev=.03); p.lathe([(.36, 0), (.36, .06)], DARK, 14, (x, y, top + .95)); p.tube([(x + .5, y, top + .3), (x + 1.4, y, top + .1), (x + 1.4, y + 1.5, top + .1)], .05, STEEL, 6, METAL)
        x = rnd.choice((-1, 1)) * w * .28; p.box(x, dep * .6, top, 3, 3.4, 2.5, TINT); p.box(x, dep * .6, top + 2.5, 3.3, 3.7, .14, trim)
        if rnd.random() < .6: x = -x; [p.tube([(x + a, dep * .5 + b, top), (x + a * .9, dep * .5 + b * .9, top + 1.8)], .06, WOOD, 6) for a in (-.9, .9) for b in (-.9, .9)]; p.lathe([(1.15, 1.75), (1.2, 3.7), (.0, 4.5)], (.36, .23, .14, 0), 16, (x, dep * .5, top))
    for s in (-1, 1): p.quad(*((s * w / 2, dep, top + pk) if k == 2 else (0, 0, 0) for k in range(0)), ) if False else None
    p.quad((w / 2, dep, 0), (-w / 2, dep, 0), (-w / 2, dep, top + pk), (w / 2, dep, top + pk), TINT); return p
def railing(F, u0, u1, z, d, lod, pipe):
    if lod: F.sw(u0, u1, z + .85, z + .95, d - .04, d, WHITE, bev=0); return
    if not pipe: F.pane(u0, u1, z + .06, z + .95, d - .03, (.30, .42, .42, 0)); F.sw(u0, u1, z + .95, z + 1.0, d - .06, d, STEEL, METAL, 0); return
    for k in (.3, .55, .8, 1.02): F.sw(u0, u1, z + k, z + k + (.045 if k > 1 else .028), d - .045, d - (.0 if k > 1 else .015), WHITE, bev=0)
    n = max(1, round((u1 - u0) / 1.1)); [F.sw(u0 + (u1 - u0) * i / n - .02, u0 + (u1 - u0) * i / n + .02, z, z + 1.03, d - .045, d - .005, WHITE, bev=0) for i in range(n + 1)]
    for s in (u0, u1): [F.p.tube([F.at(s, 0, z + k), F.at(s, d - .02, z + k)], .016, WHITE, 5) for k in (.3, .55, .8, 1.03)]
def relief(F, u, z, ac, trim): # small fan ornament between windows
    for i in range(5): a = PI * (.16 + .68 * i / 4); F.p.tube([F.at(u, .02, z), F.at(u - .42 * cos(a), .05, z + .42 * sin(a))], .035, trim if i % 2 else ac, 5)
    F.sw(u - .45, u + .45, z - .07, z, 0, .07, trim, bev=.01)
BLD = [
    (18.4, 4, .02, dict(brow=1, pylon=2.1, canopy=1.5, accent=CORAL, relief=1, neon=(1, .22, .3, 0), win='slide', ww=2.0, wh=1.55)),
    (15.6, 3, 2.6, dict(brow=1, bands=1, wrap=1, port=1, canopy=1.6, accent=TEAL, win='bars', ww=2.1, wh=1.5, steps=1)),
    (21.4, 5, 1.6, dict(balcony='full', wrap=1, awn=(.05, .30, .31, 0), accent=TEAL, win='slide', ww=2.3)),
    (15.4, 3, .02, dict(arcade=1, tiles=1, shutter=1, balcony='juliet', accent=SAGE, win='cross', ww=1.25, frame=WHITE, parapet=.3)),
    (12.4, 2, .02, dict(steps=1, relief=1, bands=1, awn=CORAL, accent=ROSE, win='bars', ww=1.8, wh=1.6)),
    (24.4, 7, .6, dict(balcony='glass', canopy=2.4, accent=DARK, win='slide', ww=2.5, parapet=.6)),
    (18.4, 1, .02, dict(awn=GOLD, brow=1, accent=GOLD, win='top', ww=2.2, parapet=1.3, plinth=TEAL)),
    (18.4, 2, 2.2, dict(pylon=3.0, wrap=1, bands=1, canopy=2.6, accent=CORAL, neon=(.2, .9, 1, 0), win='slide', ww=2.0, wh=1.4))]

def palm(seed, lod): # royal and coconut habits: ringed trunk, crownshaft, arched fronds with real leaflets
    r = random.Random(seed); p = Part(); H = (7.6, 9.4, 6.4)[seed % 3]; lean = (.25, .9, 1.5)[seed % 3]; ax = r.uniform(0, 6.28); ns = 10 if lod else 64; pts = []; n = 6 if lod else 12; prof = lambda t: .19 + .13 * math.exp(-t * 14) + (.035 * math.exp(-((t - .5) / .22) ** 2) if seed % 3 == 0 else 0) - .05 * t; vs = []
    for i in range(ns + 1):
        t = i / ns; c = Vector((cos(ax) * lean * t * t, sin(ax) * lean * t * t, H * t)); pts.append(c); q = prof(t) + (.020 if i % 2 else -.004)
        for k in range(n): a = k / n * 2 * PI; vs.append((c.x + q * cos(a), c.y + q * sin(a), c.z))
    p.add(vs, [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(ns) for k in range(n)], (.33, .29, .24, 0), MATTE, 0, True); T = pts[-1]
    p.lathe([(.16, -.1), (.2, .25), (.15, .8), (.06, 1.25)], (.16, .25, .07, 0) if seed % 3 == 0 else (.27, .2, .12, 0), n, T); nf = 17 if lod else 27
    for f in range(nf):
        az = f * 2.39996 + r.uniform(-.15, .15); lv = f / nf; el = 1.2 - lv * 1.85 + r.uniform(-.1, .1); L = r.uniform(2.5, 3.1); seg = 5 if lod else 9; pos = T + Vector((0, 0, .75 - lv * .45)); d = Vector((cos(az) * cos(el), sin(az) * cos(el), sin(el))); path = [pos.copy()]; side = Vector((-sin(az), cos(az), 0)); g = r.uniform(.13, .2) * 9 / seg
        for i in range(seg): d = (d + Vector((0, 0, -g * (1 + i / seg)))).normalized(); pos = pos + d * L / seg; path.append(pos.copy())
        col0 = (.085 + .05 * r.random(), .155 + .05 * r.random(), .035, 0) if lv < .84 else (.33, .23, .10, 0)
        if not lod: p.tube(path[:-1], .028, (.24, .26, .09, 0), 4, MATTE, .008)
        N = 10 if lod else 38
        for i in range(N):
            t = .1 + .9 * i / (N - 1); q = t * seg; a = min(int(q), seg - 1); c = path[a].lerp(path[a + 1], q - a); dr = (path[a + 1] - path[a]).normalized(); up = side.cross(dr).normalized(); up = up if up.z > 0 else -up; ll = (.62 * sin(PI * (.12 + .86 * t)) ** .7 + .06) * r.uniform(.9, 1.1); wd = (.062 if not lod else .19) * (1 if t < .85 else .7)
            for s in (-1, 1):
                out = (side * s * .8 + dr * .62 + up * .28).normalized(); m = c + out * ll * .55; e = c + out * ll + Vector((0, 0, -ll * .34)); w = dr * wd; k = r.uniform(.85, 1.15); col = (col0[0] * k, col0[1] * k, col0[2] * k, 0); nn = up
                p.add([c - w * .5, c + w * .5, m + w * .45 + up * .012, e, m - w * .45], [(0, 1, 2, 4), (4, 2, 3)] if s > 0 else [(1, 0, 4, 2), (2, 4, 3)], col, LEAF)
    if seed % 3 == 1 and not lod: [p.lathe([(0, -.13), (.09, -.08), (.12, 0), (.09, .09), (0, .13)], (.20, .19, .06, 0), 8, T + Vector((cos(k * 1.7) * .26, sin(k * 1.7) * .26, .1 - (k % 2) * .16))) for k in range(6)]
    return p

def lamp():
    p = Part(); p.lathe([(.2, 0), (.2, .12), (.13, .2), (.11, .7), (.07, .85), (.055, 4.6), (.08, 4.65), (.08, 4.8), (.02, 5.3), (0, 5.4)], (.06, .13, .13, 0), 14)
    for s in (-1, 1): p.tube([(0, 0, 4.3), (s * .3, 0, 4.75), (s * .72, 0, 4.88), (s * .95, 0, 4.7)], .032, (.06, .13, .13, 0), 8); p.lathe([(.17, .16), (.08, .22), (0, .24)], (.06, .13, .13, 0), 14, (s * .95, 0, 4.45)); p.lathe([(0, -.17), (.1, -.14), (.17, 0), (.165, .15), (0, .16)], (1, .74, .42, 0), 16, (s * .95, 0, 4.45), EMIT)
    p.lathe([(.075, 0), (.075, .3)], GOLD, 14, (0, 0, 2.6), METAL); return p
def bench():
    p = Part()
    for s in (-.8, .8): p.tube([(s, .3, 0), (s, .26, .42), (s, -.28, .42), (s, -.32, 0)], .03, DARK, 6, METAL); p.tube([(s, .26, .42), (s, .42, .92)], .03, DARK, 6, METAL)
    for k in range(4): p.box(0, -.24 + k * .15, .44, 2, .11, .04, WOOD, bev=.01)
    for k in range(3): p.box(0, .315 + k * .045, .56 + k * .14, 2, .035, .1, WOOD, bev=.01, rx=-.3)
    return p
def bin_(): p = Part(); p.lathe([(.26, .04), (.3, .1), (.31, .82), (.34, .86), (.34, .92), (.2, 1.0), (.2, .96), (.24, .9)], TEAL, 18); [p.lathe([(.318, 0), (.318, .03)], WHITE, 18, (0, 0, z)) for z in (.25, .7)]; return p
def hydrant(): p = Part(); p.lathe([(.17, 0), (.17, .06), (.11, .08), (.11, .5), (.15, .52), (.15, .57), (.11, .6), (.09, .72), (.03, .78), (.03, .84), (0, .85)], GOLD, 14); [p.lathe([(.055, 0), (.055, .18), (.07, .18), (.07, .22)], CORAL, 10, (0, 0, .42), axis=a) for a in 'XY']; return p
def meter(): p = Part(); p.lathe([(.05, 0), (.03, .05), (.03, 1.05)], STEEL, 8, mat=METAL); p.box(0, 0, 1.05, .2, .14, .26, (.14, .17, .2, 0), bev=.04); p.lathe([(.1, -.07), (.1, .07)], (.14, .17, .2, 0), 14, (0, 0, 1.33), axis='Y'); p.box(0, -.075, 1.28, .13, .01, .09, (.4, .5, .45, 0), GLASS, 0); return p
def signal(): # arm reaches over the road along -Y
    p = Part(); p.lathe([(.18, 0), (.14, .3), (.09, .5), (.07, 5.9), (0, 6)], (.07, .08, .08, 0), 12); p.tube([(0, 0, 5.6), (0, -2, 5.95), (0, -6.2, 6.05)], .055, (.07, .08, .08, 0), 8)
    for y in (-3.2, -6): p.box(0, y, 5.05, .3, .34, .98, (.07, .08, .08, 0), bev=.04); [p.lathe([(.11, -.02), (.11, .03)], c, 12, (-.155, y, 5.05 + z), EMIT, 'X') for z, c in ((.8, (.25, .02, .02, 0)), (.49, (.25, .14, .02, 0)), (.18, (.1, 1, .45, 0)))]; [p.box(-.22, y, 5.05 + z + .1, .18, .26, .02, (.07, .08, .08, 0), bev=0) for z in (.8, .49, .18)]
    return p
def table(): p = Part(); p.lathe([(.24, 0), (.22, .03), (.03, .05), (.03, .7), (.36, .71), (.37, .73), (.36, .745)], WHITE, 20); p.lathe([(.05, .745), (.06, .85), (.05, .86)], CORAL, 10, (.12, .05, 0)); p.lathe([(.035, .745), (.04, .87)], (.5, .6, .6, 0), 10, (-.12, -.08, 0)); return p
def chair():
    p = Part(); [p.tube([(sx * .2, sy * .2, 0), (sx * .19, sy * .18, .45)], .013, STEEL, 6, METAL) for sx in (-1, 1) for sy in (-1, 1)]; p.box(0, 0, .44, .43, .42, .035, TEAL, bev=.012); [p.tube([(s * .19, .18, .45), (s * .19, .25, .88)], .013, STEEL, 6, METAL) for s in (-1, 1)]; [p.box(0, .215 + k * .02, .58 + k * .1, .4, .018, .065, TEAL, bev=.006, rx=-.16) for k in range(3)]; return p
def parasol(c0, c1, R=1.45, H=2.35):
    p = Part(); p.lathe([(.26, 0), (.26, .08), (.05, .12), (.024, .14), (.024, H), (0, H + .06)], (.6, .56, .5, 0), 10)
    for i in range(8):
        a, b = i / 8 * 2 * PI, (i + 1) / 8 * 2 * PI; c = c0 if i % 2 else c1; m = (a + b) / 2; P = lambda t, r, z: (r * cos(t), r * sin(t), z); k = .955
        p.add([(0, 0, H), P(a, R * .55, H - .2), P(m, R * .55 * k, H - .22), P(b, R * .55, H - .2), P(a, R, H - .52), P(m, R * k, H - .56), P(b, R, H - .52), P(a, R, H - .7), P(m, R * k, H - .74), P(b, R, H - .7)], [(0, 1, 2), (0, 2, 3), (1, 4, 5, 2), (2, 5, 6, 3), (4, 7, 8, 5), (5, 8, 9, 6)], c, LEAF); p.tube([(0, 0, H - .06), P(a, R * .55, H - .22), P(a, R, H - .54)], .008, STEEL, 4, METAL)
    return p
def lounger(): p = Part(); p.box(0, -.35, .26, .6, 1.3, .07, WHITE, bev=.02); p.box(0, .52, .42, .6, .75, .07, WHITE, bev=.02, rx=.65); p.box(0, .56, .52, .4, .22, .08, CORAL, bev=.03, rx=.65); [p.box(x, y, 0, .05, .05, .28, WOOD, bev=0) for x in (-.25, .25) for y in (-.9, .2)]; return p
def tower(): # beach guard hut
    p = Part(); [p.box(x, y, -1, .14, .14, 3.1, WOOD, bev=.01) for x in (-1.2, 1.2) for y in (-1.1, 1.1)]; [p.tube([(x, -1.1, .1), (x, 1.1, 1.7)], .045, WOOD, 6) for x in (-1.2, 1.2)]; [p.box(-1.8 + k * .3, 0, 2.06, .28, 3.6, .06, (.5, .36, .22, 0), bev=.01) for k in range(13)]
    p.box(0, .2, 2.12, 2.4, 2.2, 1.05, ROSE); [p.box(x, y, 3.17, .16, .16, .85, WHITE) for x in (-1.12, 1.12) for y in (-.82, 1.22)]; p.quad((-1.1, -.86, 3.17), (1.1, -.86, 3.17), (1.1, -.86, 4.0), (-1.1, -.86, 4.0), (.05, .07, .08, 0), GLASS); p.box(0, 1.25, 3.17, 2.2, .06, .85, ROSE)
    for k in range(5): p.box(0, .2, 4.02 + k * .1, 3.3 - k * .5, 3.1 - k * .5, .12, GOLD if k % 2 else WHITE, bev=.03)
    for a, b in (((-1.75, -1.7), (1.75, -1.7)), ((-1.75, -1.7), (-1.75, 1.7)), ((1.75, -1.7), (1.75, 1.7))): [p.tube([(*a, z), (*b, z)], .03, WHITE, 6) for z in (2.55, 3.0)]; p.tube([(*a, 2.1), (*a, 3.05)], .035, WHITE, 6)
    [p.box(0, -1.9 - k * .36, 1.9 - k * .3, 1, .3, .05, WOOD, bev=.01) for k in range(9)]; [p.tube([(s * .52, -1.8, 2.05), (s * .52, -5, -.7)], .05, WOOD, 6) for s in (-1, 1)]; p.tube([(1.1, 1.1, 4.4), (1.1, 1.1, 6.2)], .025, WHITE, 6); p.quad((1.1, 1.1, 5.6), (2.0, 1.2, 5.55), (2.0, 1.2, 6.1), (1.1, 1.1, 6.15), CORAL, LEAF); return p
def planter():
    p = Part(); p.box(0, 0, 0, 2.2, .9, .52, (.62, .58, .52, 0), bev=.05); p.box(0, 0, .46, 2, .7, .08, (.07, .05, .035, 0), bev=0); r = random.Random(4)
    for cx in (-.65, .05, .7):
        for k in range(22): a = k * 2.4; e = 1.35 - k * .045; L = r.uniform(.5, .75); d = Vector((cos(a) * cos(e), sin(a) * cos(e), sin(e))); s = Vector((-sin(a), cos(a), 0)) * .045; b = Vector((cx, 0, .52)); m = b + d * L * .5; t = b + d * L - Vector((0, 0, .08)); c = (.12 + r.random() * .06, .24, .10, 0); p.add([b - s * .6, b + s * .6, m + s, t, m - s], [(0, 1, 2, 4), (4, 2, 3)], c, LEAF)
    return p
def cone(): p = Part(); p.box(0, 0, 0, .36, .36, .035, (.8, .16, .02, 0), bev=.01); p.lathe([(.13, .03), (.085, .32)], (.8, .16, .02, 0), 14); p.lathe([(.087, .3), (.062, .46)], WHITE, 14); p.lathe([(.062, .46), (.028, .7), (.0, .71)], (.8, .16, .02, 0), 14); return p
def barrier():
    p = Part(); [p.box(x, y, 0, .07, .07, 1.05, WHITE, bev=.008, rx=s) for x in (-1.1, 1.1) for y, s in ((-.2, -.2), (.2, .2))]
    for z in (.42, .78): [p.box(-1.05 + k * .3, 0, z, .3, .05, .22, (.8, .1, .05, 0) if k % 2 else WHITE, bev=0) for k in range(8)]
    [p.lathe([(.08, 0), (.08, .1), (0, .14)], (1, .45, .05, 0), 10, (x, 0, 1.03), EMIT) for x in (-1.05, 1.05)]; return p
def shelter(): p = Part(); [p.box(x, y, 0, .08, .08, 2.45, STEEL, METAL, .01) for x in (-1.9, 1.9) for y in (-.6, .6)]; p.box(0, 0, 2.45, 4.3, 1.8, .14, TEAL, bev=.05); p.quad((-1.86, .62, .3), (1.86, .62, .3), (1.86, .62, 2.3), (-1.86, .62, 2.3), (.3, .42, .42, 0), GLASS); p.box(0, .35, .44, 2.8, .4, .06, WOOD, bev=.015); p.box(-1.4, .35, 0, .08, .3, .44, STEEL, METAL, 0); p.box(1.4, .35, 0, .08, .3, .44, STEEL, METAL, 0); return p
def news(): p = Part(); [p.box(x, 0, .12, .46, .42, .95, c, bev=.03) for x, c in ((-.5, CORAL), (0, TEAL), (.5, GOLD))]; [p.quad((x - .16, -.215, .62), (x + .16, -.215, .62), (x + .16, -.215, .95), (x - .16, -.215, .95), (.4, .42, .42, 0), GLASS) for x in (-.5, 0, .5)]; p.box(0, 0, 0, 1.4, .3, .12, DARK, bev=.01); return p
def balus(): # 3 m of sea wall
    p = Part(); p.box(0, 0, 0, 3, .5, .42, CONC, bev=.03); p.box(0, 0, .95, 3, .34, .13, (.68, .62, .54, 0), bev=.04); p.box(-1.35, 0, .42, .3, .36, .53, (.68, .62, .54, 0), bev=.03); [p.lathe([(.09, 0), (.09, .06), (.05, .1), (.095, .24), (.05, .42), (.08, .47), (.08, .53)], (.68, .62, .54, 0), 10, (-.95 + k * .38, 0, .42)) for k in range(6)]; return p
def transporter(): # parked car carrier, tail ramp down: a launch pad. Rear is -X
    p = Part(); p.box(7.6, 0, .55, 2.3, 2.5, 2.3, TEAL, bev=.18); p.quad((8.76, 1.1, 1.75), (8.76, -1.1, 1.75), (8.76, -1.0, 2.6), (8.76, 1.0, 2.6), (.05, .07, .08, 0), GLASS); p.box(8.72, 0, .7, .12, 1.8, .6, DARK, bev=.02); [p.lathe([(.12, 0), (.12, .06)], (1, .85, .6, 0), 12, (8.76, y, 1.0), EMIT, 'X') for y in (-1.05, 1.05)]; [p.quad((7.0, s * 1.255, 1.75), (8.4, s * 1.255, 1.75), (8.3, s * 1.255, 2.6), (7.0, s * 1.255, 2.6)) if False else p.box(7.7, s * 1.25, 1.75, 1.2, .03, .75, (.05, .07, .08, 0), GLASS, 0) for s in (-1, 1)]
    for x in (7.7, -1.2, 1.3, 2.6): [p.lathe([(.26, -.15), (.48, -.16), (.5, -.1), (.5, .1), (.48, .16), (.26, .15)], (.03, .03, .03, 0), 20, (x, y, .5), axis='Y') for y in (-1.05, 1.05)]; [p.lathe([(.27, -.1), (.27, .1)], STEEL, 14, (x, y, .5), METAL, 'Y') for y in (-1.08, 1.08)]
    p.box(1.7, 0, .75, 9.6, .9, .25, DARK, bev=.03); n = 12
    for s in (-1, 1): # two running boards, 0 to 1.75 m over 11 m
        P = [(-9.2, 0.0), (-3, .95), (0, 1.38), (3.4, 1.72), (6.2, 1.8)]
        for (x0, z0), (x1, z1) in zip(P, P[1:]): L = math.hypot(x1 - x0, z1 - z0); p.box((x0 + x1) / 2, s * .78, (z0 + z1) / 2 - .06, L + .03, 1.0, .1, (.55, .5, .1, 0), METAL, .01, ry=-math.atan2(z1 - z0, x1 - x0)); p.box((x0 + x1) / 2, s * 1.3, (z0 + z1) / 2 - .05, L + .03, .06, .22, CORAL, bev=.01, ry=-math.atan2(z1 - z0, x1 - x0))
        [p.box(x, s * 1.25, .75, .1, .1, h, CORAL, bev=.01) for x, h in ((-2.5, .3), (0, .6), (3, .95), (6, 1.05))]
    [p.box(-9 + k * .55, 0, .0 + max(0, (k * .55) * .153) - .02, .06, 2.5, .05, STEEL, METAL, 0) for k in range(12)]; return p
def leaf_(): # one half of the lifting bridge, hinge at x=0, 26 m long, deck top at z=0, 17 m wide
    p = Part(); [p.box(1.3 + k * 2.6, 0, -.16, 2.58, 14.4, .16, (.20, .20, .21, 0), METAL, .01) for k in range(10)]; [p.box(13, y, -1.5, 26, .28, 1.35, (.10, .22, .24, 0), bev=.03) for y in (-6, -2, 2, 6)]; [p.box(1.3 + k * 2.6, 0, -.9, .16, 14, .6, (.10, .22, .24, 0), bev=0) for k in range(10)]
    for s in (-1, 1): p.box(13, s * 7.5, -.05, 26, .9, .2, CONC, bev=.03); [p.tube([(0, s * 7.8, z), (26, s * 7.8, z)], .035, WHITE, 6) for z in (.55, .85, 1.12)]; [p.box(k * 2.0, s * 7.8, .1, .07, .07, 1.05, WHITE, bev=0) for k in range(14)]
    [p.box(25.6 - k * .0, -7 + k * 1.0, .005, .5, .98, .012, GOLD if k % 2 else DARK, bev=0) for k in range(15)]; return p
def house(): # bridge keeper's tower
    p = Part(); F = Facade(p, 4.4, 4.4, 1.4); F.sw(-F.U, F.U, -3, 7, -.3, 0, TINT, step=1.5); [F.sw(-F.U, F.U, z, z + .1, 0, .06, TEAL, bev=0) for z in (3.0, 3.25, 3.5)]; F.sw(-F.U, F.U, 6.9, 7.1, 0, .5, WHITE, bev=.05, step=1); F.pane(-F.U, F.U, 7.1, 8.9, -.1); [F.sw(u - .05, u + .05, 7.1, 8.9, -.12, .0, DARK, bev=0) for u in np.arange(-F.U, F.U, 1.1)]; F.sw(-F.U, F.U, 8.9, 9.2, -.3, .8, WHITE, bev=.08, step=1); F.cap(9.2, .7, WHITE); F.cap(7.1, 0, WHITE); p.lathe([(.9, 9.2), (.8, 9.6), (.1, 10.2), (.05, 12.6), (0, 12.7)], CORAL, 20, (0, 2.2, 0)); p.lathe([(0, 12.6), (.12, 12.7), (0, 12.85)], (1, .1, .08, 0), 10, (0, 2.2, 0), EMIT); p.box(0, -.02, 0, 1.1, .1, 2.2, TEAL); return p
def gate(): # striped barrier arm, hinge at origin, along -Y
    p = Part(); p.box(0, 0, 0, .5, .5, 1.15, (.16, .18, .19, 0), bev=.04); [p.box(0, -.3 - k * .7, .95, .09, .7, .13, (.8, .08, .05, 0) if k % 2 else WHITE, bev=0) for k in range(10)]; [p.lathe([(.05, -.03), (.05, .05)], (1, .12, .08, 0), 8, (-.06, -1.3 - k * 1.8, 1.02), EMIT, 'X') for k in range(4)]; return p
def hull(L, B, D, n=16, m=7, col=WHITE):
    vs = []; fs = []
    for i in range(n + 1):
        t = i / n; b = B * (1 - max(0, (t - .45) / .55) ** 2.2) * (.82 + .18 * min(1, t * 4)); dk = D * (1 + .35 * t * t)
        for j in range(m + 1): a = j / m * PI; vs.append((-L / 2 + L * t + .12 * L * max(0, t - .6) * (1 - sin(a)), b * -cos(a) * (abs(cos(a)) ** .2 if abs(cos(a)) > 1e-6 else 0), dk - (dk + D * .55 * (1 - t ** 4)) * sin(a) ** .8))
    for i in range(n):
        for j in range(m): a = i * (m + 1) + j; fs.append((a, a + 1, a + m + 2, a + m + 1))
    fs += [tuple(range(m, -1, -1)), tuple(x for i in range(n + 1) for x in [i * (m + 1)]) + tuple((n - i) * (m + 1) + m for i in range(n + 1))]; return vs, fs, col
def sail():
    p = Part(); vs, fs, c = hull(9, 1.35, .9); p.add(vs, fs, c, MATTE, 0, True); p.box(-.6, 0, .95, 3, 1.5, .45, WHITE, bev=.12); p.tube([(.6, 0, .9), (.6, 0, 12)], .06, STEEL, 8, METAL); p.tube([(.6, 0, 1.9), (-3.9, 0, 1.8)], .05, STEEL, 6, METAL); n = 8
    for a, b in (((.5, 2.0, 11.7), (-3.8, 1.9)), ((4.8, 1.3, 11.0), (.9, 1.6))):
        vs = []; fs = []
        for i in range(n + 1):
            t = i / n; z = a[1] + (a[2] - a[1]) * t; x0 = a[0] + ((.55 - a[0]) * t if a[0] > 1 else 0); x1 = b[0] + (x0 - b[0]) * t ** 1.15
            for j in range(5): s = j / 4; vs.append((x0 + (x1 - x0) * s, .75 * sin(PI * s) * (1 - t) * .8, z + (b[1] - a[1]) * s * (1 - t)))
        for i in range(n):
            for j in range(4): q = i * 5 + j; fs.append((q, q + 1, q + 6, q + 5))
        p.add(vs, fs, (.85, .78, .66, 0), LEAF, 0, True)
    return p
def yacht(): p = Part(); vs, fs, c = hull(24, 2.9, 2.1); p.add(vs, fs, c, MATTE, 0, True); [p.box(x, 0, z, w, d, h, WHITE, bev=.25) for x, z, w, d, h in ((-2, 2.2, 13, 4.4, 1.6), (-3, 4.2, 9, 3.8, 1.5), (-3.4, 5.9, 5, 3.4, .16))]; [p.box(x, 0, z, w, d, h, (.05, .07, .08, 0), GLASS, .1) for x, z, w, d, h in ((-2, 2.75, 12.4, 4.44, .7), (-3, 4.75, 8.6, 3.84, .65))]; p.tube([(-4, 0, 6), (-4.8, 0, 8.2)], .08, WHITE, 6); p.box(0, 0, 1.75, 23, 5.4, .08, WOOD, bev=0) if False else None; return p
def hirise(k): # far towers: slabs and glass only
    p = Part(); w, d, n = ((22, 16, 24), (16, 16, 34), (34, 14, 17))[k]
    for f in range(n): q = 1 - (.28 * max(0, f - n * .7) / (n * .3) if k == 1 else 0); p.box(0, d / 2, f * 3.3, w * q, d * q, 2.4, (.05, .07, .08, 0), GLASS, 0); p.box(0, d / 2, f * 3.3 + 2.35, w * q + .9, d * q + .9, .95, TINT, bev=0)
    p.box(0, d / 2, n * 3.3, w * .4, d * .5, 4, TINT, bev=0); return p
def billboard(): p = Part(); [p.tube([(x, .5, 0), (x, .2, 3.2)], .06, DARK, 6, METAL) for x in (-3, -1, 1, 3)]; p.box(0, 0, 1.2, 8, .22, 3.1, DARK, bev=.03); [p.tube([(x, 0, 4.3), (x, -.8, 4.6), (x, -.9, 4.5)], .025, DARK, 5, METAL) for x in (-2.5, 0, 2.5)]; return p
# ---------- street life ----------
def ball(p, x, y, z, a, b, c, col, mat=MATTE, n=12, m=7, rz=0, ry=0):
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y'); vs = [M @ Vector((a * sin(PI * j / m) * cos(2 * PI * i / n), b * sin(PI * j / m) * sin(2 * PI * i / n), c * cos(PI * j / m))) for j in range(m + 1) for i in range(n)]
    p.add(vs, [((j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n, j * n + i) for j in range(m) for i in range(n)], col, mat, 0, True)
def sheet(p, a, b, c, d, col, sag=0, n=6): # cloth hanging from the edge a-b down to d-c
    a, b, c, d = map(Vector, (a, b, c, d)); nn = (b - a).cross(d - a).normalized(); vs = [a.lerp(b, i / n).lerp(d.lerp(c, i / n), j / 4) + nn * sag * sin(i / n * PI * 3 + j) * j / 4 for j in range(5) for i in range(n + 1)]
    fs = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(4) for i in range(n)]; p.add(vs, fs, col, MATTE, 0, True); p.add([v - nn * .004 for v in vs], [f[::-1] for f in fs], col, MATTE, 0, True)
def scooter(): # step-through scooter: curved leg shield, swelling rear cowls, headlamp in the bars
    p = Part(); BLK = (.03, .03, .03, 0); CHR = (.7, .7, .7, 0)
    for x in (-.60, .62): p.lathe([(.13, -.045), (.205, -.05), (.235, -.03), (.24, 0), (.235, .03), (.205, .05), (.13, .045)], BLK, 24, (x, 0, .24), axis='Y'); p.lathe([(.0, -.04), (.13, -.03), (.13, .03), (.0, .04)], CHR, 18, (x, 0, .24), METAL, 'Y', caps=False)
    for s in (-1, 1): ball(p, -.52, s * .15, .46, .40, .11, .20, TINT, n=20, m=10)
    ball(p, -.50, 0, .52, .42, .15, .16, TINT, n=20, m=10); ball(p, -.88, 0, .50, .10, .13, .15, TINT, n=14); ball(p, .62, 0, .43, .21, .095, .12, TINT, n=16)
    vs = []; C = [(.34, .27, .30), (.42, .23, .32), (.475, .45, .33), (.44, .72, .29), (.40, .93, .17)]
    for x, z, w in C: vs += [Vector((x - .07 * abs(t) ** 1.8, t * w, z)) for t in (-1, -.7, -.35, 0, .35, .7, 1)]
    fs = [(j * 7 + i, j * 7 + i + 1, (j + 1) * 7 + i + 1, (j + 1) * 7 + i) for j in range(4) for i in range(6)]; p.add(vs, fs, TINT, MATTE, 0, True); p.add([v - Vector((.025, 0, 0)) for v in vs], [f[::-1] for f in fs], TINT, MATTE, 0, True)
    p.box(.08, 0, .225, .62, .40, .045, TINT, bev=.02); p.box(.08, 0, .272, .50, .28, .012, (.06, .06, .06, 0), bev=0); ball(p, -.42, 0, .735, .24, .135, .062, (.10, .045, .03, 0), n=18); ball(p, -.72, 0, .745, .17, .12, .058, (.10, .045, .03, 0), n=18)
    p.tube([(.62, 0, .30), (.42, 0, .92), (.39, 0, 1.0)], .035, TINT, 10); ball(p, .41, 0, 1.0, .10, .10, .085, TINT, n=16); p.lathe([(.075, 0), (.08, .02), (.06, .035), (0, .04)], (1, .92, .75, 0), 18, (.475, 0, 1.0), GLASS, 'X'); p.tube([(.30, -.34, 1.03), (.38, -.12, 1.03), (.38, .12, 1.03), (.30, .34, 1.03)], .016, CHR, 8, METAL)
    for s in (-1, 1): p.tube([(.30, s * .33, 1.03), (.27, s * .42, 1.02)], .021, BLK, 8); p.tube([(.38, s * .16, 1.04), (.36, s * .24, 1.24)], .006, CHR, 5, METAL); p.lathe([(.055, -.006), (.06, .006), (0, .012)], CHR, 14, (.355, s * .245, 1.27), METAL, 'X')
    p.box(-.955, 0, .56, .03, .08, .06, (.55, .02, .02, 0), GLASS, .01); p.box(-.95, 0, .36, .012, .17, .13, WHITE, bev=0); p.tube([(-.35, -.12, .19), (-.70, -.16, .20), (-.92, -.17, .24)], .035, CHR, 10, METAL); p.tube([(-.05, -.12, .22), (-.12, -.22, .02)], .012, BLK, 6); p.box(-.86, 0, .70, .22, .22, .02, CHR, METAL, .005); return p
def aboard():
    p = Part(); [p.box(0, s * .17, .02, .58, .025, 1.0, WOOD, bev=.006, rx=s * .17) for s in (-1, 1)]; p.box(0, -.186, .16, .48, .012, .74, (.035, .06, .05, 0), bev=0, rx=-.17); r = random.Random(3)
    for k in range(5): p.box(r.uniform(-.04, .04), -.262 + k * .026, .76 - k * .13, .34 * r.uniform(.6, 1), .004, .03, (.75, .72, .62, 0) if k else (.85, .45, .12, 0), bev=0, rx=-.17)
    return p
def crates():
    p = Part(); r = random.Random(5)
    def crate(x, y, z, fruit, tilt=0):
        for a in (-1, 1): [p.box(x, y + a * .18, z + .05 + k * .085, .52, .014, .065, (.42, .27, .14, 0), bev=.004) for k in range(3)]; [p.box(x + a * .26, y, z + .05 + k * .085, .014, .36, .065, (.42, .27, .14, 0), bev=.004) for k in range(3)]
        p.box(x, y, z + .02, .52, .36, .015, (.36, .23, .12, 0), bev=0)
        if fruit: [ball(p, x - .2 + (i % 6) * .08 + r.uniform(-.01, .01), y - .12 + (i // 6) * .08, z + .27 + r.uniform(-.02, .03), .044, .044, .042, tuple(c * r.uniform(.85, 1.1) for c in fruit[:3]) + (0,), n=6, m=4) for i in range(24)]
    O, L, A, T = (.80, .30, .03, 0), (.80, .62, .08, 0), (.55, .05, .03, 0), (.16, .34, .06, 0); crate(-.3, 0, 0, None); crate(-.3, 0, .30, O); crate(.28, .02, 0, None); crate(.28, .02, .30, L); crate(.85, 0, 0, A); crate(-.88, .02, 0, T); crate(-.02, .42, 0, None); crate(-.02, .42, .3, None); crate(-.02, .42, .6, A); return p
def postbox(): p = Part(); R = (.52, .025, .02, 0); p.lathe([(.27, 0), (.27, .12), (.23, .15), (.23, 1.28), (.28, 1.30), (.29, 1.36), (.24, 1.43), (.10, 1.48), (0, 1.49)], R, 28); p.box(0, -.225, 1.05, .24, .03, .035, DARK, bev=.004); p.box(0, -.232, .62, .22, .012, .28, WHITE, bev=0); p.lathe([(.27, 0), (.27, .11)], DARK, 28); return p
def phone():
    p = Part(); C = (.06, .26, .28, 0); [p.box(x, y, 0, .07, .07, 2.25, C, bev=.01) for x in (-.43, .43) for y in (-.43, .43)]; p.box(0, 0, 2.2, 1.0, 1.0, .22, C, bev=.03); p.box(0, -.505, 2.24, .8, .012, .13, WHITE, bev=0); p.box(0, 0, 0, .95, .95, .06, CONC, bev=.01)
    for x in (-.43, .43): p.quad((x, -.4, .35), (x, .4, .35), (x, .4, 2.2), (x, -.4, 2.2), (.3, .4, .4, 0), GLASS); [p.box(x, 0, z, .03, .8, .03, C, bev=0) for z in (.33, .95, 1.57)]
    p.quad((.4, .43, .35), (-.4, .43, .35), (-.4, .43, 2.2), (.4, .43, 2.2), (.3, .4, .4, 0), GLASS); p.box(0, .36, .95, .42, .12, .62, (.10, .10, .11, 0), METAL, .015); p.box(-.12, .28, 1.12, .07, .06, .26, DARK, bev=.02); p.tube([(-.12, .27, 1.1), (-.16, .2, .8), (0, .24, .72), (.1, .3, .95)], .012, STEEL, 6, METAL); [p.box(.06 + i * .045, .295, 1.22 - j * .045, .03, .01, .03, STEEL, METAL, 0) for i in range(3) for j in range(4)]; return p
def vend():
    p = Part(); p.box(0, 0, .06, .95, .75, 1.78, (.55, .035, .03, 0), bev=.03); p.box(-.10, -.38, .55, .62, .02, 1.1, (.05, .06, .07, 0), bev=0); r = random.Random(9); D = [(.70, .08, .05, 0), (.80, .55, .06, 0), (.05, .35, .20, 0), (.10, .25, .60, 0), (.75, .72, .66, 0)]
    for j in range(5):
        p.box(-.10, -.392, .60 + j * .205, .60, .03, .012, STEEL, METAL, 0); [p.lathe([(.028, 0), (.032, .02), (.032, .12), (.022, .145)], D[(i + j * 2) % 5], 8, (-.35 + i * .083, -.40, .612 + j * .205)) for i in range(7)]
    p.box(-.10, -.39, 1.66, .62, .02, .12, (1, .85, .6, 0), EMIT, 0); p.box(.36, -.385, .95, .14, .02, .42, DARK, bev=.004); p.box(-.1, -.385, .22, .5, .02, .18, DARK, bev=.006); return p
def bike(p, x, y, yaw, col, lean=.06):
    M = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(lean, 4, 'X'); T = lambda *q: M @ Vector(q); BLK = (.03, .03, .03, 0)
    for w in (-.52, .52): ring = [T(w + .33 * cos(a / 20 * 2 * PI), 0, .34 + .33 * sin(a / 20 * 2 * PI)) for a in range(21)]; p.tube(ring, .017, BLK, 5); ring = [T(w + .30 * cos(a / 20 * 2 * PI), 0, .34 + .30 * sin(a / 20 * 2 * PI)) for a in range(21)]; p.tube(ring, .007, STEEL, 4, METAL); [p.tube([T(w + .3 * cos(a / 5 * PI), 0, .34 + .3 * sin(a / 5 * PI)), T(w - .3 * cos(a / 5 * PI), 0, .34 - .3 * sin(a / 5 * PI))], .0035, STEEL, 3, METAL) for a in range(5)]
    for a, b in (((-.52, 0, .34), (-.22, 0, .82)), ((-.52, 0, .34), (-.06, 0, .30)), ((-.06, 0, .30), (-.24, 0, .92)), ((-.06, 0, .30), (.34, 0, .78)), ((-.22, 0, .82), (.33, 0, .84)), ((.30, 0, .94), (.52, 0, .34))): p.tube([T(*a), T(*b)], .016, col, 6)
    p.tube([T(.18, -.27, .98), T(.32, -.2, 1.0), T(.31, 0, .96), T(.32, .2, 1.0), T(.18, .27, .98)], .012, STEEL, 6, METAL); q = T(-.26, 0, .95); ball(p, q.x, q.y, q.z, .13, .065, .035, (.10, .05, .03, 0), n=8, m=5, rz=yaw)
def bikes(): p = Part(); [p.tube([(x, -.28, 0), (x, -.28, .55), (x, 0, .68), (x, .28, .55), (x, .28, 0)], .022, STEEL, 8, METAL) for x in (-.9, 0, .9)]; bike(p, -.62, .02, 1.5, (.60, .10, .06, 0)); bike(p, .22, 0, 1.64, (.08, .32, .34, 0), -.05); bike(p, 1.12, .02, 1.52, (.72, .60, .20, 0)); return p
def wash(): # a line of laundry between two posts
    p = Part(); r = random.Random(2); [p.tube([(x, 0, 0), (x, 0, 2.5)], .035, WOOD, 6) for x in (-2.8, 2.8)]; Z = lambda x: 2.42 - .16 * (1 - (x / 2.8) ** 2); p.tube([(x * .4 - 2.8, 0, Z(x * .4 - 2.8)) for x in range(15)], .006, WHITE, 4); x = -2.45; C = [(.70, .10, .08, 0), (.80, .78, .72, 0), (.10, .30, .42, 0), (.82, .55, .16, 0), (.80, .78, .72, 0), (.45, .60, .55, 0)]; k = 0
    while x < 2.3:
        w, h = r.choice([(.45, .62), (.9, .85), (.35, .75), (.62, .5), (.5, .6)]); c = C[k % 6]; k += 1; sheet(p, (x, 0, Z(x)), (x + w, 0, Z(x + w)), (x + w - .02, .05, Z(x + w) - h), (x + .02, .04, Z(x) - h), c, .05)
        if h > .58 and w < .6: sheet(p, (x - .14, 0, Z(x) - .03), (x + .02, 0, Z(x)), (x + .02, .03, Z(x) - .2), (x - .16, .03, Z(x) - .24), c, .01, 3); sheet(p, (x + w - .02, 0, Z(x + w)), (x + w + .14, 0, Z(x + w) - .03), (x + w + .16, .03, Z(x + w) - .24), (x + w - .02, .03, Z(x + w) - .2), c, .01, 3)
        x += w + r.uniform(.1, .22)
    return p
def tyres(): p = Part(); r = random.Random(4); [p.lathe([(.18, -.09), (.29, -.10), (.33, -.07), (.33, .07), (.29, .10), (.18, .09), (.17, 0)], (.028, .028, .03, 0), 22, (x + r.uniform(-.03, .03), y + r.uniform(-.03, .03), .1 + k * .2), caps=False) for x, y, n in ((0, 0, 5), (.72, .06, 3), (.36, -.55, 2)) for k in range(n)]; return p
def cart(): # ice-cream cart under a striped canopy
    p = Part(); P = (.80, .46, .48, 0); p.box(0, 0, .42, 1.35, .72, .62, CREAM, bev=.05); p.box(0, 0, .86, 1.39, .76, .07, P, bev=.02); p.box(0, 0, 1.04, 1.42, .80, .05, STEEL, METAL, .01); [p.lathe([(.11, 0), (.11, .05), (.03, .09), (0, .1)], STEEL, 16, (x, .05, 1.09), METAL) for x in (-.42, -.14, .14, .42)]
    for x in (-.45, .45): p.lathe([(.27, -.03), (.30, -.02), (.30, .02), (.27, .03)], (.04, .04, .04, 0), 24, (x, -.40, .30), axis='Y', caps=False); [p.box(x, -.40, .30 - .28, .56, .02, .03, STEEL, METAL, 0) if False else p.tube([(x + .27 * cos(a / 4 * PI), -.40, .30 + .27 * sin(a / 4 * PI)), (x - .27 * cos(a / 4 * PI), -.40, .30 - .27 * sin(a / 4 * PI))], .010, WHITE, 5) for a in range(4)]
    [p.tube([(x, y, 1.05), (x, y, 2.1)], .018, WHITE, 6) for x in (-.62, .62) for y in (-.32, .32)]
    for k in range(10): x0, x1 = -.85 + k * .17, -.85 + (k + 1) * .17; c = P if k % 2 else WHITE; p.add([(x0, -.62, 2.04), (x1, -.62, 2.04), (x1, 0, 2.30), (x0, 0, 2.30), (x1, .62, 2.04), (x0, .62, 2.04), (x0, -.62, 1.88), (x1, -.62, 1.88)], [(0, 1, 2, 3), (3, 2, 4, 5), (6, 7, 1, 0)], c); p.add([(x0, -.62, 2.03), (x1, -.62, 2.03), (x1, 0, 2.29), (x0, 0, 2.29), (x1, .62, 2.03), (x0, .62, 2.03)], [(3, 2, 1, 0), (5, 4, 2, 3)], c)
    ball(p, 0, -.38, .74, .11, .02, .11, (.60, .30, .12, 0)); p.lathe([(.0, -.22), (.075, 0)], (.62, .36, .14, 0), 12, (0, -.40, .72)); [ball(p, x, -.40, z, .062, .05, .058, c) for x, z, c in ((-.035, .77, P), (.04, .77, CREAM), (0, .85, (.22, .10, .05, 0)))]; return p
def boards(): # surfboards standing in a rack
    p = Part(); [p.box(0, y, z, 2.3, .05, .07, WOOD, bev=.01) for y, z in ((.12, .35), (.20, 1.35))]; [p.box(x, .16, 0, .07, .35, 1.45, WOOD, bev=.01) for x in (-1.1, 1.1)]; C = [(.80, .22, .10, 0), (.82, .80, .72, 0), (.06, .40, .42, 0), (.85, .62, .12, 0), (.82, .80, .72, 0), (.15, .28, .50, 0)]
    for k in range(6):
        x = -.92 + k * .37; H = 2.1 + .22 * (k % 3); vs = []; n = 14
        for i in range(n + 1): t = i / n; w = .235 * (sin(PI * min(1, t * .93 + .07)) ** .55) * (1 - .25 * t); z = .03 + H * t; y = .02 - .10 * t + .10 * t ** 5; vs += [Vector((x - w, y, z)), Vector((x, y - .035, z)), Vector((x + w, y, z)), Vector((x, y + .035, z))]
        for q in range(4): p.add([vs[i * 4 + e] for i in range(n + 1) for e in (q, (q + 1) % 4)], [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(n)], C[k], MATTE, 0, True)
        p.box(x, -.075, .5 + .2 * (k % 2), .30, .006, .16, C[(k + 2) % 6], bev=0, rx=.05)
    return p
def flowers():
    p = Part(); r = random.Random(8); C = [(.75, .10, .16, 0), (.85, .60, .08, 0), (.80, .74, .70, 0), (.55, .16, .48, 0), (.85, .32, .10, 0)]; [p.box(0, -.25 + j * .3, 0, 1.7, .28, .12 + j * .24, WOOD, bev=.01) for j in range(3)]
    for j in range(3):
        for i in range(5):
            x, y, z = -.66 + i * .33, -.25 + j * .3, .12 + j * .24; p.lathe([(.085, 0), (.12, .26), (.105, .26), (.08, .02)], STEEL, 12, (x, y, z), METAL); c = C[(i * 2 + j) % 5]
            for k in range(16): a = k * 2.4; q = .13 * math.sqrt(k / 16); h = .44 + .10 * r.random() - q * .6; e = Vector((x + cos(a) * q, y + sin(a) * q, z + h)); p.tube([(x + cos(a) * q * .3, y + sin(a) * q * .3, z + .2), e], .004, (.07, .20, .04, 0), 3, LEAF); ball(p, e.x, e.y, e.z, .036, .036, .028, tuple(v * r.uniform(.8, 1.15) for v in c[:3]) + (0,), n=6, m=4)
    return p
def kiosk():
    p = Part(); p.box(0, .1, 0, 2.6, 1.5, 2.45, (.07, .24, .20, 0), bev=.03); p.box(0, -.66, 1.0, 2.2, .03, 1.15, (.04, .04, .04, 0), bev=0); p.box(0, -.80, .92, 2.35, .42, .06, WOOD, bev=.01); r = random.Random(6); D = [(.72, .12, .08, 0), (.80, .74, .62, 0), (.08, .30, .42, 0), (.82, .56, .10, 0), (.50, .14, .30, 0), (.14, .40, .28, 0)]
    for j in range(3): [p.box(-.98 + i * .218, -.69 + j * .002, 1.06 + j * .36, .185, .012, .28, D[(i * 5 + j * 2 + (i // 3)) % 6], bev=0, rx=-.08) for i in range(10)]
    for i in range(9): [p.box(-1.0 + i * .25, -.82, .985 + k * .012, .20, .27, .01, D[(i + k) % 6] if k == 3 else CREAM, bev=0) for k in range(4)]
    for k in range(12): x0, x1 = -1.38 + k * .23, -1.38 + (k + 1) * .23; c = (.07, .28, .24, 0) if k % 2 else CREAM; p.add([(x0, -.66, 2.42), (x1, -.66, 2.42), (x1, -1.50, 2.12), (x0, -1.50, 2.12), (x1, -1.50, 1.98), (x0, -1.50, 1.98)], [(3, 2, 1, 0), (5, 4, 2, 3), (0, 1, 2, 3), (3, 2, 4, 5)], c)
    p.box(0, .1, 2.45, 2.75, 1.65, .10, CREAM, bev=.03); p.box(0, -.68, 2.50, 1.7, .05, .34, CREAM, bev=.02); [p.box(-.62 + i * .21, -.712, 2.58, .13, .01, .18, CORAL, bev=0) for i in range(7)]; [p.box(s * 1.32, -.1, .5, .02, .9, 1.4, D[1 + (s > 0)], bev=0) for s in (-1, 1)]; return p
def rubbish(): p = Part(); r = random.Random(12); [ball(p, x, y, z, a, a * .9, a * .85, (.03, .035, .04, 0) if k % 3 else (.10, .16, .12, 0), n=12, m=7, rz=k) for k, (x, y, z, a) in enumerate(((-.4, 0, .26, .32), (.15, .06, .28, .34), (-.1, .1, .62, .27), (.55, -.05, .22, .27)))]; p.box(1.0, 0, 0, .5, .42, .42, (.40, .28, .16, 0), bev=.01, rz=.2); p.box(1.02, .02, .42, .38, .34, .28, (.44, .31, .18, 0), bev=.01, rz=-.15); return p
def jetty(): # 12 m of plank pier on piles, deck top at z=0
    p = Part(); r = random.Random(7); [p.box(-6 + .15 + i * .24, 0, -.05, .215, 1.7, .05, tuple(c * r.uniform(.75, 1.15) for c in (.36, .28, .20)) + (0,), bev=0) for i in range(50)]; [p.box(0, y, -.22, 12, .12, .17, (.22, .16, .11, 0), bev=0) for y in (-.7, .7)]
    for i in range(5): [p.lathe([(.12, -3.2), (.12, .75 if s < 0 else .02), (.10, .80 if s < 0 else .04), (0, .82 if s < 0 else .05)], (.20, .15, .11, 0), 10, (-5.6 + i * 2.8, s * .82, 0)) for s in (-1, 1)]
    return p
def launch(): # a small open motorboat
    p = Part(); vs, fs, c = hull(5.6, .95, .75, col=WHITE); p.add(vs, fs, c, MATTE, 0, True); p.box(-.3, 0, .30, 4.2, 1.5, .03, WOOD, bev=0); p.box(.7, 0, .33, .5, 1.3, .55, TEAL, bev=.05); p.quad((1.0, -.62, .9), (1.0, .62, .9), (.72, .58, 1.28), (.72, -.58, 1.28), (.3, .4, .4, 0), GLASS); [p.box(x, 0, .33, .42, 1.35, .22, CORAL, bev=.05) for x in (-.5, -1.5)]; p.box(-2.75, 0, .25, .32, .36, .75, DARK, bev=.05); return p
def hirise2(k): # two more habits for the skyline: a stepped slab with a coloured spine, a rounded tower ringed by balconies
    p = Part(); r = random.Random(40 + k)
    if k == 0:
        for w, d, z0, z1 in ((22, 13, 0, 46), (16, 12, 46, 60), (9, 10, 60, 68)): p.box(0, 0, z0, w, d, z1 - z0, (.60, .55, .48, 0), bev=0); [p.box(x, 0, z0 + .4, .45, d + .5, z1 - z0, (.72, .68, .60, 0), bev=0) for x in [-w / 2 + i * w / round(w / 2.2) for i in range(round(w / 2.2) + 1)]]; [p.box(0, 0, z + 1.0, w + .06, d + .06, 1.7, (.08, .12, .14, 0), GLASS, 0) for z in [z0 + f * 3.1 for f in range(int((z1 - z0) / 3.1))]]
        p.box(-3, -6.6, 0, 3.2, 1.2, 72, CORAL, bev=0); p.tube([(-3, -6.6, 72), (-3, -6.6, 84)], .16, STEEL, 5)
    else:
        n = 20; R = 8.5; p.lathe([(R - .9, 0), (R - .9, 58), (R - 3, 60), (0, 60.5)], (.10, .15, .18, 0), n, mat=GLASS)
        for f in range(18): z = 3 + f * 3.1; g = 1 + .10 * sin(f * .8); p.lathe([(R * .8, z), (R * g, z), (R * g, z + .9), (R * g - .12, z + .9), (R * g - .12, z + .28), (R * .8, z + .28)], (.74, .72, .66, 0), n, caps=False)
        [p.box(cos(a) * (R - .6), sin(a) * (R - .6), 0, .6, .6, 59, (.66, .62, .56, 0), bev=0) for a in (0, PI / 2, PI, 1.5 * PI)]; p.lathe([(3, 60), (3, 64), (0, 64.4)], (.60, .58, .54, 0), 12)
    return p
def wheel(): # axis along Y, face towards -Y
    p = Part(); R = .335; p.lathe([(.222, -.095), (.262, -.112), (.305, -.11), (.326, -.094), (.335, -.066), (.335, -.045), (.328, -.041), (.328, -.032), (.335, -.028), (.335, -.006), (.328, -.003), (.328, .003), (.335, .006), (.335, .028), (.328, .032), (.328, .041), (.335, .045), (.335, .066), (.326, .094), (.305, .11), (.222, .095)], (.012, .012, .013, 0), 44, axis='y', caps=False)
    p.lathe([(.205, .09), (.2, 0), (.205, -.07), (.218, -.092), (.232, -.1), (.236, -.092), (.236, .09)], (.60, .61, .62, 0), 44, axis='y', caps=False, mat=METAL)
    for i in range(10): # paired spokes, dished
        a = (i // 2) / 5 * 2 * PI + (.12 if i % 2 else -.12); b = (i // 2) / 5 * 2 * PI + (.20 if i % 2 else -.20); P0 = Vector((.05 * cos(a), -.062, .05 * sin(a))); P1 = Vector((.135 * cos(a), -.078, .135 * sin(a))); P2 = Vector((.212 * cos(b), -.088, .212 * sin(b))); t = Vector((-sin(a), 0, cos(a)))
        vs = []; [vs.extend([q - t * w, q + t * w, q + t * w * .7 + Vector((0, .035, 0)), q - t * w * .7 + Vector((0, .035, 0))]) for q, w in ((P0, .02), (P1, .0125), (P2, .013))]; p.add(vs, [(o + k, o + (k + 1) % 4, o + 4 + (k + 1) % 4, o + 4 + k)[::-1] for o in (0, 4) for k in range(4)], (.60, .61, .62, 0), METAL, .004)
    p.lathe([(.062, -.03), (.062, -.066), (.045, -.08), (.03, -.084), (0, -.084)][::-1], (.60, .61, .62, 0), 24, axis='y', caps=False, mat=METAL); [p.lathe([(.007, -.0), (.007, -.012), (0, -.014)][::-1], (.2, .2, .2, 0), 8, (.045 * cos(k * 1.2566), -.07, .045 * sin(k * 1.2566)), METAL, 'y') for k in range(5)]
    p.lathe([(.165, .0), (.165, -.018), (.075, -.018), (.075, -.035), (.06, -.035)][::-1], (.30, .29, .28, 0), 40, axis='y', caps=False, mat=METAL); p.lathe([(.0, .08), (.2, .08)], (.02, .02, .02, 0), 20, axis='y', caps=False); return p

ITEMS = {}
for i, (w, fl, r, o) in enumerate(BLD): ITEMS[f'b{i}'] = lambda i=i, w=w, fl=fl, r=r, o=o: building(i + 3, w, fl, r, o, 0); ITEMS[f'b{i}l'] = lambda i=i, w=w, fl=fl, r=r, o=o: building(i + 3, w, fl, r, o, 1)
for i in range(3): ITEMS[f'palm{i}'] = lambda i=i: palm(i, 0); ITEMS[f'palm{i}l'] = lambda i=i: palm(i, 1); ITEMS[f'tower{i}'] = lambda i=i: hirise(i)
ITEMS.update(lamp=lamp, bench=bench, bin=bin_, hydrant=hydrant, meter=meter, signal=signal, table=table, chair=chair, parasolA=lambda: parasol(CORAL, WHITE), parasolB=lambda: parasol(TEAL, CREAM), parasolC=lambda: parasol(GOLD, WHITE, 1.25, 2.1), lounger=lounger, hut=tower, planter=planter, cone=cone, barrier=barrier, shelter=shelter, news=news, moped=scooter, aboard=aboard, crates=crates, postbox=postbox, phone=phone, vend=vend, bikes=bikes, wash=wash, tyres=tyres, cart=cart, boards=boards, flowers=flowers, kiosk=kiosk, rubbish=rubbish, jetty=jetty, launch=launch, tower3=lambda: hirise2(0), tower4=lambda: hirise2(1), balus=balus, transporter=transporter, bascule=leaf_, house=house, gate=gate, sail=sail, yacht=yacht, billboard=billboard, wheel=wheel)

exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bay.py')).read()) # the bay's far models join the list
# ---------- Blender side ----------
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 192; sc.cycles.max_bounces = 5; sc.cycles.use_denoising = False
try:
    pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices(); [setattr(d, 'use', d.type == 'METAL') for d in pr.devices]; sc.cycles.device = 'GPU'
except Exception as e: print('GPU unavailable', e)
def mat(n, node):
    m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial'); d = t.nodes.new('ShaderNodeBsdfDiffuse'); t.links.new(d.outputs[0], o.inputs[0]); a = t.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'col'; t.links.new(a.outputs[0], d.inputs[0])
    if node == 'dark': t.links.remove(d.inputs[0].links[0]); d.inputs[0].default_value = (.12, .12, .12, 1)
    return m
MATS = [mat('matte', 0), mat('glass', 'dark'), mat('metal', 0), mat('leaf', 0), mat('emit', 'dark')]
def flat(n, c): m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial'); d = t.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (*c, 1); t.links.new(d.outputs[0], o.inputs[0]); return m
ROAD, WALK, NEIGH = flat('road', (.09, .09, .1)), flat('walk', (.38, .34, .3)), flat('neigh', (.55, .45, .4))
def plane(n, x0, x1, y0, y1, z, m): me = bpy.data.meshes.new(n); me.from_pydata([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [], [(0, 1, 2, 3)]); me.materials.append(m); ob = bpy.data.objects.new(n, me); sc.collection.objects.link(ob); return ob
def block(n, x, w, h): me = bpy.data.meshes.new(n); X0, X1 = x - w / 2, x + w / 2; me.from_pydata([(X0, 0, 0), (X1, 0, 0), (X1, 13, 0), (X0, 13, 0), (X0, 0, h), (X1, 0, h), (X1, 13, h), (X0, 13, h)], [], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)]); me.materials.append(NEIGH); ob = bpy.data.objects.new(n, me); sc.collection.objects.link(ob); return ob
world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True; bg = world.node_tree.nodes.get('Background') or world.node_tree.nodes.new('ShaderNodeBackground')
nt = world.node_tree; wo = next((n for n in nt.nodes if n.type == 'OUTPUT_WORLD'), None) or nt.nodes.new('ShaderNodeOutputWorld'); nt.links.new(bg.outputs[0], wo.inputs[0])
# the evening sky as a gradient: warm around the sun, blue overhead
tc = nt.nodes.new('ShaderNodeTexCoord'); sx = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'], sx.inputs[0]); rp = nt.nodes.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].position = 0; rp.color_ramp.elements[0].color = (.62, .47, .42, 1); rp.color_ramp.elements[1].position = .7; rp.color_ramp.elements[1].color = (.16, .24, .42, 1); nt.links.new(sx.outputs[2], rp.inputs[0])
dt = nt.nodes.new('ShaderNodeVectorMath'); dt.operation = 'DOT_PRODUCT'; S = Vector((.9, -.4, .235)).normalized(); dt.inputs[1].default_value = S; nt.links.new(tc.outputs['Generated'], dt.inputs[0]); r2 = nt.nodes.new('ShaderNodeValToRGB'); r2.color_ramp.elements[0].position = .2; r2.color_ramp.elements[0].color = (0, 0, 0, 1); r2.color_ramp.elements[1].position = 1; r2.color_ramp.elements[1].color = (1, .62, .3, 1); nt.links.new(dt.outputs['Value'], r2.inputs[0]); ad = nt.nodes.new('ShaderNodeMixRGB'); ad.blend_type = 'ADD'; ad.inputs[0].default_value = 1; nt.links.new(rp.outputs[0], ad.inputs[1]); nt.links.new(r2.outputs[0], ad.inputs[2]); nt.links.new(ad.outputs[0], bg.inputs[0])
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 6.5; sun.color = (1, .386, .117); sun.angle = .02; so = bpy.data.objects.new('sun', sun); so.rotation_euler = S.to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(so)

def realise(name, p):
    ob = None
    for bev in (True, False):
        idx = [i for i, b in enumerate(p.b) if bool(b) == bev]
        if not idx: continue
        me = bpy.data.meshes.new(name); used = sorted({v for i in idx for v in p.f[i]}); mp = {v: k for k, v in enumerate(used)}; me.from_pydata([p.v[v] for v in used], [], [[mp[v] for v in p.f[i]] for i in idx]); [me.materials.append(m) for m in MATS]
        me.polygons.foreach_set('material_index', [p.m[i] for i in idx]); me.polygons.foreach_set('use_smooth', [p.sm[i] or bev for i in idx]); ca = me.color_attributes.new('col', 'FLOAT_COLOR', 'CORNER'); flatc = []
        for i in idx: flatc += [c for _ in p.f[i] for c in p.c[i]]
        ca.data.foreach_set('color', flatc); q = bpy.data.objects.new(name, me); sc.collection.objects.link(q); bpy.context.view_layer.objects.active = q; [setattr(o, 'select_set', None) if False else o.select_set(o == q) for o in sc.objects]
        if bev: m = q.modifiers.new('b', 'BEVEL'); m.width = max(p.b[i] for i in idx) if len({p.b[i] for i in idx}) == 1 else sorted(p.b[i] for i in idx)[len(idx) // 2]; m.segments = 1 if name[0] == 'b' and name[1].isdigit() else 2; m.limit_method = 'ANGLE'; m.angle_limit = .6; m.harden_normals = True; m.use_clamp_overlap = True; bpy.ops.object.modifier_apply(modifier='b')
        if ob: ob.select_set(True); q.select_set(True); bpy.context.view_layer.objects.active = ob; bpy.ops.object.join()
        else: ob = q
    me = ob.data; m = ob.modifiers.new('t', 'TRIANGULATE'); m.keep_custom_normals = True; bpy.context.view_layer.objects.active = ob; bpy.ops.object.modifier_apply(modifier='t'); return ob
def bake(ob, direct_sky):
    me = ob.data; n = 'sky' if direct_sky else 'bounce'; a = me.color_attributes.new(n, 'FLOAT_COLOR', 'CORNER'); me.color_attributes.active_color = a; [o.select_set(o == ob) for o in sc.objects]; bpy.context.view_layer.objects.active = ob; bg.inputs[1].default_value = 1 if direct_sky else 0; so.hide_render = direct_sky
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'} if direct_sky else {'INDIRECT'}, target='VERTEX_COLORS'); o = np.empty(len(a.data) * 4, np.float32); me.color_attributes[n].data.foreach_get('color', o); return o.reshape(-1, 4)[:, :3]
names = [n for n in ITEMS if not ONLY or n in ONLY]; info = {}
for name in names:
    p = ITEMS[name](); isb = name[0] == 'b' and name[1].isdigit(); ob = realise(name, p); env = [plane('road', -200, 200, -80, -6.5, -.12, ROAD), plane('walk', -200, 200, -6.5, 60, -.005, WALK)] if name not in ('sail', 'yacht', 'bascule', 'wheel', 'jetty', 'launch', 'yferry', 'yship', 'ypylon', 'yspan', 'ypier', 'ypontoon', 'ybath') else []
    if isb: W, H = BLD[int(name[1])][0], 14; env += [block('n0', -W / 2 - 9.6, 18, H), block('n1', W / 2 + 9.6, 18, H - 3)]
    if name[:5] == 'tower': env = []
    if name[0] == 'y': sc.cycles.samples = 64; env = [plane('walk', -300, 300, -300, 300, -.01, WALK)] if env else []
    L = bake(ob, True) + bake(ob, False); me = ob.data; nl = len(me.loops); vi = np.empty(nl, np.int32); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)[vi]; no = np.empty(nl * 3, np.float32); me.corner_normals.foreach_get('vector', no); no = no.reshape(-1, 3); col = np.empty(nl * 4, np.float32); me.color_attributes['col'].data.foreach_get('color', col); col = col.reshape(-1, 4); mi = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('material_index', mi)
    if L.mean() < .06: L = np.clip(.26 + .12 * no[:, 2:3], .1, .5) * np.array([[1.05, .82, .76]], np.float32) # rods a few millimetres thick shade themselves in the bake: give them open light
    if name in ('ycrane', 'ybath', 'yship', 'ypylon'): L = np.maximum(L, np.array([[.27, .21, .20]], np.float32) * (1 + .25 * no[:, 2:3])) # thin steel in open air
    np.savez(os.path.join(OUT, name + '.npz'), co=co, no=no, col=col, light=L, mat=mi); print('ITEM', name, len(mi), 'tris', 'light', L.mean(0).round(3), flush=True)
    [bpy.data.objects.remove(o, do_unlink=True) for o in [ob] + env]

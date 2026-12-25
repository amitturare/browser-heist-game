# The bay: small, light models seen from far off or from the air. Read by street.py, which bakes them like everything else.
def wins(p, x0, x1, z, n, y, w=1.0, h=1.4, side=0, shut=None): # a row of windows on the face at y (side 0: front/back) or at x (side 1)
    for i in range(n):
        u = x0 + (x1 - x0) * (i + .5) / n; s = 1 if y > 0 else -1; e = y + s * .04
        q = lambda a, b: ((a, e, b) if not side else (e, a, b)); L = [q(u - w / 2, z), q(u + w / 2, z), q(u + w / 2, z + h), q(u - w / 2, z + h)]
        if (s > 0) != bool(side): L.reverse()
        p.quad(*L, (.05, .06, .07, 0), GLASS)
        if shut:
            for k in (-1, 1): a = u + k * (w / 2 + .26); L = [q(a - .24, z), q(a + .24, z), q(a + .24, z + h), q(a - .24, z + h)]; L.reverse() if (s > 0) != bool(side) else None; p.quad(*L, shut)
def hip(p, x, y, z, w, d, h, over=.5, col=TERRA): # hipped tile roof
    w2, d2 = w / 2 + over, d / 2 + over; r = max(0, w2 - d2); vs = [(x - w2, y - d2, z), (x + w2, y - d2, z), (x + w2, y + d2, z), (x - w2, y + d2, z), (x - r, y, z + h), (x + r, y, z + h)]
    if r < .05: p.add(vs[:5], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (3, 2, 1, 0)], col)
    else: p.add(vs, [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4), (3, 2, 1, 0)], col)
def gable(p, x, y, z, w, d, h, over=.4, col=TERRA): w2, d2 = w / 2 + over, d / 2 + over; p.add([(x - w2, y - d2, z), (x + w2, y - d2, z), (x + w2, y + d2, z), (x - w2, y + d2, z), (x - w2, y, z + h), (x + w2, y, z + h)], [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4), (3, 2, 1, 0)], col)
SH = [(.10, .24, .20, 0), (.12, .22, .34, 0), (.35, .16, .10, 0)]
def villa0(): p = Part(); p.box(0, 0, 0, 11, 9, 6.4, TINT, bev=0); hip(p, 0, 0, 6.4, 11, 9, 2.3); p.box(0, -5.3, 0, 5.4, 1.9, 3.0, TINT, bev=0); p.box(0, -5.3, 3.0, 5.8, 2.2, .16, WHITE, bev=0); [wins(p, -5, 5, z, 4, s * 4.5, shut=SH[0]) for z in (.9, 4.0) for s in (-1, 1)]; [wins(p, -4, 4, z, 3, s * 5.5, side=1, shut=SH[0]) for z in (.9, 4.0) for s in (-1, 1)]; p.box(3.2, 1.6, 7.0, .8, .8, 2.0, TINT, bev=0); return p
def villa1(): # white cubes with a roof terrace and a pool
    p = Part(); p.box(0, 0, 0, 12, 8.5, 3.3, TINT, bev=0); p.box(-2, .8, 3.3, 7, 6.2, 3.1, WHITE, bev=0); p.box(-2, .8, 6.4, 7.5, 6.7, .25, WHITE, bev=0); p.box(-2.8, 1.6, 6.6, 2.4, 2.4, 1.9, WHITE, bev=0); wins(p, -5.6, 5.6, .5, 3, -4.25, 2.8, 2.3); wins(p, -5, 1, 3.7, 2, -2.3, 2.4, 2.2); wins(p, -5.6, 5.6, .9, 4, 4.25); wins(p, -4, 4, .9, 3, 6, side=1); wins(p, -4, 4, .9, 3, -6, side=1)
    p.box(1, -8.6, 0, 11, 6.6, .22, (.62, .52, .42, 0), bev=0); p.quad((-2, -10.6, .24), (4.4, -10.6, .24), (4.4, -7.0, .24), (-2, -7.0, .24), (.04, .33, .40, 0), METAL); [p.box(x, -5.3, 0, .16, .16, 2.7, WOOD, bev=0) for x in (-5, -1.5, 2, 5.4)]; [p.box(.2, y, 2.7, 11.4, .12, .14, WOOD, bev=0) for y in (-4.5, -5.0, -5.5)]; return p
def villa2(): # two wings under low gables
    p = Part(); p.box(-2, 1.5, 0, 13, 7, 3.4, TINT, bev=0); gable(p, -2, 1.5, 3.4, 13, 7, 1.7); p.box(4.2, -3, 0, 6, 9, 6.2, TINT, bev=0); hip(p, 4.2, -3, 6.2, 6, 9, 1.9); wins(p, -8, 1, .8, 4, -2, shut=SH[1]); wins(p, 1.6, 6.8, .8, 2, -7.5, shut=SH[1]); wins(p, 1.6, 6.8, 3.9, 2, -7.5, shut=SH[1]); wins(p, -7, 1, .8, 3, 7.2, side=1); wins(p, -7, 1, 3.9, 3, 7.2, side=1); wins(p, -8, 4, .8, 5, 5); return p
def terrace(): # joined town houses, each its own height
    p = Part()
    for i, (h, w) in enumerate(((9.4, 7), (7.2, 6), (10.6, 7.5))): x = (-7, -.4, 6.4)[i]; c = (TINT, (.80, .70, .52, 0), TINT)[i]; p.box(x, 0, 0, w, 10, h, c, bev=0); gable(p, x, 0, h, w, 10, 1.6, .3) if i != 1 else p.box(x, 0, h, w, 10, .7, WHITE, bev=0); [wins(p, x - w / 2, x + w / 2, z, 2, s * 5, .9, 1.5, shut=SH[i]) for z in [.7 + 3.1 * k for k in range(int(h / 3.1))] for s in (-1, 1)]
    return p
def palazzina(): # four floors, long balconies, a tiled attic
    p = Part(); p.box(0, 0, 0, 17, 13, 13.2, TINT, bev=0); hip(p, 0, 0, 13.2, 17, 13, 2.2, .9)
    for f in range(4): z = f * 3.3; [wins(p, -8, 8, z + .6, 5, s * 6.5, 1.3, 2.0, shut=SH[2]) for s in (-1, 1)]; [wins(p, -6, 6, z + .9, 3, s * 8.5, side=1, shut=SH[2]) for s in (-1, 1)]; [p.box(0, s * 7.1, z - .1, 15, 1.2, .18, WHITE, bev=0) or p.box(0, s * 7.65, z + .85, 15, .07, .08, DARK, bev=0) for s in (-1, 1) if f]
    return p
def slab(): # eight-floor holiday flats
    p = Part(); p.box(0, 0, 0, 26, 12, 3.4, CREAM, bev=0)
    for f in range(8): z = 3.4 + f * 3.1; p.box(0, .6, z, 25, 10.2, 2.3, (.05, .07, .08, 0), GLASS, 0); p.box(0, 0, z + 2.3, 26, 12.6, .8, TINT, bev=0)
    [p.box(x, .6, 3.4, .5, 11, 24.8, WHITE, bev=0) for x in (-13, -4.4, 4.4, 13)]; p.box(3, 2, 28.2, 6, 5, 2.8, TINT, bev=0); return p
def shed(): # quayside warehouse, saw-tooth roof
    p = Part(); p.box(0, 0, 0, 42, 20, 6.5, TINT, bev=0)
    for i in range(6): x = -21 + 7 * i; p.add([(x, -10, 6.5), (x + 7, -10, 6.5), (x + 7, 10, 6.5), (x, 10, 6.5), (x, -10, 9.4), (x, 10, 9.4)], [(0, 1, 4), (2, 3, 5), (1, 2, 5, 4)], (.36, .37, .38, 0)); p.add([(x, -10, 6.5), (x, 10, 6.5), (x, 10, 9.4), (x, -10, 9.4)], [(1, 0, 3, 2)], (.05, .07, .08, 0), GLASS)
    [p.box(x, -10.1, 0, 4.5, .3, 4.6, (.12, .25, .28, 0), bev=0) for x in (-14, -4, 6, 15)]; return p
def church(): # nave, dome and a free-standing bell tower
    p = Part(); p.box(0, 0, 0, 13, 26, 11, CREAM, bev=0); p.add([(-7, -13.4, 11), (7, -13.4, 11), (7, 13.4, 11), (-7, 13.4, 11), (0, -13.4, 14.6), (0, 13.4, 14.6)], [(0, 1, 4), (2, 3, 5), (1, 2, 5, 4), (3, 0, 4, 5)], TERRA); p.box(0, 11, 0, 20, 9, 11.4, CREAM, bev=0); p.lathe([(5.2, 11.4), (5.2, 15.4), (5.5, 15.5)], CREAM, 16, (0, 11, 0), caps=False); p.lathe([(5.4 * cos(a * PI / 16), 15.5 + 5.6 * sin(a * PI / 16)) for a in range(9)], (.20, .36, .33, 0), 16, (0, 11, 0)); p.lathe([(.7, 20.8), (.7, 22.6), (.1, 24.4)], CREAM, 8, (0, 11, 0))
    p.lathe([(1.5, 0), (1.5, .1)], (.05, .06, .07, 0), 20, (0, -13.1, 8), GLASS, 'Y'); p.box(0, -13.1, 0, 2.6, .3, 4.6, WOOD, bev=0); p.box(13, -6, 0, 5.4, 5.4, 30, TINT, bev=0)
    for s in range(4): a = s * PI / 2; [p.box(13 + 2.72 * cos(a) - k * sin(a), -6 + 2.72 * sin(a) + k * cos(a), 23, .9 if s % 2 else .12, .12 if s % 2 else .9, 4.2, (.03, .03, .035, 0), bev=0) for k in (-1.1, 1.1)]
    p.box(13, -6, 30, 6.2, 6.2, .7, WHITE, bev=0); p.lathe([(4.0, 30.7), (.1, 41)], TERRA, 4, (13, -6, 0)); return p
def fort(): # round bastion with a square keep, on the hill
    p = Part(); STO = (.44, .36, .27, 0); p.lathe([(24, -6), (22, 0), (21, 9), (21.6, 9.2), (21.6, 10.6), (20.4, 10.6), (20.4, 8.4), (0, 8.4)], STO, 40, caps=False)
    for i in range(30): a = i / 30 * 2 * PI; p.box(21 * cos(a), 21 * sin(a), 10.6, 1.1, 2.1, 1.2, STO, bev=0, rz=a)
    p.box(3, 2, 8.4, 13, 11, 13, STO, bev=0); [p.box(3 + x * 6.5, 2 + y * 5.5, 8.4, 3.6, 3.6, 17, STO, bev=0) or p.lathe([(2.9, 25.4), (.1, 29)], TERRA, 4, (3 + x * 6.5, 2 + y * 5.5, 0)) for x in (-1, 1) for y in (-1, 1)]; wins(p, -3, 9, 14, 3, -3.5, 1.1, 2.0); return p
def lighthouse(): p = Part(); p.lathe([(4.2, 0), (4.2, 1), (2.9, 1.2), (2.0, 21), (3.0, 21.6), (3.0, 22)], WHITE, 18); [p.lathe([(r0, z0), (r1, z0 + 3.6)], (.62, .08, .05, 0), 18, caps=False) for r0, r1, z0 in ((2.76, 2.60, 4.5), (2.42, 2.27, 11.7))]; p.lathe([(1.35, 22), (1.35, 24.6)], (1, .82, .5, 0), 12, mat=EMIT); p.lathe([(1.9, 24.6), (.2, 26.6)], (.62, .08, .05, 0), 14); p.box(8, 0, 0, 9, 6.5, 3.6, WHITE, bev=0); hip(p, 8, 0, 3.6, 9, 6.5, 1.8); return p
def crane(): # ship-to-shore gantry
    p = Part(); C = TINT; [p.tube([(x, y, 0), (x * .9, y * .9, 36)], .7, C, 4) for x in (-9, 9) for y in (-8, 8)]; [p.box(0, y, z, 19, 1.2, 1.6, C, bev=0) for y in (-7.6, 7.6) for z in (12, 34)]; [p.box(x, 0, 34, 1.2, 16, 1.6, C, bev=0) for x in (-8.4, 8.4)]; p.box(0, -20, 36, 4.2, 74, 2.0, C, bev=0); [p.tube([(x, 5, 36), (0, 3, 56)], .5, C, 4) for x in (-7, 7)]; [p.tube([(0, 3, 56), (0, y, 38)], .22, C, 4) for y in (-52, -30, 16)]; p.box(0, 12, 38, 7, 9, 4.5, WHITE, bev=0); p.box(0, -26, 31, 3.2, 3.2, 3, WHITE, bev=0); return p
def ferry(): p = Part(); vs, fs, c = hull(92, 8.6, 6.4, 22, 7); p.add(vs, fs, c, MATTE, 0, True); [p.box(x, 0, z, w, d, 2.7, WHITE, bev=0) or p.box(x, 0, z + .8, w - .8, d + .12, 1.1, (.05, .07, .08, 0), GLASS, 0) for x, z, w, d in ((-4, 6.4, 70, 15.6), (-5, 9.1, 64, 14.6), (-8, 11.8, 52, 13), (9, 14.5, 13, 14.8))]; p.lathe([(2.6, 14.5), (2.2, 21.5), (2.3, 21.6)], CORAL, 12, (-22, 0, 0)); p.box(-4, 0, 5.6, 88, 17.4, .5, (.05, .22, .30, 0), bev=0); return p
def ship(): # container ship
    p = Part(); vs, fs, c = hull(170, 13.5, 11, 20, 7, (.10, .13, .20, 0)); p.add(vs, fs, c, MATTE, 0, True); p.box(-62, 0, 11, 12, 24, 22, WHITE, bev=0); [p.box(-62, 0, z, 12.2, 22, 1.2, (.05, .07, .08, 0), GLASS, 0) for z in (15, 19, 23, 28.5)]; p.lathe([(2.4, 33), (2.2, 38)], CORAL, 10, (-66, 0, 0)); r = random.Random(5); K = [(.45, .10, .07, 0), (.08, .22, .34, 0), (.55, .36, .10, 0), (.10, .28, .20, 0), (.52, .50, .46, 0), (.34, .14, .10, 0)]
    for b in range(9):
        for k in range(5): h = r.randint(2, 5) * 2.6; p.box(-46 + b * 13.2, -9.8 + k * 4.9, 11, 12.2, 4.7, h, K[r.randrange(6)], bev=0); p.box(-46 + b * 13.2, -9.8 + k * 4.9, 11 + h, 12.2, 4.7, 2.6, K[r.randrange(6)], bev=0)
    return p
def pylon(): # cable-stayed main tower: two leaning legs that meet, a fan of cables either way. Deck level is z = 0, bridge runs along X
    p = Part(); [p.add([(x * w0, y * 12 + o0, -22) for w0, o0 in ((1.6, -1.4), (1.6, 1.4)) for x in (-1, 1)] + [(x * 1.2, y * 1.0 + o0, 74) for o0 in (-.9, .9) for x in (-1, 1)], [(0, 1, 5, 4), (3, 2, 6, 7), (1, 3, 7, 5), (2, 0, 4, 6), (4, 5, 7, 6)], WHITE) for y in (-1, 1)]; p.box(0, 0, 60, 2.6, 4.6, 26, WHITE, bev=0); p.box(0, 0, -4, 3, 21, 2.4, WHITE, bev=0)
    for s in (-1, 1):
        for y in (-1, 1): [p.tube([(0, y * 1.6, 82 - k * 2.6), (s * (118 - k * 11.4), y * 8.4, 1.0)], .24, (.80, .80, .78, 0), 3) for k in range(10)]
    return p
def span(): # 40 m of deck with kerbs, rails and lamps
    p = Part(); p.box(0, 0, -1.6, 40.2, 17.6, 1.5, CONC, bev=0); p.quad((-20.1, -7.9, .02), (20.1, -7.9, .02), (20.1, 7.9, .02), (-20.1, 7.9, .02), (.10, .10, .11, 0)); [p.box(0, y, -.1, 40.2, .35, 1.0, WHITE, bev=0) for y in (-8.5, 8.5, 0)]; [p.quad((x - 1.6, y - .09, .04), (x + 1.6, y - .09, .04), (x + 1.6, y + .09, .04), (x - 1.6, y + .09, .04), WHITE) for x in (-15, -5, 5, 15) for y in (-4.1, 4.1)]; [p.tube([(x, 0, .8), (x, 0, 8.6)], .10, DARK, 4) or p.box(x, 0, 8.5, .22, 4.6, .16, DARK, bev=0) for x in (-10, 10)]; return p
def pier_(): p = Part(); [p.box(0, y, -1, 2.0, 2.4, 1, CONC, bev=0) for y in (-5.4, 5.4)]; return p # one metre high, stretched to length
def dot(): p = Part(); p.box(0, 0, .30, 4.3, 1.75, .62, TINT, bev=0); p.add([(-1.9, -.8, .92), (1.0, -.8, .92), (1.0, .8, .92), (-1.9, .8, .92), (-1.4, -.65, 1.42), (.35, -.65, 1.42), (.35, .65, 1.42), (-1.4, .65, 1.42)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], (.05, .07, .08, 0), GLASS); p.quad((-1.4, -.65, 1.43), (.35, -.65, 1.43), (.35, .65, 1.43), (-1.4, .65, 1.43), TINT); [p.box(x, 0, 0, .62, 1.8, .6, (.02, .02, .02, 0), bev=0) for x in (-1.3, 1.35)]; return p
def lorry(): p = Part(); p.box(-1.2, 0, .8, 7.4, 2.4, 2.7, TINT, bev=0); p.box(3.7, 0, .5, 2.0, 2.3, 2.3, WHITE, bev=0); p.box(3.9, 0, 1.6, 1.7, 2.34, .8, (.05, .07, .08, 0), GLASS, 0); [p.box(x, 0, 0, .9, 2.3, .9, (.02, .02, .02, 0), bev=0) for x in (-3.6, -2.4, 3.4)]; return p
def pontoon(): # floating walkway with boats either side
    p = Part(); p.box(0, 0, .35, 64, 2.4, .35, WOOD, bev=0); r = random.Random(8)
    for i in range(12):
        for s in (-1, 1):
            if r.random() < .12: continue
            x = -29 + i * 5.2; L = r.uniform(7, 12); y = s * (1.9 + L / 2); w = L * .15; c = WHITE if r.random() < .93 else [(.06, .16, .30, 0), CORAL, TEAL][r.randrange(3)]; e = y + s * L / 2; b = y - s * L / 2
            p.add([(x - w, b, 1.1), (x + w, b, 1.1), (x + w, y + s * L * .2, 1.25), (x, e, 1.5), (x - w, y + s * L * .2, 1.25), (x - w * .7, b, 0), (x + w * .7, b, 0), (x, y + s * L * .4, 0)], [(0, 1, 2, 3, 4) if s > 0 else (4, 3, 2, 1, 0), (1, 0, 5, 6) if s > 0 else (6, 5, 0, 1), (2, 1, 6, 7) if s > 0 else (7, 6, 1, 2), (3, 2, 7) if s > 0 else (7, 2, 3), (4, 3, 7) if s > 0 else (7, 3, 4), (0, 4, 7, 5) if s > 0 else (5, 7, 4, 0)], c)
            if r.random() < .55: p.tube([(x, y, 1.2), (x, y, 1.2 + L * 1.25)], .05, WHITE, 3); p.box(x, y - s * 1, 1.25, .22, L * .4, .22, (.10, .20, .34, 0), bev=0)
            else: p.box(x, y - s * L * .1, 1.2, w * 1.3, L * .34, 1.1, WHITE, bev=0); p.box(x, y - s * L * .1, 1.55, w * 1.34, L * .30, .45, (.05, .07, .08, 0), GLASS, 0)
    return p
def blob(p, x, y, z, a, b, c, col, seed, n=9, m=5): r = random.Random(seed); vs = [(x, y, z - c)] + [(x + a * sin(j / m * PI) * cos(i / n * 2 * PI + j * .35) * r.uniform(.84, 1.14), y + b * sin(j / m * PI) * sin(i / n * 2 * PI + j * .35) * r.uniform(.84, 1.14), z - c * cos(j / m * PI) * r.uniform(.86, 1.12)) for j in range(1, m) for i in range(n)] + [(x, y, z + c)]; T = len(vs) - 1; p.add(vs, [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)] + [(1 + j * n + i, 1 + j * n + (i + 1) % n, 1 + (j + 1) * n + (i + 1) % n, 1 + (j + 1) * n + i) for j in range(m - 2) for i in range(n)] + [(1 + (m - 2) * n + i, 1 + (m - 2) * n + (i + 1) % n, T) for i in range(n)], col, LEAF, 0, True)
BARK = (.20, .12, .07, 0); LF = lambda g: (.055 * g, .105 * g, .030 * g, 1)
def stonepine(): p = Part(); p.tube([(0, 0, 0), (.3, .1, 4), (.1, .2, 8.2)], .32, BARK, 5, r1=.2); blob(p, 0, 0, 9.0, 4.4, 4.2, 1.9, LF(.8), 1, 10, 6); blob(p, 1.5, 1.0, 10.2, 2.9, 2.7, 1.5, LF(.95), 2, 8, 5); blob(p, -1.9, -.8, 9.9, 2.4, 2.4, 1.3, LF(.88), 3, 8, 5); return p
def cypress(): p = Part(); p.lathe([(.25, 0), (1.05, 1.2), (1.25, 3.4), (.85, 7.5), (.08, 11)], LF(.72), 7, mat=LEAF); return p
def roundtree(): p = Part(); p.tube([(0, 0, 0), (0, 0, 2.6)], .24, BARK, 4); blob(p, 0, 0, 4.4, 2.9, 2.8, 2.5, LF(1.1), 4); return p
def kiddy(): # sea bathing pier: planks on piles, a domed pavilion at the head
    p = Part(); p.box(0, 0, 0, 86, 7, .4, WOOD, bev=0); [p.tube([(x, y, -7), (x, y, 0)], .22, WOOD, 5) for x in range(-40, 44, 8) for y in (-3, 3)]; [p.box(0, y, .4, 86, .08, .9, WHITE, bev=0) for y in (-3.4, 3.4)]; p.lathe([(13, -.1), (13, .4), (0, .4)], WOOD, 24, (50, 0, 0), caps=False); [p.tube([(50 + 11 * cos(a), 11 * sin(a), -7), (50 + 11 * cos(a), 11 * sin(a), 0)], .25, WOOD, 5) for a in [i * PI / 6 for i in range(12)]]; p.lathe([(8, .4), (8, 5.4), (9.2, 5.5), (9.2, 6.0)], WHITE, 20, (50, 0, 0), caps=False); p.lathe([(7.2, .9), (8.06, 1.0), (8.06, 4.4), (7.2, 4.5)], (.05, .07, .08, 0), 20, (50, 0, 0), GLASS, caps=False); p.lathe([(9 * cos(a * PI / 14), 6.0 + 5.2 * sin(a * PI / 14)) for a in range(8)], TEAL, 20, (50, 0, 0)); p.lathe([(.5, 11), (.5, 12.6), (.05, 14.6)], GOLD, 8, (50, 0, 0)); [p.tube([(x, y, .4), (x, y, 4.2)], .05, WHITE, 4) for x in range(-36, 40, 12) for y in (-3.3, 3.3)]; return p
ITEMS.update({'y' + k: f for k, f in dict(villa0=villa0, villa1=villa1, villa2=villa2, terrace=terrace, palazzina=palazzina, slab=slab, shed=shed, church=church, fort=fort, light=lighthouse, crane=crane, ferry=ferry, ship=ship, pylon=pylon, span=span, pier=pier_, dot=dot, lorry=lorry, pontoon=pontoon, pine=stonepine, cypress=cypress, tree=roundtree, bath=kiddy).items()})

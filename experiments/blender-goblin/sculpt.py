"""The goblin runner as clay: every piece sculpted, painted and saved to out/high.blend.

blender -b --python sculpt.py -- [voxel, .004 by default]
"""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from sdf import *

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
VOX = float(ARGS[0]) if ARGS else .004
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
began = time.time()


def P(x, f, z):  # to the left, to the front, up
    return (x, -f, z)


def rgb(h):
    c = np.array([(h >> 16 & 255), (h >> 8 & 255), h & 255]) / 255
    return np.where(c > .04045, ((c + .055) / 1.055) ** 2.4, c / 12.92).astype(F)


# ================= places other scripts use too =================
SH, EL, WR = np.array([.158, -.0, .742]), np.array([.262, -.012, .612]), np.array([.352, .035, .482])
KNEE, ANKLE = np.array([.112, .035, .245]), np.array([.118, -.02, .085])
EYE, EYER = np.array([.083, .186, 1.0]), .058

d_ = unit(WR - EL)
w_ = unit(np.array([0, 1, 0]) - d_ * d_[1])          # across the palm, to the front
n_ = np.cross(d_, w_)                                  # out of the palm, towards the body
if n_[0] > 0:
    n_ = -n_


def hand(d, w, n):  # in x, front, up
    return WR + d_ * d + w_ * w + n_ * n


GRIP = hand(.088, 0, .036)


def fingers(tight):
    out = []
    for w, s in ((-.031, .92), (0, 1.05), (.031, 1)):
        a = [hand(.066, w * .9, .0)]
        if tight:
            steps = [(.034, .008), (.012, .032), (-.018, .022)]
        else:
            steps = [(.036, .003), (.032, .017), (.012, .026)]
        for d, n in steps:
            a.append(a[-1] + (d_ * d + n_ * n) * s + w_ * w * .12)
        out.append((a, [.0185 * s, .018 * s, .0165 * s, .0135 * s]))
    t = [hand(.012, .026, .004), hand(.04, .058, .014), hand(.07, .06 if not tight else .05, .032 if not tight else .05)]
    if tight:
        t.append(hand(.085, .032, .064))
    out.append((t, [.019, .0185, .0155, .0135][:len(t)]))
    return out


TOES = [(-.034, .116, .95), (.004, .136, 1.15), (.042, .118, .95)]


def flip(points, s):
    return [P(s * q[0], q[1], q[2]) for q in points]


# ================= skin =================
def ear(s):
    base, tip = np.array(P(s * .165, .035, 1.005)), np.array(P(s * .535, -.075, 1.105))
    u = tip - base
    L = np.linalg.norm(u)
    u /= L
    w = np.array([0, -.72, .69])
    w = unit(w - u * (w @ u))
    v = np.cross(w, u) * s                              # up, on both sides
    u, w, v = u.astype(F), w.astype(F), v.astype(F)

    def f(p):
        q = sub(p, base)
        a, b, c = dot(q, u) / F(L), dot(q, v), dot(q, w)
        t = np.clip(a, 0, 1)
        h = .222 * (t + .1) ** .55 * (1 - t) ** .95 + .002
        b = b - (.012 * np.sin(t * 3.1) - .035 * t * t)
        edge = np.abs(b) - h
        ripple = .004 * np.sin(t * 19 + 1) * step(.3, 1, np.abs(b) / (h + .01))
        mid = 2.2 * b * b * (1 - .3 * t) - .05 * t * t + ripple
        thick = .012 * (1 - .55 * t) + .0085 * np.exp(-((edge + .010) / .010) ** 2) * (1 - .5 * t)
        ridges = .0065 * np.exp(-((b - .028 * (1 - t) - .004) / .008) ** 2) * step(.05, .2, t) * (1 - step(.45, .75, t))
        slab = np.abs(c - mid - ridges * .5) - thick - ridges * .5
        d = smax(smax(edge, slab, F(.014)), np.abs(a - .5) * F(L) - F(.5 * L), F(.01))
        return d * F(.8)
    lo = np.minimum(base, tip) - .13
    hi = np.maximum(base, tip) + .13
    return func(f, lo, hi)


def head(c):
    c.add(ball(P(0, .025, 1.055), (.205, .212, .185)), .0)
    c.add(ball(P(0, .12, .945), (.172, .135, .12)), .07)
    c.add(ball(P(0, .10, .875), (.142, .135, .075)), .06)
    c.add(ball(P(0, .222, .842), (.05, .04, .034)), .045)            # chin
    c.both("add", ball(P(.128, .172, .932), (.058, .05, .046)), .035)  # cheeks
    c.both("add", ball(P(.105, .06, .872), (.055, .07, .05)), .05)      # jaw corners
    c.both("cut", ball(P(.088, .262, 1.004), (.064, .062, .05)), .03)  # sockets
    # A heavy angry brow, low at the nose.
    c.both("add", tube([P(.012, .262, 1.028), P(.07, .262, 1.052), P(.135, .215, 1.092), P(.168, .155, 1.09)], [.026, .032, .029, .016]), .028)
    c.both("cut", tube([P(.012, .30, 1.06), P(.016, .28, 1.09)], [.005, .004]), .014)
    for s in (1, -1):
        e = P(s * EYE[0], EYE[1], EYE[2])
        up, low = unit(P(-s * .26, .18, 1)), unit(P(s * .12, .12, -1))
        for n, h, r in ((up, .018, EYER + .010), (low, .028, EYER + .0085)):
            lid = ball(e, r)
            c.add(func(lambda p, lid=lid, n=n, h=h: smax(lid[0](p), h - dot(sub(p, e), n), F(.008)), lid[1], lid[2]), .010)
        c.add(tube([P(s * .035, .247, .962), P(s * .08, .253, .941), P(s * .128, .222, .952)], [.006, .010, .006]), .016)  # bags
    # The nose, long and hooked, with a bump on the bridge.
    c.add(tube([P(0, .215, 1.035), P(0, .285, 1.03), P(0, .35, .998), P(0, .392, .945), P(0, .392, .893)], [.028, .034, .041, .043, .024], 8), .032)
    c.add(tube([P(0, .25, .985), P(0, .315, .965), P(0, .355, .94)], [.026, .029, .024], 4), .03)
    c.add(ball(P(0, .31, 1.032), (.026, .034, .022)), .02)
    c.both("add", ball(P(.034, .322, .948), (.024, .036, .025)), .016)
    c.both("cut", ball(P(.032, .338, .926), (.011, .019, .011)), .008)
    c.add(ball(P(.034, .368, .985), .0095), .008)
    for i, z in enumerate((1.098, 1.122)):                                               # and on the brow
        c.cut(tube([P(-.085, .205 - .01 * i, z + .006), P(0, .232 - .01 * i, z - .008), P(.085, .205 - .01 * i, z + .006)], [.002, .005, .002]), .014)
    c.add(ball(P(-.142, .195, .955), .0085), .007)
    # The grin: a wide slit, higher on its left, lips rolled round it.
    m = [(-.142, .165, .925), (-.10, .228, .893), (-.05, .262, .877), (0, .272, .872), (.05, .262, .878), (.10, .226, .90), (.146, .16, .945)]
    c.add(tube([P(x, f + .001, z - .021) for x, f, z in m], [.006, .014, .0175, .018, .0175, .014, .006]), .013)
    c.add(tube([P(x, f + .002, z + .020) for x, f, z in m], [.006, .010, .012, .012, .012, .010, .006]), .018)
    c.cut(tube([P(x * .97, f + .006, z) for x, f, z in m], [.006, .0135, .0175, .0185, .018, .015, .007]), .008)
    c.both("cut", tube([P(.05, .305, .955), P(.10, .262, .932), P(.142, .205, .905), P(.15, .165, .885)], [.004, .006, .006, .003]), .022)
    for s in (1, -1):
        c.add(ear(s), .03)
        c.cut(ball(P(s * .186, .062, 1.0), (.018, .02, .026)), .02)
    c.cut(ball(P(.372, -.05, .955), (.026, .06, .022), rot(0, 30, 0)), .008)        # a bite out of the left ear
    c.cut(ball(P(-.43, -.01, 1.135), (.012, .06, .02), rot(0, -25, 0)), .006)


def body():
    c = Clay((-.60, -.47, -.012), (.60, .30, 1.27), VOX)
    c.add(ball(P(0, .0, .655), (.138, .108, .125)))
    c.add(ball(P(0, .034, .535), (.128, .122, .105)), .06)
    c.add(ball(P(0, -.005, .43), (.118, .10, .08)), .05)
    c.both("add", cone(P(.05, -.01, .80), P(.15, -.005, .752), .05, .046), .05)
    c.both("add", ball(P(.058, .084, .702), (.064, .028, .044)), .034)
    c.both("add", ball(P(.075, -.085, .70), (.048, .026, .06), rot(0, 14, 0)), .025)
    c.cut(tube([P(0, -.125, .80), P(0, -.12, .66), P(0, -.115, .52), P(0, -.12, .44)], [.006, .010, .010, .006]), .035)
    for i in range(4):
        z = .745 - i * .058
        c.add(ball(P(0, -.103 - .006 * (i == 1), z), (.012, .009, .012)), .014)        # spine
    c.both("cut", tube([P(.02, .125, .672), P(.07, .118, .655), P(.12, .07, .668)], [.003, .005, .003]), .018)
    for i in range(3):                                                                    # ribs
        c.both("cut", tube([P(.138, -.01, .665 - i * .034), P(.122, .062, .637 - i * .034), P(.08, .108, .622 - i * .03)], [.002, .004, .002]), .014)
    c.cut(ball(P(0, .160, .535), (.011, .014, .013)), .012)
    neck = cone(P(0, -.015, .76), P(0, .03, .90), .075, .08)
    c.add(neck, .05)
    torso = Clay((-.60, -.47, -.012), (.60, .30, 1.27), VOX)
    torso.d = c.d.copy()
    # arms
    for s in (1, -1):
        A = lambda *q: flip(q, s)
        a, e, w = A(SH, EL, WR)
        c.add(ball(a, (.058, .056, .056)), .045)
        c.add(cone(a, e, .046, .035), .03)
        mid = SH * .5 + EL * .5
        c.add(ball(*A(mid + [.004, .018, .006]), (.030, .032, .046), rot(0, s * -38, 0)), .02)
        c.add(ball(*A(mid + [.012, -.022, .012]), (.028, .028, .05), rot(0, s * -38, 0)), .02)
        c.add(ball(*A(EL + [.008, -.016, -.002]), .026), .02)
        c.add(cone(e, w, .036, .027), .02)
        c.add(ball(*A(EL * .68 + WR * .32 + [.008, .004, .004]), (.034, .036, .05), rot(0, s * -35, 0)), .025)
        c.add(cone(*A(hand(.02, -.012, 0), hand(.062, -.016, 0)), .026, .027), .02)
        c.add(cone(*A(hand(.02, .012, 0), hand(.062, .018, 0)), .026, .027), .02)
        for pts, r in fingers(s < 0):
            c.add(tube(A(*pts), r, 5), .009)
            for i in (1, 2):                                                              # knuckles
                c.add(ball(*A(pts[i] - n_ * .006 if len(pts) > 3 else pts[i]), r[i] * 1.12), .008)
    # legs
    for s in (1, -1):
        A = lambda *q: flip(q, s)
        hip = np.array([.074, 0, .405])
        c.add(cone(*A(hip, KNEE), .076, .046), .035)
        c.add(ball(*A([.098, .032, .335]), (.05, .05, .072)), .03)
        c.add(ball(*A(KNEE + [.002, .022, .002]), (.032, .024, .034)), .02)
        c.add(cone(*A(KNEE, ANKLE), .042, .029), .022)
        c.add(ball(*A([.118, -.026, .195]), (.036, .036, .055)), .025)
        c.add(ball(*A(ANKLE + [.027, .004, -.002]), .013), .014)
        c.add(ball(*A(ANKLE + [-.027, .006, .002]), .013), .014)
        c.add(cone(*A([.118, -.038, .038], [.122, -.02, .06]), .036, .034), .03)
        c.add(cone(*A([.121, -.01, .062], [.126, .075, .034]), .038, .034), .03)
        c.add(ball(*A([.124, .072, .026]), (.052, .046, .027)), .025)
        for x, f, k in TOES:
            c.add(tube(A([.122 + x * .72, .07, .034], [.122 + x, f - .022, .036], [.122 + x * 1.08, f + .012, .022]), [.023 * k, .025 * k, .021 * k], 5), .009)
            c.add(ball(*A([.122 + x, f - .014, .046]), .0135 * k), .012)
    c.cut(func(lambda p: p[2] - F(.0), (-.3, -.3, -.05), (.3, .2, .004)), .012)          # flat soles
    head(c)
    for x, f, z, w in ((.19, .035, .755, .008), (-.205, .02, .728, .009), (.075, -.115, .66, .009), (-.06, -.112, .60, .010), (.10, -.09, .58, .008), (-.10, .05, .33, .008), (.155, .02, .335, .008), (-.145, -.01, .30, .009), (.16, .165, .985, .007), (-.10, .232, 1.075, .008), (.06, .245, 1.078, .006), (-.055, .245, .835, .008)):
        c.add(ball(P(x, f, z), w * 1.1), .012)
    def bridge(p):                                                                       # wrinkles over the bridge of the nose
        u = -p[1] - .25 * np.abs(p[0]) * 2
        return sum(-.0055 * np.exp(-((u - f) / .0065) ** 2) + .003 * np.exp(-((u - f - .012) / .007) ** 2) for f in (.262, .292, .324)) * step(.048, .02, np.abs(p[0])) * step(.99, 1.015, p[2])
    c.push(bridge)
    c.smooth(1)
    fine = 1 if VOX <= .0035 else .6
    c.push(lambda p: fine * (.0018 * fbm(p, 55, 3) - .0011 * np.maximum(0, np.abs(noise(p, 42, 3)) * -1 + .13) * 7 * step(.9, .7, p[2]) + .0012 * step(.45, .8, noise(p, 34, 9))))
    return c, torso


# ================= what it wears =================
def shell(clay, out, inner=-.012):
    """What lies on a piece of clay, up to `out` thick."""
    return lambda p: np.maximum(clay.sample(p) - F(out), F(inner) - clay.sample(p))


def cap_plane(p):  # above 0 over the rim: low over the brow at the sides, lower at the back
    return p[2] - (1.063 - .30 * (p[1] + .05) * step(.25, -.25, p[1]) + .35 * np.maximum(0, np.abs(p[0]) - .08) ** 1.5) + .0


def cap():
    c = Clay((-.29, -.32, .93), (.29, .42, 1.36), VOX)
    c.add(ball(P(0, .036, 1.062), (.234, .243, .198)))
    c.add(tube([P(0, .02, 1.17), P(.004, -.10, 1.232), P(.022, -.205, 1.215), P(.046, -.285, 1.135), P(.056, -.318, 1.04)], [.142, .108, .072, .040, .019], 8), .06)
    # The hide creases where it folds over, and sags.
    def creases(p):
        u = np.arctan2(p[2] - 1.03, -p[1] + .06 * 0 + .16) + .10 * np.sin(p[0] * 22) + .5 * p[0]   # round the bend
        out = 0
        for u0, wide, deep, x0 in ((1.75, .055, .010, -.03), (2.02, .05, .014, .02), (2.28, .05, .013, .01), (2.55, .045, .011, .04), (2.85, .05, .009, .05)):
            v = (u - u0) / wide
            out = out - deep * (np.exp(-v * v) - .75 * np.exp(-((v - 1.5) / .9) ** 2)) * step(.17, .03, np.abs(p[0] - x0))
        return out * step(1.07, 1.13, p[2] + .5 * np.maximum(0, p[1] - .2))
    c.push(creases)
    c.keep(func(lambda p: -cap_plane(p), (-1, -1, -1), (1, 1, 1)), .01)
    c.push(lambda p: .0045 * fbm(p, 13, 2, 4) + .0016 * fbm(p, 55, 3, 2))
    # A seam over the middle, and a patch sewn on at the left.
    seam = lambda p: p[0] - .17 * np.maximum(0, p[1] - .06) - .006 * np.sin(p[1] * 30)
    c.push(lambda p: -.007 * np.exp(-(seam(p) / .0045) ** 2) + .0045 * np.exp(-((np.abs(seam(p)) - .013) / .008) ** 2))
    q = lambda p: turn(sub(p, P(.118, .10, 1.2)), rot(0, 38, 24))
    c.push(lambda p: .006 * step(.004, -.002, np.maximum(np.abs(q(p)[0]) - .05 - .008 * np.sin(q(p)[1] * 60), np.abs(q(p)[1]) - .055 - .006 * np.sin(q(p)[0] * 70))))
    # The rolled rim.
    band = lambda p: np.sqrt(np.maximum(0, np.abs(ball(P(0, .036, 1.062), (.236, .245, .20))[0](p) - .002)) ** 2 + (cap_plane(p) + .004) ** 2) - (.0225 + .003 * noise(p, 26, 5) + .002 * np.sin(np.arctan2(p[1], p[0]) * 23))
    c.add(func(band, (-.29, -.32, .95), (.29, .26, 1.2)), .006)
    c.smooth(1)
    # Thongs over the rim, all round.
    c0 = Clay((-.29, -.32, .93), (.29, .42, 1.36), VOX)
    c0.d = c.d.copy()
    for a in np.radians(np.arange(-172, 180, 20)):
        x, f = np.sin(a) * .234, .036 + np.cos(a) * .243
        z = float(1.063 + .30 * (f - .05) * step(.25, -.25, -f) + .35 * max(0, abs(x) - .08) ** 1.5)
        o = np.array([np.sin(a), np.cos(a), 0])
        side = np.array([np.cos(a), -np.sin(a), 0]) * .010
        def on(h, w, lift):                                                             # the cap's surface at a height
            q = np.array([x, f, z]) - o * .10 + side * w + [0, 0, h]
            line = q[None] + o[None] * np.linspace(0, .16, 80)[:, None]
            d = c0.sample(np.array([line[:, 0], -line[:, 1], line[:, 2]], dtype=F))
            i = np.nonzero((d[:-1] < 0) & (d[1:] >= 0))[0]
            return line[i[0] if len(i) else 50] + o * lift
        pts = [on(.052, 1.2, -.006), on(.042, .9, .004), on(.026, .5, .003), on(.004, 0, .003), on(-.012, -.6, .001), on(-.024, -1, -.012)]
        c.add(tube([P(*q) for q in pts], .0052, 4), .003)
    return c


def acorn():
    c = Clay((-.0, .27, .92), (.12, .40, 1.08), VOX * .7)
    a = np.array([.058, -.326, 1.0])
    c.add(ball(P(*(a - [0, 0, .014])), (.030, .030, .040)))
    c.add(ball(P(*(a - [0, 0, .054])), .006), .008)
    c.add(func(lambda p: smax(ball(P(*a), (.037, .037, .027))[0](p), -(p[2] - F(a[2]) + F(.004)), F(.006)), P(*(a + [-.04, .04, -.01])), P(*(a + [.04, -.04, .04]))), 0)
    c.push(lambda p: .003 * np.abs(np.sin(np.arctan2(p[1] + a[1] * 1, p[0] - a[0]) * 5 + np.floor((p[2]) * 110) * 1.57)) * step(a[2] - .004, a[2] + .002, p[2]))
    c.add(tube([P(*(a + [0, 0, .02])), P(*(a + [-.003, .006, .055]))], [.007, .006]), .006)
    return c


def scarf():
    """The bunched ring round the neck, its knot, and the tails that stream behind."""
    c = Clay((-.23, -.25, .70), (.23, .22, .90), VOX)

    def ring(p):
        x, y = p[0], p[1] + .008
        a = np.arctan2(y, x)
        z0 = .795 - .024 * np.cos(a + 1.57) + .008 * np.sin(a * 3)
        R0 = 1 / np.sqrt((np.cos(a) / .128) ** 2 + (np.sin(a) / .118) ** 2)
        u, v = np.sqrt(x * x + y * y) - R0, p[2] - z0
        t = np.arctan2(v, u)
        folds = .0075 * np.sin(t * 4 + a * 3 + 1.3 * np.sin(a * 2)) + .004 * np.sin(t * 7 - a * 5)
        return (np.sqrt((u / 1.05) ** 2 + (v / .9) ** 2) - .041 - folds) * F(.75)
    c.add(func(ring, (-.23, -.25, .70), (.23, .22, .89)))
    k = np.array([.075, -.115, .80])
    c.add(ball(P(*k), (.036, .032, .034)), .008)
    c.cut(tube([P(*(k + [-.02, -.034, .012])), P(*(k + [.015, -.036, -.01]))], .003), .012)
    return c


TAILS = [((.045, -.115, .80), (.055, -.30, .80), (.07, -.56, .775), .058, .012), ((.095, -.105, .795), (.13, -.24, .768), (.155, -.415, .735), .046, .010)]


def tails():
    c = Clay((-.10, .08, .62), (.32, .64, .92), VOX * .8)
    for i, (a, b, e, wide, thick) in enumerate(TAILS):
        a, b, e = np.array(a), np.array(b), np.array(e)

        def f(p, i=i, a=a, b=b, e=e, wide=wide):
            t = np.clip((-p[1] - a[1]) / (e[1] - a[1]), 0, 1.0)
            x0 = (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * b[0] + t * t * e[0]
            z0 = (1 - t) ** 2 * a[2] + 2 * t * (1 - t) * b[2] + t * t * e[2]
            x = p[0] - x0
            w = wide * (.45 + .75 * t ** .6)
            folds = (.010 * np.sin(x * 85 + t * 5 + i) + .006 * np.sin(x * 150 - t * 7)) * (1 - .35 * t) + .014 * np.sin(t * 6.3 + i)
            d = np.abs(p[2] - z0 - folds) - .0052
            end = (p[1] * 1 - (-e[1] - .045 * np.abs(((x / wide * 1.7 + .37 * i) % 1) - .5) * 2 - .012 * np.sin(x * 210)))
            side = np.abs(x) - w - .003 * np.sin(t * 60 + i)
            return smax(smax(d, side, F(.006)), smax(end, -p[1] - a[1] - .0, F(.004)), F(.005)) * F(.62)
        c.add(func(f, (min(a[0], e[0]) - .12, .09, .66), (max(a[0], e[0]) + .12, .62, .88)))
    c.cut(ball(P(.045, -.46, .79), (.012, .017, .06)), .004)                            # a hole
    return c


def hide(torso):
    """The wrap round the hips with its flaps."""
    c = Clay((-.22, -.24, .17), (.22, .20, .53), VOX)
    b = ball(P(0, -.002, .43), (.150, .134, .13))

    def wrap(p):
        a = np.arctan2(p[0], -p[1])
        low = .365 + .016 * np.sin(a * 5 + .6) + .010 * np.sin(a * 11)
        d = np.abs(b[0](p)) - .0085 - .003 * np.sin(a * 13)
        return smax(d, smax(low - p[2], p[2] - .474, F(.004)), F(.006)) * F(.85)
    c.add(func(wrap, (-.2, -.2, .33), (.2, .2, .49)))

    def flap(front, wide, long, seed):
        s = 1 if front else -1

        def f(p):
            x, y, z = p[0] - (.012 if front else -.006), -p[1] * s, p[2]
            t = np.clip((.47 - z) / long, 0, 1.2)
            surf = .142 + .020 * np.sin(t * 2.2) - .9 * x * x + (.0075 * np.sin(x * 75 + seed) + .004 * np.sin(x * 130 + t * 4)) * (.3 + t)
            d = np.abs(y - surf) - .0075
            end = .47 - long + .034 * np.abs(((x * 17 + seed * .3) % 1) - .5) * 2 + .35 * np.abs(x) + .008 * np.sin(x * 160)
            return smax(smax(d, np.abs(x) - wide * (1 + .12 * t) - .003 * np.sin(z * 120), F(.007)), smax(end - z, z - .482, F(.004)), F(.007)) * F(.75)
        return func(f, (-.13, -.2 if front else .1, .17), (.13, -.1 if front else .2, .5))
    c.add(flap(True, .072, .262, 1), .006)
    c.add(flap(False, .088, .225, 4), .006)
    c.push(lambda p: .0012 * fbm(p, 60, 3, 8))
    return c


def belt():
    c = Clay((-.21, -.23, .30), (.21, .20, .53), VOX * .8)
    c.add(rope(P(0, .0, .482), .147, .136, .0175, 3, 27, lambda a: .006 * np.sin(a * 2 + 1) - .008 * np.cos(a + 1.57)))
    k = np.array([-.062, .137, .478])
    for i, (o, R) in enumerate(((0, rot(70, 20, 0)), (.004, rot(100, -40, 30)))):
        c.add(torus(P(*(k + [0, .006 + o, 0])), .015, .0095, R), .003)
    for e in ((-.085, .175, .345), (-.045, .178, .365)):
        def strand(p, e=np.array(e)):
            t = np.clip((k[2] - p[2]) / (k[2] - e[2]), 0, 1)
            x, y = p[0] - (k[0] + (e[0] - k[0]) * t), -p[1] - (k[1] + (e[1] - k[1]) * t ** .7) - .008
            a = p[2] * 230
            d = np.minimum(np.sqrt((x - .004 * np.cos(a)) ** 2 + (y - .004 * np.sin(a)) ** 2), np.sqrt((x + .004 * np.cos(a)) ** 2 + (y + .004 * np.sin(a)) ** 2)) - .0058 - .007 * step(e[2] + .03, e[2] + .002, p[2])
            return smax(d, smax(e[2] - p[2], p[2] - k[2], F(.003)), F(.004)) * F(.8)
        c.add(func(strand, P(-.12, .20, .33), P(-.02, .12, .49)), .002)
    return c


STRAP_N = unit((.785, 0, .62))
STRAP_C = float(STRAP_N @ np.array(P(0, 0, .625)))


def strap(torso):
    c = Clay((-.21, -.21, .42), (.21, .19, .87), VOX)

    def f(p):
        a = dot(p, STRAP_N.astype(F)) - F(STRAP_C) + .010 * np.sin(p[1] * 9)
        t = torso.sample(p)
        edge = np.abs(a) - .0245 - .0012 * noise(p, 40, 2)
        ridge = .0028 * np.exp(-((np.abs(a) - .019) / .0035) ** 2)
        return smax(np.maximum(t - .0125 - ridge, -.012 - t), edge, F(.005))
    c.add(func(f, (-.21, -.2, .43), (.21, .18, .86)))
    # A bone toggle where it crosses the chest.
    k = np.array([-.02, .124, .655])
    c.push(lambda p: .0009 * fbm(p, 70, 3, 6))
    return c


def buckle():
    c = Clay((-.09, -.19, .59), (.07, -.09, .73), VOX * .7)
    R = rot(0, 0, 0)
    k = np.array([-.022, .143, .653])
    d = np.array([.62, 0, -.785]) * .034
    c.add(tube([P(*(k - d)), P(*k), P(*(k + d))], [.0115, .0085, .0115], 4))
    for s in (1, -1):
        for o in (1, -1):
            c.add(ball(P(*(k + d * 1.12 * s + np.array([.785, 0, .62]) * .008 * o)), .0105), .006)
    return c


POUCH = (P(.150, -.085, .468), rot(6, -8, 38))


def pouch():
    c = Clay((.03, -.03, .36), (.27, .21, .57), VOX * .8)
    m, R = POUCH
    c.add(ball(m, (.062, .040, .055), R))
    c.add(box(m, (.058, .036, .045), .018, R), .02)
    c.push(lambda p: .003 * fbm(p, 30, 2, 3))

    def lid(p):
        q = turn(sub(p, m), R)
        d = box((0, 0, 0), (.064, .043, .053), .02)[0](np.stack([q[0], q[1], q[2]])) - .006
        low = .012 - .034 * (1 - (q[0] / .07) ** 2)
        return smax(np.abs(d) - .005, low * step(-.03, .02, q[1]) + .03 * step(.02, -.03, q[1]) - q[2], F(.005))
    c.add(func(lid, np.array(m) - .1, np.array(m) + .1), .002)
    return c


def toggle():
    c = Clay((.10, .03, .38), (.27, .20, .52), VOX * .6)
    m, R = POUCH
    at = lambda x, y, z: np.array(m) + R @ np.array([x, y, z])
    c.add(tube([at(-.017, .054, -.020), at(0, .056, -.022), at(.017, .054, -.020)], [.0085, .0065, .0085], 4))
    return c


def limbs():
    """Hide round the forearms, strips of cloth round the shins."""
    c = Clay((-.45, -.13, .06), (.45, .12, .66), VOX * .9)
    ax = d_

    def cuff(s):
        A, B = np.array(P(s * EL[0], EL[1], EL[2])), np.array(P(s * WR[0], WR[1], WR[2]))
        L = np.linalg.norm(B - A)
        u = (B - A) / L
        side = unit(np.cross(u, [0, 1, 0]))
        up = np.cross(side, u)

        def f(p):
            q = sub(p, A)
            t = dot(q, u.astype(F)) / F(L)
            x, y = dot(q, side.astype(F)), dot(q, up.astype(F))
            a = np.arctan2(y, x)
            r = np.sqrt(x * x + y * y)
            R0 = .0500 - .0135 * t + .003 * np.sin(a * 2 + 1) + .004 * step(.2, .1, t) + .003 * step(.88, .96, t)
            d = np.abs(r - R0 + .006) - .009 - .002 * noise(p, 30, 7)
            return smax(d, np.abs(t - .54) * F(L) - F(.40 * L) - .003 * np.sin(a * 4), F(.006)) * F(.9)
        lo, hi = np.minimum(A, B) - .06, np.maximum(A, B) + .06
        c.add(func(f, lo, hi))
        for t in (.33, .54, .75):                                                         # thongs
            def g(p, t=t):
                q = sub(p, A)
                v = dot(q, u.astype(F)) - F(t * L)
                x, y = dot(q, side.astype(F)), dot(q, up.astype(F))
                r = np.sqrt(x * x + y * y)
                return np.sqrt((r - F(.0550 - .0135 * t)) ** 2 + (v - .004 * np.sin(np.arctan2(y, x) * 2 + t * 9)) ** 2) - F(.0058)
            c.add(func(g, lo, hi), .003)

    def wrap(s):
        A, B = np.array(P(s * KNEE[0], KNEE[1], KNEE[2])), np.array(P(s * ANKLE[0], ANKLE[1], ANKLE[2]))
        L = np.linalg.norm(B - A)
        u = (B - A) / L
        side = unit(np.cross(u, [0, 1, 0]))
        up = np.cross(side, u)

        def f(p):
            q = sub(p, A)
            t = dot(q, u.astype(F)) / F(L)
            x, y = dot(q, side.astype(F)), dot(q, up.astype(F)) * 1.0
            a = np.arctan2(y, x)
            turns = (t * 5.2 + s * a / (2 * np.pi) + .12 * np.sin(a * 2 + 1)) % 1
            r = np.sqrt((x / 1.0) ** 2 + ((y + .004) / 1.10) ** 2)
            R0 = .0435 + .004 * np.sin(np.clip(t, 0, 1) * 3.1) - .011 * t + .0065 * turns
            return smax(np.abs(r - R0) - .0085, np.abs(t - .62) * F(L) - F(.33 * L) - .003 * np.sin(a * 3), F(.005)) * F(.8)
        c.add(func(f, np.minimum(A, B) - .06, np.maximum(A, B) + .06))
    for s in (1, -1):
        cuff(s), wrap(s)
    return c


# ================= bone, horn and wood =================
def horn():
    """Teeth, claws and earrings."""
    c = Clay((-.57, -.46, -.01), (.57, .20, 1.10), VOX * .8 if VOX < .0035 else VOX * .75)
    for x, f, z, h, r, lean in ((-.090, .222, .874, .048, .0135, -.006), (.094, .218, .884, .054, .0145, .006), (-.050, .256, .853, .030, .010, 0), (.052, .256, .853, .028, .0095, 0), (.012, .266, .849, .026, .0095, .002), (-.021, .265, .849, .022, .009, 0)):
        c.add(tube([P(x, f - .004, z), P(x + lean * .3, f + .006, z + h * .55), P(x + lean, f + .004, z + h)], [r, r * .78, .0018], 5))
    for x, f, z, h, r in ((-.072, .247, .902, .024, .0085), (.030, .266, .893, .022, .009), (.074, .247, .905, .026, .0085), (-.028, .266, .892, .018, .0075)):
        c.add(tube([P(x, f - .008, z), P(x, f - .002, z - h * .5), P(x, f - .002, z - h)], [r, r * .8, .0018], 4))
    for s in (1, -1):
        for pts, r in fingers(s < 0):
            a, b = pts[-1], pts[-2]
            u = unit(a - b)
            c.add(tube([P(s * q[0], q[1], q[2]) for q in (a - n_ * .003 + u * .002, a + u * .018 - n_ * .002, a + u * .037 + n_ * .007)], [r[-1] * .82, r[-1] * .62, .0015], 4))
        for x, f, k in TOES:
            c.add(tube([P(s * q[0], q[1], q[2]) for q in ((.122 + x * 1.08, f + .016, .029), (.122 + x * 1.12, f + .038, .028), (.122 + x * 1.18, f + .062, .008))], [.0145 * k, .0115 * k, .0015], 4))
        e = np.array(P(s * .455, -.034, 1.0))
        c.add(torus(e, .030, .0088, rot(78, 0, s * 25)))
    return c


def eyes():
    c = Clay((-.16, -.27, .92), (.16, -.10, 1.08), VOX * .75)
    c.both("add", ball(P(*EYE), EYER))
    return c


# The knife lies along the front in the right hand, its edge down.
KNIFE = np.array([-GRIP[0], GRIP[1], GRIP[2]])


def knife_blade():
    c = Clay((-.46, -.56, .32), (-.28, -.10, .56), VOX * .75)
    x0, f0, z0 = KNIFE

    def f(p):
        x, u, z = p[0] - x0, -p[1] - f0 - .078, p[2] - z0
        t = np.clip(u / .37, 0, 1)
        back = .036 - .012 * np.sin(t * 5.5) + .012 * t - .085 * np.maximum(0, t - .72) ** 1.2 - .012 * step(.05, .0, t)
        teeth = .013 * (1 - ((t * 4.6) % 1)) * step(.02, .12, t) * step(1.0, .86, t)
        edge = -(.030 + .030 * np.sin(t * 3.0) - .052 * t * t) - teeth
        mid = (back + edge) / 2
        half = (back - edge) / 2
        v = (z - mid) / np.maximum(half, .004)
        thick = .0125 * (1 - .45 * t) * np.sqrt(np.maximum(.03, 1 - np.where(v < 0, np.abs(v) ** 1.3, np.abs(v) ** 5)))
        d = smax(np.abs(x) - thick, np.maximum(z - back, edge - z) * .85, F(.004))
        return smax(d, np.maximum(-u - .02, u - .37), F(.003)) * F(.7)
    c.add(func(f, (-.44, -.56, .33), (-.30, -.12, .56)))
    c.push(lambda p: .0012 * fbm(p * np.array([1, .25, 1], dtype=F).reshape(3, 1), 90, 3, 2) - .003 * step(.62, .8, noise(p, 48, 6)))
    return c


def knife_grip():
    c = Clay((-.46, -.25, .36), (-.28, .09, .56), VOX * .75)
    x0, f0, z0 = KNIFE
    c.add(cone(P(x0, f0 - .075, z0), P(x0, f0 + .07, z0), .0145, .0145))
    c.push(lambda p: .0028 * np.sin(p[1] * 420 + np.arctan2(p[2] - z0, p[0] - x0)))
    c.add(ball(P(x0, f0 - .088, z0), (.021, .018, .021)), .004)
    c.add(tube([P(x0 + .002, f0 + .072, z0 - .056), P(x0, f0 + .066, z0), P(x0 - .002, f0 + .076, z0 + .058)], [.0125, .0175, .0115], 5), .004)
    for o in (-.007, .007):
        c.add(torus(P(x0, f0 + .068 + o, z0), .0195, .005, rot(90, 0, 0)), .002)
    return c


# ================= paint =================
def mixc(a, b, t):
    return a + (b - a) * np.asarray(t)[..., None]


def close(p, c, r, soft=.5):
    return step(r, r * soft, length(sub(p, np.array(c, dtype=F))))


GREEN, LIGHT, DEEP, BELLY = rgb(0x78c02f), rgb(0xb8e450), rgb(0x3a7a2c), rgb(0xd4e68a)
BLUSH, PINK, DARK = rgb(0xe07546), rgb(0xf39a6c), rgb(0x241015)


def paint_skin(p, n, cav, ao):
    c = np.tile(GREEN, (p.shape[1], 1))
    c = mixc(c, rgb(0x5fa836), step(-.1, .5, fbm(p, 7, 2, 3)) * .5)
    c = mixc(c, LIGHT, step(-.05, .75, n[2]) * .42)                                    # lit from above
    ax = np.abs(p[0])
    chest = step(.115, .04, ax) * step(.0, -.7, n[1]) * step(.80, .72, p[2]) * step(.36, .46, p[2])
    c = mixc(c, BELLY, chest * .7)
    face = step(.84, .87, p[2])
    c = mixc(c, BELLY, close(p, P(0, .20, .845), .11) * .35)
    # spots on the back, shoulders, thighs and brow
    back = np.maximum(step(-.2, .6, n[1]), step(.12, .2, ax)) * (1 - face)
    spots = step(.42, .56, noise(p, 34, 9)) * (.35 + .65 * back)
    c = mixc(c, DEEP, spots * .60)
    # ears: warm inside, darker at the tip
    ear_ = step(.20, .235, ax) * step(.86, .90, p[2])
    inner = ear_ * step(.0, .45, -n[1] * .72 + n[2] * .69)
    along = step(.2, .52, ax)
    c = mixc(c, mixc(np.tile(BLUSH, (len(c), 1)), LIGHT, step(.75, 1.0, along) * .7), inner * .88)
    c = mixc(c, PINK, inner * step(.36, .22, ax) * .5 * step(-.1, .1, -cav))
    veins = step(.055, .0, np.abs(noise(p * np.array([.55, 1, 1.4], dtype=F).reshape(3, 1), 26, 12)))
    c = mixc(c, rgb(0x8c3a2c), inner * veins * .45)
    c = mixc(c, DEEP, ear_ * (1 - inner) * along * .25)
    # nose, cheeks, knuckles, knees, elbows, toes
    warm = np.maximum.reduce([close(p, P(0, .40, .915), .075) * .62, close(np.stack([ax, p[1], p[2]]), P(.135, .185, .935), .055) * .42,
                              close(np.stack([ax, p[1], p[2]]), P(KNEE[0], KNEE[1] + .04, KNEE[2]), .045) * .4, close(np.stack([ax, p[1], p[2]]), P(EL[0], EL[1] - .04, EL[2]), .045) * .4,
                              step(.09, .15, -p[1]) * step(.07, .05, p[2]) * .4])
    hands = step(.40, .43, ax) * step(.52, .46, p[2]) * step(.2, .3, p[2])
    warm = np.maximum(warm, hands * .32)
    c = mixc(c, rgb(0xc87a3c), warm)
    # round the eyes, and the mouth inside
    q = np.stack([ax, p[1], p[2]])
    c = mixc(c, rgb(0x3b3a24), close(q, P(.085, .235, 1.0), .083, .62) * .78 * step(1.062, 1.045, p[2] - ax * .28 + .02))
    m = tube([(-.142, .165, .925), (-.10, .228, .893), (-.05, .262, .877), (0, .272, .872), (.05, .262, .878), (.10, .226, .90), (.146, .16, .945)], .02)
    d = tube([P(x * .97, f - .002, z) for x, f, z in [(-.142, .165, .925), (-.10, .228, .893), (-.05, .262, .877), (0, .272, .872), (.05, .262, .878), (.10, .226, .90), (.146, .16, .945)]], [.004, .0115, .0150, .016, .0155, .013, .005])[0](p)
    c = mixc(c, rgb(0x9c4a30), step(.021, .010, d) * .62)
    c = mixc(c, rgb(0x3a0d12), step(.0035, -.001, d) * .95)
    # creases and ridges
    c = mixc(c, DEEP * .8, step(.02, .28, cav) * .62)
    c = mixc(c, mixc(c, rgb(0xd2ea7c), .8), step(.04, .30, -cav) * .42 * (1 - inner))
    c = mixc(c, rgb(0x8fae2e), step(.05, .5, fbm(p, 14, 2, 21)) * .35)
    c *= (1 + .16 * fbm(p, 48, 2, 7))[:, None]
    soles = step(.004, .0015, p[2])
    return mixc(c, DEEP * .5, soles), .62 + .12 * noise(p, 30) - .16 * close(p, P(0, .40, .92), .08), rgb(0x1c4a3c)


def leather(base, light, dark, seed=0, wear=.55, rough=.82, grain=60):
    def paint(p, n, cav, ao):
        c = np.tile(rgb(base), (p.shape[1], 1))
        c = mixc(c, rgb(dark), step(-.1, .7, fbm(p, 9, 3, seed)) * .55)
        c = mixc(c, rgb(light), step(.0, .8, n[2]) * .25)
        c = mixc(c, rgb(light), step(.03, .28, -cav) * wear)
        c = mixc(c, rgb(dark) * .55, step(.03, .3, cav) * .8)
        c *= (1 + .16 * fbm(p, grain, 3, seed + 1))[:, None]
        return c, rough + .08 * noise(p, 40, seed), rgb(0x3a1c18)
    return paint


def paint_cap(p, n, cav, ao):
    c, r, s = leather(0xa8692c, 0xe0a653, 0x6e3c1a, 3, .5, .86)(p, n, cav, ao)
    q = turn(sub(p, P(.118, .10, 1.2)), rot(0, 38, 24))
    patch = step(.004, -.001, np.maximum(np.abs(q[0]) - .05 - .008 * np.sin(q[1] * 60), np.abs(q[1]) - .055 - .006 * np.sin(q[0] * 70))) * step(-.03, 0, q[2] + .02)
    c = mixc(c, mixc(np.tile(rgb(0x5f7a34), (len(c), 1)), rgb(0x8aa552), step(-.2, .5, fbm(p, 40, 2, 2))), patch * .9)
    edge = np.maximum(np.abs(np.abs(q[0]) - .043), 0)
    edge = np.where(np.abs(q[1]) < .05, edge, 1)
    edge2 = np.where(np.abs(q[0]) < .045, np.abs(np.abs(q[1]) - .048), 1)
    thread = np.maximum(step(.004, .002, edge) * step(-.1, .3, np.sin(q[1] * 330)), step(.004, .002, edge2) * step(-.1, .3, np.sin(q[0] * 330)))
    c = mixc(c, rgb(0xecd9a4), thread * patch)
    seam = p[0] - .17 * np.maximum(0, p[1] - .06) - .006 * np.sin(p[1] * 30)
    u = p[1] * .8 + p[2] * .6
    c = mixc(c, rgb(0xecd9a4), step(.014, .011, np.abs(seam)) * step(.35, .7, np.sin(u * 190 + seam * 60)) * (cap_plane(p) > .035) * (1 - patch))
    rim = step(.024, .016, cap_plane(p))
    dark = mixc(np.tile(rgb(0x5a3218), (len(c), 1)), rgb(0x8f5a2c), step(-.05, .2, -cav + .1 * n[2]))
    c = mixc(c, dark * (1 + .25 * fbm(p, 70, 2, 4))[:, None], rim)
    d = np.sqrt((p[0] / .234) ** 2 + ((p[1] + .036) / .243) ** 2)
    a = np.arctan2(p[0], -p[1] - .036)
    k = np.radians(20)
    off = np.abs(((a + np.radians(172) + k / 2) % k) - k / 2) * .24
    lace = step(.0105, .0065, off) * step(-.04, -.02, cap_plane(p)) * step(.05, .044, cap_plane(p)) * step(.0, .05, -cav + .02) * 1
    return mixc(c, rgb(0xe0c78e), lace * .9), r, s


def paint_acorn(p, n, cav, ao):
    cup = step(.996, .999, p[2])
    c = mixc(np.tile(rgb(0xb9772e), (p.shape[1], 1)), rgb(0x6b4a2a), cup)
    c = mixc(c, rgb(0xe8b45c), step(.2, .9, n[2] - n[1]) * (1 - cup) * .5)
    return mixc(c, rgb(0x33200f), step(.03, .25, cav) * .8), .5 + .35 * cup, rgb(0x3a1c18)


def cloth(base, light, dark, weave=520, seed=0):
    def paint(p, n, cav, ao):
        c = np.tile(rgb(base), (p.shape[1], 1))
        c = mixc(c, rgb(dark), step(-.2, .7, fbm(p, 8, 3, seed)) * .45)
        c = mixc(c, rgb(light), step(.1, .9, n[2]) * .35)
        c = mixc(c, rgb(light), step(.02, .25, -cav) * .55)
        c = mixc(c, rgb(dark) * .7, step(.03, .3, cav) * .75)
        c *= (1 + .05 * np.sin(p[0] * weave) * np.sin(p[1] * weave + p[2] * weave) + .10 * fbm(p, 70, 2, seed))[:, None]
        return c, .93 + 0 * p[0], rgb(0x3a1030)
    return paint


def paint_tails(p, n, cav, ao):
    c, r, s = cloth(0xb93a22, 0xe26a3c, 0x7a1f1c, seed=2)(p, n, cav, ao)
    stripe = step(.012, .009, np.abs(p[1] - .50)) + step(.006, .004, np.abs(p[1] - .475))
    return mixc(c, rgb(0xe8b765), np.clip(stripe, 0, 1) * step(.12, .11, np.abs(p[0] - .06)) * .85), r, s


def paint_hide(p, n, cav, ao):
    c, r, s = leather(0x7c4526, 0xb97a45, 0x4a2414, 5, .55, .88)(p, n, cav, ao)
    flap = step(.095, .08, np.abs(p[0] - .012)) * step(-.128, -.134, p[1] + .0 * p[2]) * step(.0, .02, .485 - p[2])
    red, _, _ = cloth(0xb93a22, 0xdc6238, 0x7a1f1c, seed=5)(p, n, cav, ao)
    c = mixc(c, red, flap)
    x = p[0] - .012
    mark = step(.0065, .0045, np.abs(p[2] - .30 - .55 * np.abs(x) + .012)) + step(.0065, .0045, np.abs(p[2] - .325 - .55 * np.abs(x) + .012))
    return mixc(c, rgb(0xe8b765), np.clip(mark, 0, 1) * flap * .8), r, s


def paint_rope(p, n, cav, ao):
    c = np.tile(rgb(0xc7a567), (p.shape[1], 1))
    c = mixc(c, rgb(0xecd6a0), step(-.02, .2, -cav) * .6)
    c = mixc(c, rgb(0x6b4a28), step(.0, .22, cav) * .85)
    return c * (1 + .14 * np.sin(p[2] * 900 + np.arctan2(p[1], p[0]) * 160))[:, None], .92 + 0 * p[0], rgb(0x3a2412)


def paint_strap(p, n, cav, ao):
    c, r, s = leather(0x5d3519, 0x9c6434, 0x341a0e, 7, .5, .7)(p, n, cav, ao)
    a = dot(p, STRAP_N.astype(F)) - F(STRAP_C) + .010 * np.sin(p[1] * 9)
    along = p[2] * 1.2 - p[0] + p[1] * 0
    sew = step(.0022, .0012, np.abs(np.abs(a) - .0165)) * step(.0, .3, np.sin(along * 210 + p[1] * 60))
    return mixc(c, rgb(0xe3cc95), sew * .9), r, s


def paint_limbs(p, n, cav, ao):
    arm, _, s = leather(0x7c4526, 0xbd7c46, 0x4a2414, 9, .5, .84)(p, n, cav, ao)
    leg, _, _ = cloth(0xb59a6a, 0xe0cc9c, 0x6f5533, seed=6)(p, n, cav, ao)
    leg = mixc(leg, rgb(0x5c5a30), step(.17, .09, p[2]) * step(-.3, .4, fbm(p, 20, 2, 5)) * .6)
    ax = np.stack([np.abs(p[0]), p[1], p[2]])
    q = sub(ax, P(*EL))
    u = np.array(P(*(WR - EL)))
    L = np.linalg.norm(u)
    t = dot(q, (u / L).astype(F)) / L
    r = np.sqrt(np.maximum(0, (q ** 2).sum(0) - (t * L) ** 2))
    thong = np.maximum.reduce([step(.0085, .006, np.abs(t - v) * L) for v in (.33, .54, .75)]) * step(.0485, .0515, r + .0135 * t)
    arm = mixc(arm, rgb(0xdcc288), thong * .92)
    return mixc(leg, arm, step(.36, .38, p[2])), .88 + 0 * p[0], s


def paint_horn(p, n, cav, ao):
    c = np.tile(rgb(0xf0e2bd), (p.shape[1], 1))
    claws = step(.80, .78, p[2])
    ax = np.abs(p[0])
    c = mixc(c, rgb(0x5a3a22), claws)
    tipf = step(.13, .20, -p[1]) * step(.1, .08, p[2])
    c = mixc(c, rgb(0xb98d58), claws * np.maximum(tipf * .8, step(.40, .37, p[2]) * step(.2, .3, p[2]) * .5))
    tooth = (1 - claws) * step(.2, .15, ax)
    c = mixc(c, rgb(0xb98a42), tooth * np.maximum(step(.872, .858, p[2]), step(.888, .898, p[2]) * step(.012, .0, np.abs(p[2] - .9))) * .55)
    ring = (1 - claws) * step(.3, .4, ax)
    c = mixc(c, rgb(0xb79a66), ring * step(-.1, .5, fbm(p, 60, 2)) * .6)
    c = mixc(c, rgb(0x6b4a28), step(.05, .3, cav) * .6)
    return c, .42 + .2 * ring, rgb(0x4a2a18)


def paint_eyes(p, n, cav, ao):
    ax = np.stack([np.abs(p[0]), p[1], p[2]])
    side = np.sign(p[0])
    # Both look ahead, a touch inwards.
    fwd = unit(P(-.10, 1, -.06)).astype(F)
    q = sub(ax, P(*EYE)) / F(EYER)
    c0 = dot(q, fwd)
    r = np.arccos(np.clip(c0, -1, 1))
    c = np.tile(rgb(0xf3e6a8), (p.shape[1], 1))
    c = mixc(c, rgb(0xd99b4a), step(.75, 1.15, r) * .8)
    a = np.arctan2(q[2], q[0])
    iris = step(.60, .56, r)
    streak = .5 + .5 * np.sin(a * 23 + 3 * np.sin(a * 7))
    ic = mixc(mixc(np.tile(rgb(0xffc21f), (len(c), 1)), rgb(0xfff07a), step(.18, .5, r) * .7), rgb(0xe07a10), streak * .35)
    ic = mixc(ic, rgb(0x6a2c08), step(.46, .58, r) * .9)
    c = mixc(c, ic, iris)
    lx, lz = q[0] + .1, q[2] + .06
    c = mixc(c, rgb(0x120808), step(1.08, .92, np.sqrt((lx / .115) ** 2 + (lz / .40) ** 2)) * (c0 > 0))
    # The glint is painted, so it is there in any light.
    glint = step(.115, .085, np.sqrt((p[0] - side * EYE[0] - (-.012)) ** 2 + (p[2] - EYE[2] - .018) ** 2) / F(EYER) / 1.15) * (c0 > 0)
    return mixc(c, np.ones(3, F), glint), .18 + 0 * p[0], rgb(0x6a4a10)


def paint_blade(p, n, cav, ao):
    c = np.tile(rgb(0xeadcb6), (p.shape[1], 1))
    c = mixc(c, rgb(0xb3935c), step(-.1, .6, fbm(p * np.array([1, .3, 1], dtype=F).reshape(3, 1), 30, 3, 5)) * .5)
    c = mixc(c, rgb(0xfff8e2), step(.02, .3, -cav) * .8)
    c = mixc(c, rgb(0x6b4a2a), step(.02, .3, cav) * .75)
    return c, .55 + 0 * p[0], rgb(0x4a2a18)


def paint_grip(p, n, cav, ao):
    c, r, s = leather(0x6b3a1e, 0xa8683a, 0x3c1e0e, 11, .6, .8)(p, n, cav, ao)
    ring = step(.012, .009, np.abs(-p[1] - KNIFE[1] - .068)) * step(.035, .03, np.abs(p[2] - KNIFE[2]))
    return mixc(c, rgb(0xd8c08a), ring * .85), r, s


def save(name, clay, paint, clays):
    pts, quads = clay.mesh()
    n = clay.normals(pts)
    p = pts.T.astype(F)
    cav = clay.cavity(pts, .009)
    ao = occlusion(clays, pts, n)
    c, r, shade = paint(p, n, cav, ao)
    c = c * mixc(np.tile(shade * 1.6 + .20, (len(pts), 1)), np.ones(3, F), step(.08, .82, ao))
    c = np.clip(c, 0, 1)
    me = bpy.data.meshes.new(name)
    me.from_pydata(pts.tolist(), [], quads.tolist())
    me.shade_smooth()
    # What lies inside another piece is never seen: the low mesh leaves it out.
    buried = np.zeros(len(pts), dtype=np.int32)
    for other in clays:
        if other is not clay:
            buried |= (other.sample(p) < -.0045).astype(np.int32)
    me.attributes.new("buried", "INT", "POINT").data.foreach_set("value", buried)
    a = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
    a.data.foreach_set("color", np.concatenate([c, np.ones((len(c), 1))], 1).astype(F).ravel())
    a = me.attributes.new("rough", "FLOAT", "POINT")
    a.data.foreach_set("value", np.clip(np.broadcast_to(r, len(pts)), .05, 1).astype(F).ravel())
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    b = t.nodes["Principled BSDF"]
    v = t.nodes.new("ShaderNodeVertexColor")
    v.layer_name = "Col"
    g = t.nodes.new("ShaderNodeAttribute")
    g.attribute_name = "rough"
    t.links.new(v.outputs["Color"], b.inputs["Base Color"])
    t.links.new(g.outputs["Fac"], b.inputs["Roughness"])
    me.materials.append(m)
    print("  %-10s %7d quads  %.1fs" % (name, len(quads), time.time() - began), flush=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    skin, torso = body()
    print("body %.1fs" % (time.time() - began), flush=True)
    parts = {
        "skin": (skin, paint_skin), "cap": (cap(), paint_cap), "acorn": (acorn(), paint_acorn),
        "scarf": (scarf(), cloth(0xb93a22, 0xe06a3e, 0x7a1f1c, seed=1)), "tails": (tails(), paint_tails),
        "hide": (hide(torso), paint_hide), "belt": (belt(), paint_rope), "strap": (strap(torso), paint_strap),
        "buckle": (buckle(), paint_horn_plain := (lambda p, n, cav, ao: paint_blade(p, n, cav, ao))),
        "pouch": (pouch(), leather(0x8a5128, 0xc98a4c, 0x50290f, 13, .5, .8)), "toggle": (toggle(), paint_horn_plain),
        "limbs": (limbs(), paint_limbs), "horn": (horn(), paint_horn), "eyes": (eyes(), paint_eyes),
        "blade": (knife_blade(), paint_blade), "grip": (knife_grip(), paint_grip),
    }
    print("clay %.1fs" % (time.time() - began), flush=True)
    clays = [c for c, _ in parts.values()]
    for name, (clay, paint) in parts.items():
        save(name, clay, paint, clays)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "high.blend"))
    print("saved %.1fs" % (time.time() - began))

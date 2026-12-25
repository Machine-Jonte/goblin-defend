"""The goblin runner once more, in the manner of Warcraft III Reforged: chunky, simple forms
with a hand-painted look, today's proportions and the game's palette.

blender -b --python reforged.py -- [voxel, .004 by default]      writes out/reforged_high.blend
Then low.py -- 1024 reforged, and rig.py -- reforged.
"""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
import sculpt
from sculpt import P, F, SH, EL, WR, KNEE, ANKLE, TOES, GRIP, KNIFE, OUT, VOX, d_, w_, n_, hand, fingers, flip, rgb, mixc, close, cap_plane
from sdf import *

# name: from which clay, triangles, how much of the atlas a surface gets
LOW = {"face": ("skin", 2900, 1.75), "body": ("skin", 2350, .9), "cap": ("cap", 1350, 1.25), "acorn": ("acorn", 150, .9), "scarf": ("scarf", 700, 1.0),
       "tails": ("tails", 420, .85), "jerkin": ("jerkin", 1000, 1.05), "skirt": ("skirt", 760, .95), "flap": ("flap", 280, 1.0), "belt": ("belt", 420, 1.1),
       "strap": ("strap", 300, 1.0), "iron": ("iron", 2000, 1.15), "shoulder": ("shoulder", 460, 1.2), "pouch": ("pouch", 300, .85), "bracers": ("bracers", 560, 1.0),
       "shins": ("shins", 560, .85), "horn": ("horn", 760, .9), "eyes": ("eyes", 180, 2.2), "blade": ("blade", 300, 1.2), "grip": ("grip", 260, .9)}

EYE, EYER = np.array([.081, .196, .996]), .050
MOUTH = [(-.128, .170, .921), (-.078, .236, .893), (-.03, .262, .884), (.03, .262, .886), (.082, .234, .899), (.134, .163, .935)]


# ================= skin =================
def ear(s, wide=1., lift=0.):
    """A plain leaf, hollow in front."""
    base, tip = np.array(P(s * .165, .035, 1.0)), np.array(P(s * .515, -.07, 1.095))
    L = np.linalg.norm(tip - base)
    u = (tip - base) / L
    w = np.array([0, -.72, .69])
    w = unit(w - u * (w @ u))
    v = np.cross(w, u) * s
    u, w, v = u.astype(F), w.astype(F), v.astype(F)

    def f(p):
        q = sub(p, base)
        a, b, c = dot(q, u) / F(L), dot(q, v), dot(q, w)
        t = np.clip(a, 0, 1)
        h = .212 * (t + .1) ** .55 * (1 - t) ** .95 + .002
        b = b - (.012 * np.sin(t * 3.1) - .035 * t * t)
        edge = np.abs(b) - h
        mid = 2.0 * b * b * (1 - .3 * t) - .05 * t * t
        thick = .014 * (1 - .5 * t) + .010 * np.exp(-((edge + .013) / .013) ** 2) * (1 - .5 * t)     # a fat rolled rim
        fold = .010 * np.exp(-((b - .030 * (1 - t)) / .013) ** 2) * step(.04, .16, t) * (1 - step(.40, .75, t))
        slab = np.abs(c - mid - fold * .5) - thick - fold * .5
        return smax(smax(edge, slab, F(.016)), np.abs(a - .5) * F(L) - F(.5 * L), F(.01)) * F(.8)
    return func(f, np.minimum(base, tip) - .13, np.maximum(base, tip) + .13)


def head(c):
    c.add(ball(P(0, .022, 1.045), (.208, .212, .188)))
    c.add(ball(P(0, .105, .945), (.172, .135, .112)), .06)
    c.add(ball(P(0, .108, .878), (.140, .130, .070)), .05)
    c.add(ball(P(0, .222, .846), (.050, .038, .032)), .035)                                     # chin
    c.both("add", tube([P(.070, .222, .945), P(.125, .182, .957), P(.170, .100, .972)], [.022, .034, .026]), .030)   # cheekbones
    c.both("add", ball(P(.112, .070, .872), (.050, .070, .045)), .04)                           # corners of the jaw
    c.both("cut", ball(P(.085, .270, .998), (.058, .066, .040)), .022)                          # sockets
    # A heavy brow, low at the nose.
    c.both("add", tube([P(.010, .250, 1.030), P(.066, .254, 1.046), P(.128, .214, 1.078), P(.166, .150, 1.080)], [.026, .031, .028, .014]), .018)
    for s in (1, -1):
        e = P(s * EYE[0], EYE[1], EYE[2])
        up, low = unit(P(-s * .30, .20, 1)), unit(P(s * .10, .10, -1))
        for n, h, r in ((up, .017, EYER + .012), (low, .026, EYER + .010)):
            lid = ball(e, r)
            c.add(func(lambda p, lid=lid, n=n, h=h: smax(lid[0](p), h - dot(sub(p, e), n), F(.006)), lid[1], lid[2]), .008)
    # The nose: long, hooked, one bump on the bridge.
    c.add(tube([P(0, .212, 1.032), P(0, .278, 1.026), P(0, .334, .994), P(0, .364, .948), P(0, .358, .908)], [.026, .032, .039, .041, .024], 8), .020)
    c.add(ball(P(0, .302, 1.024), (.024, .030, .020)), .016)
    c.add(tube([P(0, .225, .985), P(0, .290, .962), P(0, .335, .940)], [.034, .034, .026], 4), .016)
    c.both("add", ball(P(.031, .292, .938), (.022, .034, .022)), .014)
    c.both("cut", ball(P(.032, .312, .920), (.010, .017, .009)), .006)
    c.add(ball(P(.033, .345, .978), .0095), .006)                                               # wart
    # The mouth: shut in a crooked smirk, a full lower lip.
    c.add(tube([P(x, f + .000, z - .018) for x, f, z in MOUTH], [.006, .013, .017, .017, .013, .006]), .012)
    c.add(tube([P(x, f + .002, z + .015) for x, f, z in MOUTH], [.005, .009, .011, .011, .009, .005]), .014)
    c.cut(tube([P(x, f + .012, z) for x, f, z in MOUTH], [.005, .0075, .009, .009, .0080, .006]), .004)
    c.both("cut", tube([P(.052, .300, .952), P(.100, .256, .930), P(.142, .200, .912)], [.004, .006, .003]), .016)   # from the nose to the mouth
    for s in (1, -1):
        c.add(ear(s), .022)
        c.cut(ball(P(s * .192, .070, .998), (.016, .020, .026)), .016)
    c.cut(ball(P(.372, -.045, .957), (.022, .06, .018), rot(0, 30, 0)), .006)                   # a bite out of the left ear


def body():
    c = Clay((-.60, -.47, -.012), (.60, .30, 1.27), VOX)
    c.add(ball(P(0, .0, .665), (.140, .108, .120)))
    c.add(ball(P(0, .026, .54), (.132, .118, .105)), .06)
    c.add(ball(P(0, -.005, .43), (.122, .104, .08)), .05)
    c.both("add", cone(P(.05, -.01, .80), P(.15, -.005, .755), .052, .050), .045)
    c.add(cone(P(0, -.015, .76), P(0, .03, .90), .078, .082), .05)
    torso = Clay((-.60, -.47, -.012), (.60, .30, 1.27), VOX)
    torso.d = c.d.copy()
    for s in (1, -1):                                                                            # arms: a few big muscles
        A = lambda *q: flip(q, s)
        a, e, w = A(SH, EL, WR)
        c.add(ball(a, (.064, .062, .060)), .035)
        c.add(cone(a, e, .048, .037), .02)
        mid = SH * .5 + EL * .5
        c.add(ball(*A(mid + [.002, .022, .006]), (.036, .036, .050), rot(0, s * -38, 0)), .012)
        c.add(ball(*A(mid + [.014, -.024, .012]), (.032, .032, .054), rot(0, s * -38, 0)), .012)
        c.add(ball(*A(EL + [.008, -.018, -.002]), .029), .014)
        c.add(cone(e, w, .040, .030), .014)
        c.add(ball(*A(EL * .68 + WR * .32 + [.008, .004, .004]), (.039, .041, .054), rot(0, s * -35, 0)), .018)
        c.add(cone(*A(hand(.02, -.013, 0), hand(.062, -.018, 0)), .029, .030), .015)
        c.add(cone(*A(hand(.02, .013, 0), hand(.062, .020, 0)), .029, .030), .015)
        for pts, r in fingers(s < 0):
            c.add(tube(A(*pts), [k * 1.12 for k in r], 5), .005)
            for i in (1, 2):
                c.add(ball(*A(pts[i] - n_ * .006 if len(pts) > 3 else pts[i]), r[i] * 1.24), .005)
    for s in (1, -1):                                                                            # legs
        A = lambda *q: flip(q, s)
        c.add(cone(*A(np.array([.076, 0, .405]), KNEE), .080, .050), .030)
        c.add(ball(*A([.102, .034, .335]), (.054, .054, .074)), .02)
        c.add(ball(*A(KNEE + [.002, .026, .002]), (.036, .026, .036)), .012)
        c.add(cone(*A(KNEE, ANKLE), .046, .032), .018)
        c.add(ball(*A([.120, -.030, .195]), (.041, .041, .058)), .018)
        c.both("add", ball(P(ANKLE[0] + .030, ANKLE[1] + .004, ANKLE[2]), .014), .012)
        c.add(cone(*A([.118, -.040, .040], [.122, -.02, .06]), .039, .036), .02)
        c.add(cone(*A([.121, -.01, .062], [.126, .075, .036]), .041, .036), .02)
        c.add(ball(*A([.124, .072, .027]), (.055, .048, .028)), .018)
        for x, f, k in TOES:
            c.add(tube(A([.122 + x * .74, .07, .036], [.122 + x * 1.04, f - .022, .038], [.122 + x * 1.12, f + .012, .024]), [.025 * k, .0275 * k, .023 * k], 5), .005)
    c.cut(func(lambda p: p[2] - F(.0), (-.3, -.3, -.05), (.3, .2, .004)), .012)                  # flat soles
    head(c)
    c.smooth(1)
    return c, torso


# ================= what it wears =================
CAPC, CAPR = P(0, .032, 1.066), (.229, .236, .182)


def cap():
    """Hide in panels, its tip folded over to the back, on a thick leather band."""
    c = Clay((-.29, -.32, .93), (.29, .42, 1.36), VOX)
    c.add(ball(CAPC, CAPR))
    c.add(tube([P(0, .005, 1.118), P(.004, -.105, 1.180), P(.022, -.220, 1.170), P(.046, -.288, 1.115), P(.056, -.318, 1.035)], [.150, .116, .074, .042, .021], 8), .05)

    def folds(p):                                                                                # three big creases where it bends
        u = np.arctan2(p[2] - 1.03, -p[1] + .16) + .4 * p[0]
        out = 0
        for u0, wide, deep, x0 in ((1.86, .070, .015, .0), (2.24, .060, .016, .015), (2.66, .055, .013, .04)):
            v = (u - u0) / wide
            out = out - deep * (np.exp(-v * v) - .7 * np.exp(-((v - 1.6) / .9) ** 2)) * step(.18, .02, np.abs(p[0] - x0))
        return out * step(1.09, 1.15, p[2])
    c.push(folds)
    c.keep(func(lambda p: -cap_plane(p), (-1, -1, -1), (1, 1, 1)), .01)
    seam = lambda p: p[0] - .17 * np.maximum(0, p[1] - .06)
    c.push(lambda p: -.011 * np.exp(-(seam(p) / .0065) ** 2) + .006 * np.exp(-((np.abs(seam(p)) - .019) / .012) ** 2))
    c.push(lambda p: .006 * fbm(p, 9, 2, 4))

    def band(p):
        out, h = ball(CAPC, CAPR)[0](p), cap_plane(p)
        return smax(np.abs(out - .004) - .0165, np.abs(h - .010) - .027, F(.012))
    c.add(func(band, (-.29, -.32, .95), (.29, .28, 1.2)), .003)
    c.smooth(1)
    # A few fat thongs sew the hide to the band.
    c0 = Clay((-.29, -.32, .93), (.29, .42, 1.36), VOX)
    c0.d = c.d.copy()
    for a in np.radians(np.arange(-165, 180, 30)):
        o, side = np.array([np.sin(a), np.cos(a), 0]), np.array([np.cos(a), -np.sin(a), 0]) * .012

        def on(h, w, lift):
            x, f = np.sin(a) * CAPR[0], .032 + np.cos(a) * CAPR[1]
            z = 0
            for _ in range(8):
                z -= float(cap_plane(np.array([x, -f, z])))
            line = (np.array([x, f, z + h]) - o * .10 + side * w)[None] + o[None] * np.linspace(0, .16, 80)[:, None]
            d = c0.sample(np.array([line[:, 0], -line[:, 1], line[:, 2]], dtype=F))
            i = np.nonzero((d[:-1] < 0) & (d[1:] >= 0))[0]
            return line[i[-1] if len(i) else 50] + o * lift
        c.add(tube([P(*q) for q in (on(.066, .7, -.006), on(.054, .5, .004), on(.034, .2, .004), on(.016, -.2, .003), on(.004, -.5, -.008))], .0085, 4), .002)
    return c


def acorn():
    c = Clay((-.0, .27, .90), (.12, .40, 1.08), VOX * .7)
    a = np.array([.058, -.326, 1.0])
    c.add(ball(P(*(a - [0, 0, .016])), (.033, .033, .043)))
    c.add(ball(P(*(a - [0, 0, .060])), .007), .008)
    c.add(func(lambda p: smax(ball(P(*a), (.041, .041, .031))[0](p), -(p[2] - F(a[2]) + F(.005)), F(.008)), P(*(a + [-.045, .045, -.01])), P(*(a + [.045, -.045, .045]))), 0)
    c.add(tube([P(*(a + [0, 0, .02])), P(*(a + [-.003, .006, .055]))], [.009, .008]), .006)
    return c


def scarf():
    c = Clay((-.23, -.25, .68), (.23, .22, .90), VOX)

    def ring(p):
        x, y = p[0], p[1] + .010
        a = np.arctan2(y, x)
        z0 = .792 - .026 * np.cos(a + 1.57)
        R0 = 1 / np.sqrt((np.cos(a) / .130) ** 2 + (np.sin(a) / .120) ** 2)
        u, v = np.sqrt(x * x + y * y) - R0, p[2] - z0
        t = np.arctan2(v, u)
        folds = .010 * np.sin(t * 3 + a * 2 + .5 + .9 * np.sin(a * 2))                           # thick rolls that wind round the neck
        return (np.sqrt((u / 1.05) ** 2 + (v / .95) ** 2) - .044 - folds) * F(.75)
    c.add(func(ring, (-.23, -.25, .68), (.23, .22, .89)))
    k = np.array([.075, -.118, .80])
    c.add(ball(P(*k), (.041, .036, .038)), .004)
    c.cut(tube([P(*(k + [-.02, -.040, .016])), P(*(k + [.015, -.042, -.014]))], .004), .010)
    c.smooth(1)
    return c


def tails():
    c = Clay((-.10, .08, .62), (.32, .64, .92), VOX * .8)
    for i, (a, b, e, wide) in enumerate(((((.045, -.115, .80)), (.055, -.30, .80), (.07, -.55, .775), .062), ((.095, -.105, .795), (.13, -.24, .768), (.155, -.40, .735), .050))):
        def f(p, i=i, a=a, b=b, e=e, wide=wide):
            t = np.clip((-p[1] - a[1]) / (e[1] - a[1]), 0, 1.0)
            x0 = (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * b[0] + t * t * e[0]
            z0 = (1 - t) ** 2 * a[2] + 2 * t * (1 - t) * b[2] + t * t * e[2]
            x = p[0] - x0
            w = wide * (.45 + .75 * t ** .6)
            folds = .012 * np.sin(x * 62 + t * 4 + i) * (1 - .3 * t) + .016 * np.sin(t * 6.3 + i)
            d = np.abs(p[2] - z0 - folds) - .0085
            end = p[1] - (-e[1] - .060 * np.abs(((x / wide * .9 + .37 * i) % 1) - .5) * 2)
            return smax(smax(d, np.abs(x) - w, F(.008)), smax(end, -p[1] - a[1], F(.004)), F(.007)) * F(.62)
        c.add(func(f, (min(a[0], e[0]) - .12, .09, .66), (max(a[0], e[0]) + .12, .62, .88)))
    return c


def jerkin(torso):
    """Thick leather over the chest, open in a V, with a rolled border."""
    c = Clay((-.24, -.22, .40), (.24, .21, .87), VOX)

    def f(p):
        t = torso.sample(p)
        front = step(.02, -.03, p[1])
        neck = .775 - front * np.maximum(0, .085 - np.abs(p[0]) * .95) + .004 * np.sin(p[0] * 40)
        holes = np.sqrt((np.abs(p[0]) - .205) ** 2 + (p[1] * .9) ** 2 + ((p[2] - .728) * .9) ** 2) - .078
        area = smax(smax(p[2] - neck, .425 - p[2], F(.004)), -holes, F(.01))
        roll = .0065 * np.exp(-((area + .013) / .009) ** 2)
        return smax(np.maximum(t - .0165 - roll, -.012 - t), area, F(.007)) * F(.85)
    c.add(func(f, (-.24, -.21, .41), (.24, .20, .86)))
    c.push(lambda p: -.007 * np.exp(-((p[0] - .012 * np.sin(p[2] * 14)) / .0055) ** 2) * (p[1] < 0))   # the seam down the front
    c.both("cut", tube([P(.052, .150, .70), P(.086, .128, .62), P(.095, .128, .50)], [.003, .005, .003]), .012)
    c.push(lambda p: .004 * fbm(p, 12, 2, 8))
    return c


def strap(torso):
    t = Clay(torso.lo, torso.lo + (torso.n - 1) * torso.v, VOX)
    t.d = torso.d - F(.0175)
    c = Clay((-.23, -.23, .42), (.23, .21, .89), VOX)

    def f(p):
        a = dot(p, sculpt.STRAP_N.astype(F)) - F(sculpt.STRAP_C)
        d = t.sample(p)
        top = np.minimum(p[2] - .785, -.08 - p[0])                    # its top end is hidden under the shoulder plate and the scarf
        return smax(np.maximum(np.maximum(d - .013, -.012 - d), top), np.abs(a) - .028, F(.008))
    c.add(func(f, (-.23, -.22, .43), (.23, .20, .87)))
    return c


SHC, SHR = np.array(P(-.182, .0, .752)), (.092, .096, .080)
SHU = unit(np.array(P(-.62, .10, .80)))


def shoulder():
    """Two leather plates over the knife arm's shoulder."""
    c = Clay((-.32, -.14, .62), (-.05, .14, .88), VOX * .8)
    for k, lo, hi in ((.94, -.022, .050), (1.05, .026, .2)):
        def f(p, k=k, lo=lo, hi=hi):
            h = dot(sub(p, SHC), SHU)
            d = ball(SHC, [r * k for r in SHR])[0](p)
            return smax(np.abs(d) - .0075, smax(lo - h, h - hi, F(.004)), F(.007))
        c.add(func(f, (-.32, -.14, .62), (-.05, .14, .88)), .002)
    return c


def band(R, h0, h1, z=.478, skew=.02):
    """A flat belt round the hips."""
    def f(p):
        x, y = p[0], p[1] + .004
        a = np.arctan2(y, x)
        R0 = 1 / np.sqrt((np.cos(a) / R[0]) ** 2 + (np.sin(a) / R[1]) ** 2)
        u, v = np.sqrt(x * x + y * y) - R0, p[2] - z - skew * np.sin(a) * -1 + .010 * np.cos(a)
        return smax(np.abs(u) - h0, np.abs(v) - h1, F(.009))
    return func(f, (-.21, -.20, .40), (.21, .20, .56))


BELT = (.156, .146)


def belt():
    c = Clay((-.21, -.23, .30), (.21, .20, .56), VOX * .8)
    c.add(band(BELT, .0115, .0270))
    c.add(tube([P(-.052, .150, .496), P(-.088, .166, .47), P(-.098, .168, .40), P(-.092, .164, .355)], [.015, .015, .016, .018], 8, flat=(P(.25, 1, 0), 2.4)), .003)   # the loose end
    return c


def skirt():
    """Heavy leather tabs, one over the other."""
    c = Clay((-.24, -.24, .20), (.24, .22, .53), VOX)
    b = (.163, .150)
    for i, a0 in enumerate(np.radians([28, 62, 98, 134, 180, 226, 262, 298, 332])):
        up = i % 2

        def f(p, a0=a0, up=up, i=i):
            x, y = p[0], p[1]
            r = np.sqrt(x * x + y * y)
            a = np.arctan2(x, -y)
            da = np.arctan2(np.sin(a - a0), np.cos(a - a0))
            R0 = 1 / np.sqrt((np.sin(a) / b[0]) ** 2 + (np.cos(a) / b[1]) ** 2)
            low = (.325 if up else .300) - .014 * (i == 4)
            t = np.clip((.47 - p[2]) / .17, 0, 1)
            u = r - R0 - .012 * t - .006 * up
            w = np.abs(da) * .155 - (.052 - .006 * t)
            return smax(np.abs(u) - .0095, smax(w, smax(low + .5 * np.maximum(0, np.abs(da) * .155 - .018) - p[2], p[2] - .474, F(.004)), F(.010)), F(.009)) * F(.85)
        c.add(func(f, (-.23, -.21, .27), (.23, .21, .49)), .001)
    return c


def flap():
    """The red cloth in front."""
    c = Clay((-.13, -.24, .14), (.13, -.08, .53), VOX * .9)

    def f(p):
        x, y, z = p[0] - .004, -p[1], p[2]
        t = np.clip((.47 - z) / .27, 0, 1.2)
        surf = .163 + .022 * np.sin(t * 2.2) - .9 * x * x + .010 * np.sin(x * 62 + 1.2) * (.25 + t)
        end = .20 + .046 * np.abs(((x * 13.5 + .30) % 1) - .5) * 2 + .25 * np.abs(x)
        return smax(smax(np.abs(y - surf) - .0095, np.abs(x) - .066 * (1 + .14 * t), F(.009)), smax(end - z, z - .482, F(.004)), F(.009)) * F(.75)
    c.add(func(f, (-.12, -.23, .16), (.12, -.1, .5)))
    return c


sculpt.POUCH = POUCH = (P(.172, -.092, .452), rot(6, -8, 38))


def pouch():
    c = Clay((.04, -.03, .33), (.30, .23, .56), VOX * .8)
    m, R = POUCH
    c.add(box(m, (.056, .036, .046), .026, R))
    c.add(ball(np.array(m) + [0, 0, -.012], (.062, .044, .044), R), .02)

    def lid(p):
        q = turn(sub(p, m), R)
        d = box((0, 0, 0), (.060, .040, .050), .024)[0](q) - .008
        low = .008 - .030 * (1 - (q[0] / .07) ** 2)
        return smax(np.abs(d) - .007, low * step(-.03, .02, q[1]) + .03 * step(.02, -.03, q[1]) - q[2], F(.007))
    c.add(func(lid, np.array(m) - .1, np.array(m) + .1), .002)
    return c


def along(A, B):
    A, B = np.array(P(*A)), np.array(P(*B))
    L = np.linalg.norm(B - A)
    u = (B - A) / L
    side = unit(np.cross(u, [0, 1, 0]))
    return A, L, u, side, np.cross(side, u), np.minimum(A, B) - .08, np.maximum(A, B) + .08


FORE = lambda t: .0590 - .0155 * t


def bracers():
    c = Clay((-.46, -.14, .38), (.46, .12, .68), VOX * .8)
    for s in (1, -1):
        A, L, u, side, up, lo, hi = along(EL * [s, 1, 1], WR * [s, 1, 1])

        def f(p):
            q = sub(p, A)
            t, x, y = dot(q, u) / L, dot(q, side), dot(q, up)
            r = np.sqrt(x * x + y * y)
            roll = .0055 * (np.exp(-((t - .19) / .06) ** 2) + np.exp(-((t - .90) / .055) ** 2))
            return smax(np.abs(r - FORE(t) + .006 - roll * .5) - .0105 - roll * .5, np.abs(t - .545) * L - .41 * L, F(.007)).astype(F) * F(.9)
        c.add(func(f, lo, hi))
        out = P(*(-n_ * [s, 1, 1]))
        for t0 in (.36, .74):                                                                     # straps
            def g(p, t0=t0):
                q = sub(p, A)
                t, x, y = dot(q, u) / L, dot(q, side), dot(q, up)
                return smax(np.abs(np.sqrt(x * x + y * y) - FORE(t) - .003) - .007, np.abs(t - t0) * L - .0095, F(.005)).astype(F)
            c.add(func(g, lo, hi), .001)
    return c


def shins():
    c = Clay((-.22, -.13, .06), (.22, .12, .30), VOX * .8)
    for s in (1, -1):
        A, L, u, side, up, lo, hi = along(KNEE * [s, 1, 1], ANKLE * [s, 1, 1])

        def f(p):
            q = sub(p, A)
            t, x, y = dot(q, u) / L, dot(q, side), dot(q, up)
            a = np.arctan2(y, x)
            turns = (t * 4.0 + s * a / (2 * np.pi) + .10 * np.sin(a * 2 + 1)) % 1
            r = np.sqrt(x ** 2 + ((y + .005) / 1.10) ** 2)
            R0 = .0475 + .005 * np.sin(np.clip(t, 0, 1) * 3.1) - .010 * t + .0105 * step(0, .9, turns) * step(1, .93, turns)
            return smax(np.abs(r - R0) - .0100, np.abs(t - .60) * L - .33 * L - .004 * np.sin(a * 3), F(.006)).astype(F) * F(.8)
        c.add(func(f, lo, hi))
    return c


def iron():
    """Everything of iron but the blade: studs, buckles, the plate's rim, plates on the bracers."""
    c = Clay((-.44, -.33, .40), (.44, .29, 1.20), VOX * .85)
    # studs in the cap's band
    for a in np.radians(np.arange(-150, 200, 30)):
        x, f = np.sin(a) * CAPR[0], .032 + np.cos(a) * CAPR[1]
        z = 0
        for _ in range(8):
            z -= float(cap_plane(np.array([x, -f, z])))
        o = np.array([np.sin(a), np.cos(a), 0])
        c.add(ball(P(*(np.array([x, f, z + .010]) + o * .019)), .0145))
    # the shoulder plate's rim, its boss
    lo, hi = (-.33, -.15, .60), (-.04, .15, .89)

    def rim(p):
        h, d = dot(sub(p, SHC), SHU), ball(SHC, [r * 1.05 for r in SHR])[0](p)
        return smax(np.abs(d - .002) - .0115, np.abs(h - .034) - .0125, F(.008))
    c.add(func(rim, lo, hi))
    top = SHC + SHU * .094
    c.add(cone(top - SHU * .008, top + SHU * .004, .026, .021))
    c.add(cone(top, top + SHU * .034, .014, .003), .006)
    # the belt's buckle: a square frame and its tongue
    k, R = np.array(P(-.004, .158, .4985)), rot(4, 0, 0)
    c.add(box(k, (.043, .010, .036), .008, R))
    c.cut(box(k, (.024, .03, .018), .006, R), .003)
    c.add(tube([k + [.030, -.008, 0], k + [0, -.013, .001], k + [-.034, -.009, 0]], .0065, 4), .002)
    # the ring on the strap
    n = sculpt.STRAP_N
    k = np.array(P(-.030, .1525, .660))
    c.add(torus(k, .029, .0085, rot(82, 10, 0)))
    # plates on the forearms, on the outside
    for s in (1, -1):
        A, L, u, side, up, lo, hi = along(EL * [s, 1, 1], WR * [s, 1, 1])
        out = np.array(P(*(-n_ * [s, 1, 1])))
        out = unit(out - u * (out @ u))
        across = np.cross(u, out)

        def f(p):
            q = sub(p, A)
            t, x, y = dot(q, u) / L, dot(q, across), dot(q, out)
            r = np.sqrt(x * x + y * y)
            a = np.arctan2(x, y)
            ridge = .006 * np.maximum(0, 1 - np.abs(a) / .16)
            shape = smax(np.abs(t - .55) * L - .036, np.abs(a) * .05 - .037 + .25 * np.maximum(0, np.abs(t - .55) * L - .020), F(.008))
            return smax(np.abs(r - FORE(t) - .008 - ridge) - .0085, shape, F(.006)).astype(F) * F(.9)
        c.add(func(f, lo, hi))
    # the pouch's stud
    m, R = POUCH
    c.add(ball(np.array(m) + R @ np.array([0, .052, -.014]), .0135))
    return c


def horn():
    """Two fangs, claws, and rings of bone in the ears."""
    c = Clay((-.57, -.46, -.01), (.57, .20, 1.10), VOX * .75)
    for x, f, z, h, r, lean in ((-.070, .240, .876, .043, .0125, -.007), (.076, .236, .881, .047, .0132, .007)):
        c.add(tube([P(x, f, z), P(x + lean * .3, f + .012, z + h * .55), P(x + lean, f + .012, z + h)], [r, r * .8, .002], 5))
    for s in (1, -1):
        for pts, r in fingers(s < 0):
            a, b = pts[-1], pts[-2]
            u = unit(a - b)
            c.add(tube([P(s * q[0], q[1], q[2]) for q in (a - n_ * .003 + u * .002, a + u * .020 - n_ * .002, a + u * .038 + n_ * .007)], [r[-1] * 1.0, r[-1] * .74, .002], 4))
        for x, f, k in TOES:
            c.add(tube([P(s * q[0], q[1], q[2]) for q in ((.122 + x * 1.10, f + .016, .031), (.122 + x * 1.14, f + .040, .030), (.122 + x * 1.18, f + .062, .009))], [.0165 * k, .0135 * k, .002], 4))
        c.add(torus(np.array(P(s * .440, -.030, 1.0)), .029, .0095, rot(78, 0, s * 25)))
    return c


def eyes():
    c = Clay((-.16, -.27, .92), (.16, -.10, 1.08), VOX * .75)
    c.both("add", ball(P(*EYE), EYER))
    return c


# A short heavy chopper: one bevel, one nick.
def blade_edge(t):
    back = .034 + .008 * t - .11 * np.maximum(0, t - .80) ** 1.1
    edge = -(.029 + .044 * np.sin(np.clip(t, 0, 1) * 2.3) ** 1.2 - .030 * t * t)
    return back, edge


def blade():
    c = Clay((-.46, -.56, .30), (-.28, -.10, .56), VOX * .7)
    x0, f0, z0 = KNIFE

    def f(p):
        x, u, z = p[0] - x0, -p[1] - f0 - .078, p[2] - z0
        t = np.clip(u / .345, 0, 1)
        back, edge = blade_edge(t)
        flat = np.clip((z - edge) / .030, 0, 1)                                                  # the bevel
        thick = .0145 * (.12 + .88 * flat) * (1 - .25 * t)
        d = smax(np.abs(x) - thick, np.maximum(z - back, edge - z), F(.004))
        return smax(d, np.maximum(-u - .02, u - .345 + .55 * np.maximum(0, z) - .1 * np.minimum(0, z)), F(.003)) * F(.7)
    c.add(func(f, (-.44, -.56, .32), (-.30, -.12, .56)))
    c.cut(ball(P(x0, f0 + .078 + .20, z0 - .070), (.05, .012, .020)), .002)
    return c


def grip():
    c = Clay((-.46, -.25, .34), (-.28, .09, .58), VOX * .75)
    x0, f0, z0 = KNIFE
    c.add(cone(P(x0, f0 - .075, z0), P(x0, f0 + .07, z0), .0165, .0165))
    c.push(lambda p: .0032 * np.sin(p[1] * 300 + np.arctan2(p[2] - z0, p[0] - x0)))
    c.add(ball(P(x0, f0 - .094, z0), (.026, .021, .026)), .003)
    c.add(box(P(x0, f0 + .070, z0 - .002), (.024, .0125, .054), .008))
    return c


# ================= paint =================
def tile(h, p):
    return np.tile(rgb(h), (p.shape[1], 1))


def brush(p, seed, along=(1, 1, 1), scale=13):
    """Broad strokes: patches with fairly hard sides, -1..1."""
    v = fbm(p * np.array(along, dtype=F).reshape(3, 1), scale, 2, seed)
    return step(-.16, .04, v) + step(.10, .24, v) - 1


def painted(c, light, dark, p, n, cav, seed, along=(1, 1, 1), scale=13, edge=.7, strokes=.16, top=.42):
    """What a painter does to a form: light above, dark below, broad strokes, bright edges, dark creases."""
    fine, wide = cav
    light, dark = rgb(light), rgb(dark)
    b = brush(p, seed, along, scale)
    c = mixc(c, light, step(-.15, .85, n[2] + .10 * b - .15 * n[1]) * top)
    c = mixc(c, dark, step(.25, -.85, n[2] + .10 * b) * .50)
    c = mixc(c, dark, step(.02, .26, wide) * .50)
    c = mixc(c, light, step(.03, .22, -wide) * .34)
    c = c * (1 + strokes * (b + .7 * brush(p, seed + 50, along, scale * 2.6)))[:, None]
    c = mixc(c, np.minimum(1, light * 1.22), step(.04, .16, -fine) * edge)
    return mixc(c, dark * .55, step(.05, .22, fine) * .75)


def paint_skin(p, n, cav, ao):
    ax = np.abs(p[0])
    q = np.stack([ax, p[1], p[2]])
    c = tile(0x64a82c, p)
    face = step(.84, .88, p[2]) * step(.24, .20, ax)
    # paler low on the face, on the cheekbones and the insides of the arms
    c = mixc(c, rgb(0x9fcb4a), face * step(.955, .87, p[2]) * step(-.02, -.12, p[1]) * .45)
    c = mixc(c, rgb(0xa6d04e), close(q, P(.128, .190, .960), .062) * .55)
    c = mixc(c, rgb(0x8dbd3d), step(-.24, -.33, p[1]) * step(1.05, 1.0, p[2]) * face * .75)       # the nose
    c = mixc(c, rgb(0xc8a04a), close(p, P(0, .372, .925), .060) * .50)
    # the ears, warm inside
    ear_ = step(.205, .235, ax) * step(.86, .90, p[2])
    w = np.array([0, -.72, .69], dtype=F)
    L = np.clip((ax - .165) / .35, 0, 1)
    h = .212 * (L + .1) ** .55 * np.maximum(0, 1 - L) ** .95
    across = (p[2] - 1.0 - .095 * L) * .72 + (p[1] + .035 - .105 * L) * .69 - .012 * np.sin(L * 3.1) + .035 * L * L
    inner = ear_ * step(-.05, .30, dot(n, w)) * step(1.12, .80, np.abs(across) / (h + .004))
    c = painted(c, 0xa9d94e, 0x35661f, p, n, cav, 3, scale=11, edge=.70, strokes=.10)
    warm = mixc(tile(0xc8673f, p), rgb(0x8f3f2a), step(.50, .0, L) * .6)
    c = mixc(c, painted(warm, 0xe8996a, 0x7a3322, p, n, cav, 4, scale=11, edge=.45, strokes=.10, top=.25), inner * .95)
    # dark round the eyes, dark green brows, the line of the mouth
    c = mixc(c, rgb(0x22301a), close(q, P(.083, .235, .996), .070, .66) * step(1.040, 1.022, p[2] - ax * .34 + .02) * .82)
    brow = tube([P(.018, .272, 1.040), P(.068, .278, 1.056), P(.130, .234, 1.088), P(.172, .165, 1.092)], [.012, .018, .016, .006])[0](q)
    c = mixc(c, mixc(tile(0x33591a, p), rgb(0x5b8d2a), step(-.02, .8, n[2]) * .5), step(.004, -.003, brow) * .92)
    m = tube([P(x, f + .006, z) for x, f, z in MOUTH], [.003, .0065, .008, .008, .007, .003])[0](p)
    c = mixc(c, rgb(0x86502c), step(.020, .007, m) * .45)
    c = mixc(c, rgb(0x32100f), step(.003, -.002, m) * .95)
    # knuckles, knees and toes a little warmer
    warm = np.maximum.reduce([close(q, P(KNEE[0], KNEE[1] + .05, KNEE[2]), .045) * .35, step(.10, .15, -p[1]) * step(.07, .05, p[2]) * .35, step(.40, .43, ax) * step(.50, .45, p[2]) * step(.2, .3, p[2]) * .28])
    c = mixc(c, rgb(0xb0a03a), warm)
    return mixc(c, rgb(0x2c4a1c) * .6, step(.004, .0015, p[2])), .72, rgb(0x1c4440)


def stuff(base, light, dark, seed, shade=0x3a1c18, rough=.8, **k):
    return lambda p, n, cav, ao: (painted(tile(base, p), light, dark, p, n, cav, seed, **k), rough, rgb(shade))


def paint_cap(p, n, cav, ao):
    out, h = ball(CAPC, CAPR)[0](p), cap_plane(p)
    c = painted(tile(0xac7431, p), 0xe3b25c, 0x6e4418, p, n, cav, 5, (1, 1, .6), 9, .85, .13)
    seam = np.abs(p[0] - .17 * np.maximum(0, p[1] - .06))
    c = mixc(c, rgb(0x4a2a12), step(.0085, .004, seam) * (h > .045) * .85)
    b = painted(tile(0x5b4029, p), 0x93683f, 0x2f1d12, p, n, cav, 6, (1, 1, 3), 14, .75, .12)
    c = mixc(c, b, step(.040, .034, h))
    # the thongs stand out of both
    a = np.arctan2(p[0], -p[1] - .032)
    k = np.radians(30)
    off = np.abs(((a + np.radians(165) + k / 2) % k) - k / 2) * .24
    bone = painted(tile(0xcbb27a, p), 0xf3e2ad, 0x7a5c34, p, n, cav, 7, scale=20, edge=.6)
    return mixc(c, bone, step(.0125, .0085, off) * step(.000, .006, h) * step(.076, .070, h) * step(.0055, .0085, cavity_out(p, out, h))), .82, rgb(0x3a1c18)


def cavity_out(p, out, h):
    """How far a point stands proud of the cap and its band."""
    return np.where(h > .037, out - .003, out - .0205) + .0085 * (h <= .037)


def paint_acorn(p, n, cav, ao):
    cup = step(.994, .998, p[2])
    c = painted(tile(0x9a5f2c, p), 0xd99a4e, 0x5a3218, p, n, cav, 3)
    return mixc(c, painted(tile(0x5b4029, p), 0x93683f, 0x2f1d12, p, n, cav, 4, scale=60, strokes=.25), cup), .6, rgb(0x3a1c18)


def paint_jerkin(p, n, cav, ao):
    c = painted(tile(0x7c4d2b, p), 0xbb8450, 0x3e2314, p, n, cav, 12, (1, 1, .45), 10, .85, .17)
    return c, .8, rgb(0x33181c)


def paint_flap(p, n, cav, ao):
    c = painted(tile(0xa83a26, p), 0xdc6d44, 0x5e1a18, p, n, cav, 21, (2, 1, .4), 12, .60, .10)
    z = p[2] - .25 * np.abs(p[0])
    return mixc(c, rgb(0xe0b46a), step(.006, .003, np.abs(z - .262)) * .85), .92, rgb(0x3a1030)


def paint_shins(p, n, cav, ao):
    return painted(tile(0xb09664, p), 0xe2cd98, 0x5f4a2c, p, n, cav, 31, scale=14, edge=.55), .92, rgb(0x33241c)


def metal(base, light, dark, seed, rust=.5):
    """Painted iron: a bright sky, a dark horizon, warm light from below; worn bright on the edges."""
    def paint(p, n, cav, ao):
        b = brush(p, seed, (1, .5, 1), 16)
        v = n[2] + .12 * b - .25 * n[1]
        c = tile(base, p)
        c = mixc(c, rgb(light), step(.25, .75, v) * .75)
        c = mixc(c, rgb(dark), step(.25, .02, v) * step(-.55, -.25, v) * .75)
        c = mixc(c, rgb(0x9a7a5c), step(-.35, -.8, v) * .5)
        c = mixc(c, rgb(0x8f5b38), step(.02, .20, cav[1] + .05 * b) * rust)
        c = c * (1 + .08 * b)[:, None]
        c = mixc(c, rgb(0xd5dad8), step(.06, .22, -cav[0]) * .65)
        return mixc(c, rgb(0x231d1e), step(.05, .22, cav[0]) * .8), .5, rgb(0x2a2434)
    return paint


def paint_blade(p, n, cav, ao):
    c, r, s = metal(0x8d98a2, 0xcdd6da, 0x5a6470, 41, .25)(p, n, cav, ao)
    u, z = -p[1] - KNIFE[1] - .078, p[2] - KNIFE[2]
    t = np.clip(u / .345, 0, 1)
    back, edge = blade_edge(t)
    h = z - edge
    flat = np.abs(n[0]) > .35
    b = brush(p, 43, (1, .35, 1), 22)
    face = mixc(mixc(tile(0x76818c, p), rgb(0xa9b4bb), step(0, 1, t) * .6), rgb(0x5a636e), step(-.2, .8, b) * .35)
    c = mixc(c, face, flat * step(.030, .034, h) * .85)
    c = mixc(c, rgb(0xdfe6e6) * (1 + .06 * b)[:, None], flat * step(.030, .026, h) * .85)
    return mixc(c, rgb(0xffffff), step(.007, .003, h) * .7), r, s


def paint_horn(p, n, cav, ao):
    c = painted(tile(0xd9c795, p), 0xfff3d2, 0x8a6a3e, p, n, cav, 17, scale=30, edge=.5)
    claws = step(.80, .70, p[2])
    dark = painted(tile(0x5b3a22, p), 0xb08a5a, 0x2a170e, p, n, cav, 18, scale=30, edge=.6)
    return mixc(c, dark, claws), .55, rgb(0x3a2418)


def paint_eyes(p, n, cav, ao):
    ax = np.stack([np.abs(p[0]), p[1], p[2]])
    side = np.sign(p[0])
    fwd = unit(P(-.12, 1, -.05)).astype(F)
    q = sub(ax, P(*EYE)) / F(EYER)
    r = np.arccos(np.clip(dot(q, fwd), -1, 1))
    c = mixc(tile(0xfff27a, p), rgb(0xf6b83a), step(.75, 1.15, r) * .7)                           # yellow all over, as today
    c = mixc(c, rgb(0x8a4a14), step(1.1, 1.45, r) * .7)
    up = -.16 * q[1] * 0 + q[0] + .13
    c = mixc(c, rgb(0x160b0a), step(1.10, .90, np.sqrt((up / .15) ** 2 + ((q[2] + .05) / .46) ** 2)))
    glint = step(.15, .11, np.sqrt((p[0] - side * EYE[0] + .014) ** 2 + (p[2] - EYE[2] - .010) ** 2) / F(EYER))
    return mixc(c, np.ones(3, F), glint), .3, rgb(0xb08a40)


def save(name, clay, paint, clays):
    pts, quads = clay.mesh()
    n = clay.normals(pts)
    p = pts.T.astype(F)
    ao = occlusion(clays, pts, n)
    c, r, shade = paint(p, n, (clay.cavity(pts, .008), clay.cavity(pts, .022)), ao)
    c = np.clip(c * mixc(np.tile(shade * 1.5 + .16, (len(pts), 1)), np.ones(3, F), step(.10, .80, ao)), 0, 1)
    me = bpy.data.meshes.new(name)
    me.from_pydata(pts.tolist(), [], quads.tolist())
    me.shade_smooth()
    buried = np.zeros(len(pts), dtype=np.int32)          # never seen: the low mesh leaves it out
    deep = {"shoulder": .014, "scarf": .014, "iron": .014, "jerkin": .0012}.get(name, .0045)
    for other in clays:
        if other is not clay:
            buried |= (other.sample(p) < -deep).astype(np.int32)
    me.attributes.new("buried", "INT", "POINT").data.foreach_set("value", buried)
    me.color_attributes.new("Col", "FLOAT_COLOR", "POINT").data.foreach_set("color", np.concatenate([c, np.ones((len(c), 1))], 1).astype(F).ravel())
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    v = t.nodes.new("ShaderNodeVertexColor")
    v.layer_name = "Col"
    t.links.new(v.outputs["Color"], t.nodes["Principled BSDF"].inputs["Base Color"])
    t.nodes["Principled BSDF"].inputs["Roughness"].default_value = r
    me.materials.append(m)
    print("  %-10s %7d quads" % (name, len(quads)), flush=True)


if __name__ == "__main__":
    began = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    skin, torso = body()
    red = stuff(0xa83a26, 0xdc6d44, 0x5e1a18, 20, 0x3a1030, .92, scale=10, edge=.55, strokes=.09)
    parts = {
        "skin": (skin, paint_skin), "cap": (cap(), paint_cap), "acorn": (acorn(), paint_acorn), "scarf": (scarf(), red), "tails": (tails(), red),
        "jerkin": (jerkin(torso), paint_jerkin), "skirt": (skirt(), stuff(0x5e3220, 0x9c5c38, 0x331a0f, 14, along=(1, 1, .4), strokes=.2, edge=.85)), "flap": (flap(), paint_flap),
        "belt": (belt(), stuff(0x3a2418, 0x7d5636, 0x1c100a, 15, edge=.85)), "strap": (strap(torso), stuff(0x3c2215, 0x7e5230, 0x1c0f09, 16, edge=.85)), "iron": (iron(), metal(0x6d747c, 0xa3adb3, 0x363a45, 19)),
        "shoulder": (shoulder(), stuff(0x8a5128, 0xc98a4c, 0x45240f, 22)), "pouch": (pouch(), stuff(0x8a5128, 0xc98a4c, 0x45240f, 13)),
        "bracers": (bracers(), stuff(0x6b3f22, 0xa8703e, 0x331a0f, 24)), "shins": (shins(), paint_shins), "horn": (horn(), paint_horn), "eyes": (eyes(), paint_eyes),
        "blade": (blade(), paint_blade), "grip": (grip(), stuff(0x5b3218, 0xa8683a, 0x2b160c, 25)),
    }
    clays = [c for c, _ in parts.values()]
    for name, (clay, paint) in parts.items():
        save(name, clay, paint, clays)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "reforged_high.blend"))
    print("saved %.1fs" % (time.time() - began))

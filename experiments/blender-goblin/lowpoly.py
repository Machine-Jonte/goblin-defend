"""The cartoon goblin with the cartoon taken out: hard facets, few triangles, today's colours.

blender -b --python lowpoly.py
Every shape is laid by hand as rings of a few corners; one flat colour per facet, no textures. How much
light reaches a facet is worked out here and painted into its colour. Writes out/lowpoly_low.blend for rig.py.
"""
import bpy, bmesh, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import sdf
from sdf import Clay, ball, cone

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
A = lambda *q: np.array(q, dtype=float)              # to the left, to the front, up
unit = lambda v: v / np.linalg.norm(v)
rng = np.random.default_rng(4)
tau = 2 * math.pi

# today's colours
SKIN, LIGHT, SHADE, PINK = 0x6db034, 0xa8d94c, 0x3f7420, 0xd87448       # a little up: the shade painted in takes it back
RED, REDTIP, HIDE, UMBER = 0xa63a26, 0xc65a38, 0x7c4526, 0x5b3218
CAP, CAPTOP, BARK, ROPE = 0xb98232, 0xdcae58, 0x4a2d18, 0xd9bd84
POUCH, IVORY, EYE, INK = 0x8a5128, 0xefe3c0, 0xfff27a, 0x1c2312
GLOW = .25                                           # how the game's own unit shader knows an eye

HIP, KNEE, ANKLE = A(.074, 0, .375), A(.104, .036, .225), A(.110, -.022, .080)
SH, EL, WR = A(.128, -.004, .645), A(.222, -.022, .545), A(.306, .032, .440)
D_ = unit(WR - EL)
W_ = unit(A(0, 1, 0) - D_ * D_[1])
N_ = np.cross(D_, W_)
N_ = -N_ if N_[0] > 0 else N_
hand = lambda d, w, n: WR + (D_ * d + W_ * w + N_ * n) * .96

shells = []                                          # part, corners, faces, colour, kind


def shell(part, v, f, col, kind=1.):
    shells.append((part, np.array(v, dtype=float), f, col if callable(col) else (lambda c, n, col=col: col), kind))


def loft(part, rings, col, kind=1., wrap=False, ends=(True, True), mirror=False):
    """Skin over rings of corners; a ring of one corner is a tip."""
    v, at = [], []
    for r in rings:
        r = np.atleast_2d(r)
        at.append((len(v), len(r)))
        v += list(r)
    f = []
    for i in range(len(rings) if wrap else len(rings) - 1):
        (a, na), (b, nb) = at[i], at[(i + 1) % len(rings)]
        n = max(na, nb)
        for k in range(n):
            j = (k + 1) % n
            q = [a + k % na, a + j % na, b + j % nb, b + k % nb]
            q = [x for m, x in enumerate(q) if x not in q[:m]]
            if len(q) > 2:
                f.append(q)
    if not wrap:
        for (a, n), on in ((at[0], ends[0]), (at[-1], ends[1])):
            if n > 2 and on:
                f.append(list(range(a, a + n)))
    for s in ((1, -1) if mirror else (1,)):
        shell(part, np.array(v) * [s, 1, 1], f, col, kind)


def ring(c, t, ru, rw, n, ref=(1, 0, 0), turn=.5):
    t = unit(np.array(t, dtype=float))
    u = unit(np.array(ref, dtype=float) - t * (t @ ref))
    w = np.cross(t, u)
    return np.array([c + u * ru * math.cos((k + turn) / n * tau) + w * rw * math.sin((k + turn) / n * tau) for k in range(n)])


def tube(pts, radii, n, ref=(1, 0, 0), turn=.5, first=None, last=None):
    pts, out = [np.array(p, dtype=float) for p in pts], []
    for i, (p, r) in enumerate(zip(pts, radii)):
        ru, rw = r if isinstance(r, tuple) else (r, r)
        if ru == 0:
            out.append(p)
            continue
        t = unit(pts[min(i + 1, len(pts) - 1)] - p) if i < len(pts) - 1 else 0
        t = t + (unit(p - pts[i - 1]) if i else 0)
        t = first if i == 0 and first is not None else last if i == len(pts) - 1 and last is not None else t
        out.append(ring(p, t, ru, rw, n, ref, turn))
    return out


def rough(rings, by):
    return [r + rng.normal(0, by, np.shape(r)) if np.ndim(r) > 1 else r for r in rings]


# ================= the body =================
belly = lambda c, n: LIGHT if n[1] > .80 and .43 < c[2] < .60 else SKIN
torso = tube([A(0, 0, .345), A(0, .012, .415), A(0, .010, .49), A(0, .002, .575), A(0, -.006, .645), A(0, -.004, .70), A(0, .010, .79)],
             [(.100, .088), (.124, .114), (.115, .106), (.130, .097), (.124, .086), (.072, .066), (.064, .062)], 8, first=A(0, 0, 1), last=A(0, 0, 1))
loft("skin", torso, belly)
loft("skin", tube([SH + A(-.055, .0, .006), SH, SH + (EL - SH) * .5, EL, EL + (WR - EL) * .42, WR + D_ * .012],
                  [.046, .062, .053, .040, .053, .036], 6, ref=(0, 1, 0)), SKIN, mirror=True)
loft("skin", tube([HIP + A(-.004, 0, .03), HIP + (KNEE - HIP) * .35, KNEE + A(0, 0, .012), KNEE + (ANKLE - KNEE) * .32 + A(0, -.012, 0), ANKLE],
                  [(.074, .080), (.074, .080), (.053, .055), (.057, .063), .038], 6, ref=(0, 1, 0)), SKIN, mirror=True)


def foot():
    def sec(f, x, w, lo, hi):                          # flat underneath, a ridge on top
        return np.array([A(x - w, f, lo), A(x - w * .9, f, (lo + hi) * .5), A(x - w * .3, f, hi), A(x + w * .5, f, hi * .96), A(x + w, f, (lo + hi) * .42), A(x + w, f, lo)])
    loft("skin", [sec(-.075, .106, .026, .008, .050), sec(-.045, .108, .036, .003, .090), sec(.012, .110, .036, .003, .098), sec(.075, .116, .054, .003, .060), sec(.105, .118, .056, .004, .046)], SKIN, mirror=True)
    for x, f, l in ((-.038, .10, .050), (.004, .104, .062), (.046, .098, .046)):
        c = .118 + x
        toe = lambda f, w, h: np.array([A(c - w, f, .003), A(c - w * .8, f, h * .7), A(c, f, h), A(c + w * .8, f, h * .7), A(c + w, f, .003)])
        loft("skin", [toe(f - .012, .019, .042), toe(f + l * .55, .021, .040), toe(f + l, .013, .024)], SKIN, mirror=True)
        g = f + l - .012
        loft("claws", [np.array([A(c - .011, g, .008), A(c, g, .030), A(c + .011, g, .008)]), A(c, g + .042, .004)], IVORY, mirror=True)


def fingers(s):
    m = A(s, 1, 1)
    loft("skin", [ring(hand(*q) * m, D_ * m, w, n, 6, W_ * m, 0) for q, w, n in (((-.012, 0, 0), .028, .026), ((.022, 0, .002), .043, .030), ((.066, 0, .004), .049, .027), ((.086, 0, .008), .040, .020))], SKIN)
    for w in (-.034, 0, .034):
        pts = [hand(.074, w, .004), hand(.112, w * 1.2, .010), hand(.136, w * 1.25, .044)] if s > 0 else [hand(.074, w, .004), hand(.116, w, .020), hand(.108, w, .060), hand(.074, w, .068)]
        loft("skin", tube([p * m for p in pts], [.0195, .0185, .010] if s > 0 else [.020, .020, .019, .014], 4, W_ * m), SKIN)
    pts = [hand(.012, .028, .010), hand(.044, .066, .026), hand(.074, .074, .052)] if s > 0 else [hand(.012, .026, .012), hand(.050, .058, .050), hand(.092, .030, .084)]
    loft("skin", tube([p * m for p in pts], [.022, .020, .011], 4, N_ * m), SKIN)


foot(), fingers(1), fingers(-1)

# ================= the head =================
HALF = [(.722, [(0, .098), (.034, .092), (.052, .062), (.060, .030), (.056, -.02), (.038, -.055), (0, -.07)]),
        (.758, [(0, .172), (.046, .160), (.098, .108), (.118, .040), (.112, -.04), (.074, -.10), (0, -.12)]),
        (.812, [(0, .192), (.066, .176), (.136, .126), (.164, .044), (.156, -.055), (.102, -.142), (0, -.168)]),
        (.866, [(0, .186), (.070, .172), (.160, .136), (.188, .040), (.178, -.065), (.116, -.162), (0, -.190)]),
        (.910, [(0, .180), (.058, .150), (.142, .118), (.186, .040), (.184, -.070), (.120, -.170), (0, -.200)]),
        (.965, [(0, .206), (.074, .196), (.156, .136), (.190, .030), (.186, -.076), (.120, -.176), (0, -.196)]),
        (1.02, [(0, .170), (.066, .158), (.130, .110), (.150, .020), (.140, -.060), (.090, -.120), (0, -.135)])]


def round_(z, half):
    left = [A(x * 1.07, f, z) for x, f in half]
    return np.array(left + [q * [-1, 1, 1] for q in left[-2:0:-1]])


face = lambda c, n: LIGHT if c[2] < .80 and n[1] > .55 and abs(c[0]) < .06 else SKIN
head = [A(0, .025, .700)] + [round_(*h) for h in HALF] + [A(0, 0, 1.06)]
loft("head", head, face)
loft("head", tube([A(0, .150, .935), A(0, .238, .934), A(0, .326, .892), A(0, .362, .818), A(0, .350, .780)], [(.030, .030), (.043, .042), (.050, .045), (.035, .030), 0], 6, turn=0),
     lambda c, n: LIGHT if c[1] > .30 and n[2] > -.3 else SKIN)
for s in (1, -1):                                      # nostril wings
    loft("head", tube([A(s * .034, .160, .872), A(s * .040, .222, .888), A(s * .018, .290, .872)], [.022, .026, 0], 4), SKIN)
# ears: a hard rim round a hollow
def ear(p, up, half, deep):
    up = unit(np.array(up, dtype=float))
    front = unit(np.cross(A(.93, -.30, .21), up))
    front = front if front[1] > 0 else -front
    p = np.array(p)
    return np.array([p + up * half, p + up * half * .60 + front * deep * .5, p - front * deep * .6, p - up * half * .62 + front * deep * .5, p - up * half, p - front * deep * 1.7])


EARS = [ear((.166, .015, .885), (0, -.25, 1), .040, .016), ear((.268, -.012, .915), (-.22, -.75, 1), .092, .022), ear((.398, -.056, .966), (-.25, -.80, 1), .074, .018), ear((.494, -.095, 1.000), (-.25, -.80, 1), .036, .010), A(.575, -.130, 1.022)]
loft("ears", EARS, SKIN, mirror=True)

# --- the face ---
for s in (1, -1):
    m = A(s, 1, 1)
    D, U, C = unit(A(.46, 1, .06)), None, A(.084, .152, .912)
    U = unit(np.cross(D, A(0, 0, 1)))
    U = U if U[0] > 0 else -U
    Z = unit(np.cross(U, D))
    Z = Z if Z[2] > 0 else -Z
    at = lambda u, w, d: (C + U * u + Z * w + D * d) * m
    shape = [(-.050, -.020), (-.030, .006), (.012, .027), (.050, .038), (.046, .006), (.018, -.020), (-.022, -.029)]
    loft("eyes", [np.array([at(u * 1.20, w * 1.32, -.035) for u, w in shape]), np.array([at(u * 1.20, w * 1.32, .002) for u, w in shape])], INK)
    loft("eyes", [np.array([at(u * .88, w * .92, .001) for u, w in shape]), np.array([at(u * .84, w * .88, .007) for u, w in shape])], EYE, GLOW)
    px = -.006
    loft("eyes", [np.array([at(px + u, w + .001, d) for u, w in ((-.011, 0), (0, .023), (.011, .002), (0, -.021))]) for d in (.004, .011)], INK)
    # a heavy angry brow
    b = lambda x, f, z, h, d: np.array([A(x, f - .035, z - h), A(x, f + d, z - h * .8), A(x, f + d * .7, z + h * .6), A(x, f - .035, z + h)]) * m
    loft("brows", [b(.012, .190, .930, .010, .016), b(.050, .190, .946, .020, .026), b(.110, .160, .974, .020, .024), b(.178, .092, .998, .008, .008)], SHADE)

hv, hf = shells[[i for i, q in enumerate(shells) if q[0] == "head"][0]][1:3]
HEADT = BVHTree.FromPolygons([Vector(q) for q in hv], hf)


def on_head(x, z, lift):
    h = HEADT.ray_cast(Vector((x, .6, z)), Vector((0, -1, 0)))
    return A(x, h[0].y + lift, z)


grin = lambda u: .792 + .046 * u * u + .010 * u
xs = np.linspace(-1, 1, 9)
up_ = [on_head(u * .112, grin(u) + .017 * (1 - u ** 4), .005) for u in xs]
lo_ = [on_head(u * .112, grin(u) - .021 * (1 - u ** 4), .005) for u in xs]
mv = up_ + lo_
shell("mouth", mv, [[i, i + 1, 9 + i + 1, 9 + i] for i in range(8)], 0x3a1216)
for u, w, h, d in ((-.60, .013, .034, -1), (.62, .013, .036, -1), (-.24, .009, .018, -1), (.24, .009, .018, -1), (-.42, .011, .026, 1), (.40, .012, .028, 1), (.02, .009, .017, 1)):
    x, z = u * .112, grin(u) + (.018 if d < 0 else -.022)
    r = [on_head(x - w, z, .003), on_head(x + w, z, .003), on_head(x, z, .016)]
    loft("teeth", [np.array(r), on_head(x, z + d * h, .010)], IVORY)

# ================= what it wears =================
loft("cap", rough(tube([A(0, -.004, .985), A(0, -.012, 1.050), A(.004, -.036, 1.118), A(.012, -.084, 1.176), A(.030, -.172, 1.206), A(.056, -.268, 1.168), A(.078, -.334, 1.082), A(.086, -.352, .990)],
                       [(.216, .218), (.214, .212), (.182, .176), (.132, .126), .088, .064, .045, .021], 9, turn=.25, first=A(0, -.30, 1)), .004),
     lambda c, n: CAPTOP if n[2] > .52 else CAP)
R = 10
rim = lambda a, k=1.: A(.222 * k * math.cos(a), -.004 + .224 * k * math.sin(a), .985 + .067 * k * math.sin(a))
band = []
for i in range(R):
    a = (i + .5) / R * tau
    o, out, upw = rim(a), unit(A(math.cos(a), math.sin(a), .30 * math.sin(a))), A(0, -.29, .957)
    band.append(np.array([o - out * .02 - upw * .026, o + out * .016 - upw * .022, o + out * .010 + upw * .024, o - out * .02 + upw * .030]))
loft("rim", band, BARK, wrap=True)
for i in range(R):                                     # rope stitches over the band
    a = i / R * tau
    o, out, upw = rim(a), unit(A(math.cos(a), math.sin(a), .30 * math.sin(a))), A(0, -.29, .957)
    side = unit(np.cross(out, upw))
    p = [o + out * .006 - upw * .040, o + out * .020 - upw * .002, o + out * .002 + upw * .054]
    loft("stitches", [p[0]] + [np.array([p[1] - side * .012, p[1] + out * .008, p[1] + side * .012]), p[2]], ROPE)
loft("cup", tube([A(.086, -.352, 1.012), A(.087, -.354, .994), A(.088, -.355, .976)], [.014, .036, .037], 6), BARK)
loft("acorn", tube([A(.088, -.355, .978), A(.089, -.356, .948), A(.090, -.357, .910)], [.031, .029, 0], 6), 0xa8642a)


def hoop(part, c, r, thick, n, k, col, tilt=0, squash=1., wob=0.):
    rs = []
    for i in range(n):
        a = i / n * tau
        out = A(math.cos(a), math.sin(a) * squash, 0)
        q = np.array(c) + out * r + A(0, 0, math.sin(a) * tilt)
        t = thick * (1 + wob * (1 if i % 2 else -1))
        rs.append(np.array([q + (out * math.cos((j + .5) / k * tau) + A(0, 0, 1) * math.sin((j + .5) / k * tau)) * t for j in range(k)]))
    loft(part, rs, col, wrap=True)


red = lambda c, n: REDTIP if n[2] > .72 else RED
hoop("scarf", (0, .010, .738), .096, .043, 9, 4, red, .020, .98, .10)
hoop("scarf", (0, .018, .690), .106, .033, 8, 3, red, -.014, .96, -.10)
loft("scarf", rough([ring(A(.066, -.100, z), A(0, 0, 1), r, r, 6) if r else A(.066, -.100, z) for z, r in ((.768, 0), (.752, .030), (.715, .034), (.690, 0))], .003), red)
for pts, half in (([(.066, -.115, .725), (.080, -.215, .745), (.092, -.330, .728), (.104, -.455, .742)], [.022, .042, .056, .062]), ([(.076, -.112, .705), (.128, -.198, .702), (.168, -.290, .684), (.204, -.372, .690)], [.020, .036, .046, .050])):
    rs = []
    for i, (p, h) in enumerate(zip(pts, half)):
        p, upw = np.array(p), unit(A(.30, 0, 1))
        t = A(.98, .1, -.3) * .007
        rs.append(np.array([p - upw * h, p + t * (1 + i % 2), p + upw * h, p - t * (1 + i % 2)]))
    d = unit(np.array(pts[-1]) - np.array(pts[-2]))
    rs[-1] = rs[-1] + np.array([d * .050, d * -.030, d * .062, d * -.030])       # a swallowtail
    loft("tails", rs, lambda c, n, e=pts[-2][1]: REDTIP if c[1] < e - .04 else RED)

n = 12
zig = lambda i: (.232 if i % 2 else .286) + (.018 if i % 3 == 0 else 0)
girth = lambda i, z, k=0.: A((.130 + (.400 - z) * .36 - k) * math.cos(i / n * tau), .006 + (.121 + (.400 - z) * .36 - k) * math.sin(i / n * tau), z)
loft("hide", [np.array([girth(i, .402) for i in range(n)]), np.array([girth(i, .335) for i in range(n)]), np.array([girth(i, zig(i)) for i in range(n)]), np.array([girth(i, zig(i) + .004, .012) for i in range(n)]), np.array([girth(i, .390, .016) for i in range(n)])],
     lambda c, n: HIDE if c[2] > .30 else 0x693a20, wrap=True)
fl = []
for z, w, f in ((.396, .054, .144), (.315, .062, .170), (.225, .070, .194), (.165, .066, .206)):
    fl.append(np.array([A(-w, f, z), A(-w * .1, f + .010, z), A(w, f, z), A(w, f - .009, z), A(-w * .1, f, z), A(-w, f - .009, z)]))
fl[-1] = fl[-1] + np.array([A(0, 0, -.030), A(0, 0, .030), A(0, 0, -.052), A(0, 0, -.052), A(0, 0, .030), A(0, 0, -.030)])
loft("flap", fl, lambda c, n: REDTIP if c[2] < .222 else RED)
hoop("belt", (0, .008, .398), .128, .0215, 12, 3, ROPE, 0, .94, .12)
loft("belt", rough([ring(A(-.052, .138, z), A(0, 0, 1), r, r, 5) if r else A(-.052, .138, z) for z, r in ((.428, 0), (.412, .024), (.388, .025), (.368, 0))], .002), ROPE)
loft("belt", tube([A(-.056, .152, .385), A(-.068, .172, .335), A(-.070, .180, .285)], [.010, .011, .017], 4), ROPE)

tv, tf = shells[0][1:3]
BODY = BVHTree.FromPolygons([Vector(q) for q in tv], tf)
SN = unit(A(.80, 0, .60))
mid, along, st = A(0, 0, .540), unit(A(.60, 0, -.80)), []
for i in range(12):
    a = i / 12 * tau
    d = along * math.cos(a) + A(0, 1, 0) * math.sin(a)
    h = BODY.ray_cast(Vector(mid + d * .6), Vector(-d))[0]
    q = np.array(h) if h is not None else mid + d * .1
    st.append(np.array([q - d * .014 - SN * .022, q + d * .011 - SN * .021, q + d * .011 + SN * .021, q - d * .014 + SN * .022]))
loft("strap", st, UMBER, wrap=True)


def block(part, c, size, turn, col, slim=.78):
    a = math.radians(turn)
    X, Y = A(math.cos(a), math.sin(a), 0), A(-math.sin(a), math.cos(a), 0)
    rs = []
    for z, k in ((-1, slim), (-.2, 1), (1, slim + .06)):
        corner = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        rs.append(np.array([np.array(c) + X * size[0] * x * k + Y * size[1] * y * k + A(0, 0, size[2] * z) for x, y in corner]))
    loft(part, rs, col)


block("pouch", (.170, -.030, .340), (.036, .056, .050), 10, POUCH)
block("pouch", (.174, -.030, .372), (.040, .060, .026), 10, UMBER)
loft("pouch", tube([A(.210, -.022, .356), A(.226, -.020, .352)], [.014, .007], 4, ref=(0, 1, 0)), IVORY)
a_, b_ = EL + (WR - EL) * .40, EL + (WR - EL) * .97
loft("armbands", tube([a_, a_ + (b_ - a_) * .5, b_], [.057, .062, .049], 6, ref=(0, 1, 0)), lambda c, n: HIDE if (c - EL * [np.sign(c[0]), 1, 1]) @ (D_ * [np.sign(c[0]), 1, 1]) > .078 else 0x8f5630, mirror=True)
k0 = KNEE + (ANKLE - KNEE) * .34 + A(0, -.010, 0)
loft("shinbands", tube([k0, k0 + (ANKLE - k0) * .5, ANKLE + (KNEE - ANKLE) * .06], [.062, .061, .048], 6, ref=(0, 1, 0)), ROPE, mirror=True)
for s in (1, -1):                                      # a ring in each ear
    c, rs = A(.388, -.004, .880), []
    for i in range(6):
        a = i / 6 * tau
        o = A(math.cos(a), -.2 * math.cos(a), math.sin(a))
        q = c + o * .036
        rs.append(np.array([q + o * .011, q - o * .006 + A(.2, 1, 0) * .009, q - o * .006 - A(.2, 1, 0) * .009]) * [s, 1, 1])
    loft("rings", rs, IVORY, wrap=True)
m = A(-1, 1, 1)
G = lambda d, w, n: hand(d, w, n) * m
loft("grip", [ring(G(.092, w, .034), W_ * m, r, r, 6, D_ * m) for w, r in ((-.100, .020), (-.086, .029), (-.066, .019), (.056, .019))], UMBER)
loft("grip", [ring(G(.092, w, .034), W_ * m, ru, rw, 6, D_ * m) for w, ru, rw in ((.054, .046, .021), (.072, .050, .022))], BARK)
knife = []
for w, c, h in ((.070, .092, .025), (.140, .096, .036), (.225, .092, .041), (.300, .076, .030)):
    knife.append(np.array([G(c - h, w, .034), G(c - h * .2, w, .046), G(c + h, w, .034), G(c - h * .2, w, .022)]))
loft("blade", knife + [G(.046, .378, .034)], lambda c, n: IVORY)

# ================= facets, their light, their colour =================
rgb = lambda h: np.array([(h >> 16 & 255), (h >> 8 & 255), h & 255]) / 255
linear = lambda c: np.where(c > .04045, ((c + .055) / 1.055) ** 2.4, c / 12.92)
bpy.ops.wm.read_factory_settings(use_empty=True)
low, high = (bpy.data.collections.new(k) for k in ("low", "high"))
for k in (low, high):
    bpy.context.scene.collection.children.link(k)
tris = []                                              # part, three corners, normal, colour, kind
for part, v, f, col, kind in shells:
    bm = bmesh.new()
    bv = [bm.verts.new(q) for q in v]
    quad = {}
    for i, q in enumerate(f):
        bm.faces.new([bv[k] for k in q]).material_index = i % 30000
    if part == "mouth":
        bm.normal_update()
        if sum(q.normal.y for q in bm.faces) < 0:
            bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    else:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        bm.normal_update()
        if sum(q.calc_area() * q.normal.dot(q.calc_center_median() - Vector(v.mean(0))) for q in bm.faces) < 0 and part not in ("rim", "scarf", "belt", "strap", "rings", "hide"):
            bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    for q in bm.faces:
        q.normal_update()
        quad[q.material_index] = (np.array(q.calc_center_median()), np.array(q.normal), rng.normal(0, 1))
    bmesh.ops.triangulate(bm, faces=bm.faces[:], quad_method="SHORT_EDGE")
    for t in bm.faces:
        t.normal_update()
        if t.calc_area() < 1e-7:
            continue
        c, nrm, j = quad[t.material_index]
        colour = col(c, nrm)
        if part == "ears" and t.material_index < 18 and t.material_index % 6 in (1, 2):
            colour = PINK
        tris.append([part, np.array([q.co[:] for q in t.verts]), np.array(t.normal), linear(rgb(colour)) * (1 + .045 * j), kind])
    bm.free()
ALL = BVHTree.FromPolygons([Vector(q) for t in tris for q in t[1]], [(3 * i, 3 * i + 1, 3 * i + 2) for i in range(len(tris))])
g = (1 + 5 ** .5) / 2                                  # rays spread evenly over a half dome
dome = []
for i in range(80):
    r, a = math.sqrt((i + .5) / 80), i / g * tau
    dome.append((r * math.cos(a), r * math.sin(a), math.sqrt(1 - r * r)))
keep = []
for t in tris:
    part, q, n_, c, kind = t
    x = unit(np.cross(n_, A(0, 0, 1) if abs(n_[2]) < .9 else A(1, 0, 0)))
    y = np.cross(n_, x)
    mid, opens, buried = q.mean(0), [], 0
    for p in [mid] + [mid + (k - mid) * .72 for k in q]:
        free = inside = 0
        for a, b, k in dome:
            d = x * a + y * b + n_ * k
            hit = ALL.ray_cast(Vector(p + n_ * .003), Vector(d), .30)
            if hit[0] is None:
                free += 1 if p[2] + d[2] * .3 > 0 else .45
            else:
                inside += hit[1].dot(Vector(d)) > 0
                free += (hit[3] / .30) ** 1.5 * .8
        if inside > 72:
            buried += 1
        else:
            opens.append(free / 80)
    if buried == 4:
        continue
    o = float(np.mean(opens))
    if part not in ("eyes", "mouth"):
        dark = np.array([.50, .54, .58]) if part in ("skin", "head", "ears") else np.array([.52, .49, .53])
        c = c * (dark + (1 - dark) * min(1, o * 1.22))
        c = c * (1 + .10 * max(0, n_[2])) * (.93 + .10 * min(1, mid[2] / .9))
    keep.append((part, q, n_, np.clip(c, 0, 1), kind))
MAT = bpy.data.materials.new("lowpoly")
MAT.use_nodes = True
t = MAT.node_tree
vc = t.nodes.new("ShaderNodeVertexColor")
vc.layer_name = "Col"
t.links.new(vc.outputs["Color"], t.nodes["Principled BSDF"].inputs["Base Color"])
t.nodes["Principled BSDF"].inputs["Roughness"].default_value = 1
count = {}
for part in dict.fromkeys(k[0] for k in keep):
    own = [k for k in keep if k[0] == part]
    count[part] = len(own)
    me = bpy.data.meshes.new("low_" + part)
    me.from_pydata([(p[0], -p[1], p[2]) for k in own for p in k[1]], [], [(3 * i + 2, 3 * i + 1, 3 * i) for i in range(len(own))])
    me.shade_flat()
    data = np.repeat([[*k[3], k[4]] for k in own], 3, 0)
    me.color_attributes.new("Col", "FLOAT_COLOR", "CORNER").data.foreach_set("color", data.astype(np.float32).ravel())
    me.materials.append(MAT)
    low.objects.link(bpy.data.objects.new("low_" + part, me))
print("lowpoly triangles", len(keep), "buried", len(tris) - len(keep), count)
co = np.array([k[1] for k in keep]).reshape(-1, 3)
print("size", co.min(0).round(3), co.max(0).round(3))

# ================= a plain lump of the same shape: only for the weights =================
P = lambda q: (q[0], -q[1], q[2])
c = Clay((-.65, -.45, -.02), (.65, .35, 1.2), .008)
both = lambda pts, r, k: [c.add(sdf.tube([P(np.array(q) * [s, 1, 1]) for q in pts], r), k) for s in (1, -1)]
c.add(ball(P((0, .010, .42)), (.112, .104, .10)))
c.add(ball(P((0, 0, .58)), (.116, .088, .11)), .05)
c.add(cone(P((0, 0, .62)), P((0, .01, .78)), .06, .06), .03)
both([SH * [.6, 1, 1], SH, EL, WR, hand(.10, 0, .01)], [.05, .05, .036, .038, .046], .02)
both([HIP, KNEE, ANKLE], [.066, .046, .042], .02)
both([(.110, -.03, .045), (.120, .12, .035)], [.042, .048], .02)
c.add(ball(P((0, .0, .89)), (.190, .195, .17)), .02)
both([(.15, .01, .885), (.262, -.012, .915), (.392, -.056, .966), (.56, -.125, 1.018)], [.035, .05, .04, .012], .02)
pts, quads = c.mesh()
me = bpy.data.meshes.new("skin")
me.from_pydata(pts.tolist(), [], quads.tolist())
high.objects.link(bpy.data.objects.new("skin", me))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "lowpoly_low.blend"))
